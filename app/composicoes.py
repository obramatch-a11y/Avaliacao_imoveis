"""Composições próprias e adaptadas do Orça (P04.c).

Regras de transparência, inspiradas no Acórdão TCU 2.622/2013 e no Decreto 7.983/2013, art. 8º:
- toda composição que não é a publicada pelo SINAPI precisa de justificativa técnica escrita;
- a composição adaptada guarda a referência de origem (código, competência, UF, regime e SHA-256 do arquivo)
  e a lista objetiva das alterações frente à original;
- preço ausente nunca vira zero: a composição fica "incompleta" e não tem custo unitário;
- o cálculo é feito em decimal exato. A regra padrão trunca cada parcela a centavos, que reproduziu 100 %
  das composições conferidas do SINAPI (VALIDACAO_SINAPI.md). A regra é declarada no resultado.
"""
from decimal import Decimal, ROUND_DOWN, ROUND_HALF_UP, InvalidOperation
import hashlib
import json
import math

TIPOS = ("material", "mao de obra", "equipamento", "encargo", "servico", "auxiliar", "outro")
ORIGENS = ("propria", "adaptada")
REGRAS = ("truncar_parcela", "sem_arredondar")
MAX_ITENS = 200
CENTAVO = Decimal("0.01")


class Invalida(ValueError):
    pass


def _txt(x, limite):
    return ("" if x is None else str(x)).strip()[:limite]


def _dec(x, rotulo, *, positivo=False, obrigatorio=True):
    if x is None or x == "":
        if obrigatorio:
            raise Invalida(f"{rotulo}: informe o valor.")
        return None
    if isinstance(x, bool):
        raise Invalida(f"{rotulo}: número inválido.")
    if isinstance(x, float) and not math.isfinite(x):
        raise Invalida(f"{rotulo}: número inválido.")
    try:
        d = Decimal(str(x).replace(",", ".")) if isinstance(x, str) else Decimal(repr(x) if isinstance(x, float) else x)
    except (InvalidOperation, ValueError, TypeError):
        raise Invalida(f"{rotulo}: número inválido.")
    if not d.is_finite() or d < 0 or (positivo and d == 0):
        raise Invalida(f"{rotulo}: {'deve ser positivo' if positivo else 'não pode ser negativo'}.")
    if d > Decimal("1e12"):
        raise Invalida(f"{rotulo}: valor fora da faixa.")
    return d


def _item(i, it, rotulo="Item"):
    if not isinstance(it, dict):
        raise Invalida(f"{rotulo} {i}: formato inválido.")
    tipo = _txt(it.get("tipo"), 20).lower().replace("ã", "a")
    if tipo not in TIPOS:
        raise Invalida(f"{rotulo} {i}: tipo deve ser um de {', '.join(TIPOS)}.")
    desc = _txt(it.get("descricao"), 300)
    un = _txt(it.get("unidade"), 12)
    if not desc or not un:
        raise Invalida(f"{rotulo} {i}: descrição e unidade são obrigatórias.")
    custo = _dec(it.get("custo_unitario"), f"{rotulo} {i} custo unitário", obrigatorio=False)
    fonte = _txt(it.get("fonte"), 200)
    if custo is not None and not fonte:
        raise Invalida(f"{rotulo} {i}: informe a fonte do custo (SINAPI, cotação, nota fiscal…).")
    return dict(tipo=tipo, codigo=_txt(it.get("codigo"), 40), descricao=desc, unidade=un,
                coeficiente=_dec(it.get("coeficiente"), f"{rotulo} {i} coeficiente", positivo=True),
                custo_unitario=custo, fonte=fonte)


def validar(c):
    if not isinstance(c, dict):
        raise Invalida("Composição inválida.")
    origem = _txt(c.get("origem"), 12)
    if origem not in ORIGENS:
        raise Invalida("Origem deve ser 'propria' ou 'adaptada'.")
    regra = c.get("regra") or "truncar_parcela"
    if regra not in REGRAS:
        raise Invalida("Regra de arredondamento desconhecida.")
    desc, un = _txt(c.get("descricao"), 300), _txt(c.get("unidade"), 12)
    if not desc or not un:
        raise Invalida("Descrição e unidade da composição são obrigatórias.")
    just = _txt(c.get("justificativa"), 2000)
    if len(just) < 20:
        raise Invalida("Escreva a justificativa técnica (mínimo 20 caracteres): por que a referência publicada "
                       "não serve e de onde vêm coeficientes e preços.")
    itens = c.get("itens")
    if not isinstance(itens, list) or not itens or len(itens) > MAX_ITENS:
        raise Invalida(f"Informe de 1 a {MAX_ITENS} itens.")
    itens = [_item(i, it) for i, it in enumerate(itens, 1)]
    chaves = [(x["codigo"] or x["descricao"].casefold(), x["tipo"]) for x in itens]
    if len(set(chaves)) != len(chaves):
        raise Invalida("Há item repetido. Some os coeficientes em uma única linha.")
    base = None
    if origem == "adaptada":
        b = c.get("base")
        if not isinstance(b, dict) or not _txt(b.get("codigo"), 20):
            raise Invalida("Composição adaptada exige a referência de origem (código SINAPI).")
        base = dict(codigo=_txt(b.get("codigo"), 20), competencia=_txt(b.get("competencia"), 7),
                    uf=_txt(b.get("uf"), 2), regime=_txt(b.get("regime"), 2), hash=_txt(b.get("hash"), 64),
                    descricao=_txt(b.get("descricao"), 300), unidade=_txt(b.get("unidade"), 12),
                    custo_publicado=_dec(b.get("custo_publicado"), "Custo publicado da origem", obrigatorio=False))
        orig = b.get("itens")
        if not isinstance(orig, list) or not orig:
            raise Invalida("Composição adaptada exige os itens da composição original para registrar as alterações.")
        base["itens"] = [_item(i, dict(it, fonte=it.get("fonte") or "SINAPI") if isinstance(it, dict) else it,
                               "Item original") for i, it in enumerate(orig, 1)]
        if base["unidade"] and base["unidade"].casefold() != un.casefold():
            raise Invalida("A unidade da adaptada difere da original. Crie uma composição própria e justifique.")
    return dict(origem=origem, regra=regra, codigo=_txt(c.get("codigo"), 40), descricao=desc, unidade=un,
                justificativa=just, autor=_txt(c.get("autor"), 120), itens=itens, base=base)


def _parcela(coef, custo, regra):
    bruto = coef * custo
    return bruto.quantize(CENTAVO, ROUND_DOWN) if regra == "truncar_parcela" else bruto


def _custo(itens, regra):
    linhas, total, faltam = [], Decimal(0), []
    for it in itens:
        p = None if it["custo_unitario"] is None else _parcela(it["coeficiente"], it["custo_unitario"], regra)
        if p is None:
            faltam.append(it["codigo"] or it["descricao"])
        else:
            total += p
        linhas.append(dict(it, parcela=p))
    custo = None if faltam else (total if regra == "truncar_parcela" else total.quantize(CENTAVO, ROUND_HALF_UP))
    return linhas, custo, faltam


def diferencas(original, nova):
    chave = lambda x: (x["codigo"] or x["descricao"].casefold(), x["tipo"])
    a, b = {chave(x): x for x in original}, {chave(x): x for x in nova}
    out = []
    for k, x in b.items():
        if k not in a:
            out.append(dict(tipo="incluido", item=x["codigo"] or x["descricao"], depois=str(x["coeficiente"])))
            continue
        y = a[k]
        if y["coeficiente"] != x["coeficiente"]:
            out.append(dict(tipo="coeficiente", item=x["codigo"] or x["descricao"], antes=str(y["coeficiente"]),
                            depois=str(x["coeficiente"])))
        if y["custo_unitario"] != x["custo_unitario"]:
            out.append(dict(tipo="custo", item=x["codigo"] or x["descricao"],
                            antes=None if y["custo_unitario"] is None else str(y["custo_unitario"]),
                            depois=None if x["custo_unitario"] is None else str(x["custo_unitario"]),
                            fonte=x["fonte"]))
    for k, y in a.items():
        if k not in b:
            out.append(dict(tipo="excluido", item=y["codigo"] or y["descricao"], antes=str(y["coeficiente"])))
    return out


def _num(d):
    return None if d is None else float(d)


def calcular(c):
    v = validar(c)
    linhas, custo, faltam = _custo(v["itens"], v["regra"])
    grupos = {}
    for l in linhas:
        if l["parcela"] is not None:
            grupos[l["tipo"]] = grupos.get(l["tipo"], Decimal(0)) + l["parcela"]
    avisos = []
    if faltam:
        avisos.append(f"{len(faltam)} item(ns) sem custo: a composição fica incompleta e não entra no total do orçamento.")
    if not any(l["tipo"] == "mao de obra" for l in linhas):
        avisos.append("Nenhum item de mão de obra. Confira se o serviço realmente dispensa execução.")
    res = dict(origem=v["origem"], regra=v["regra"], codigo=v["codigo"], descricao=v["descricao"],
               unidade=v["unidade"], justificativa=v["justificativa"], autor=v["autor"],
               custo_unitario=_num(custo), incompleta=bool(faltam), sem_custo=faltam,
               grupos={k: float(x) for k, x in grupos.items()},
               itens=[dict(l, coeficiente=_num(l["coeficiente"]), custo_unitario=_num(l["custo_unitario"]),
                           parcela=_num(l["parcela"])) for l in linhas], avisos=avisos)
    if v["base"]:
        b = v["base"]
        _, custo_orig, _ = _custo(b["itens"], v["regra"])
        res["base"] = {k: b[k] for k in ("codigo", "competencia", "uf", "regime", "hash", "descricao", "unidade")}
        res["base"]["custo_publicado"] = _num(b["custo_publicado"])
        res["base"]["custo_recalculado"] = _num(custo_orig)
        res["alteracoes"] = diferencas(b["itens"], v["itens"])
        if not res["alteracoes"]:
            avisos.append("Nenhuma alteração frente à original: use a composição publicada em vez de uma adaptada.")
        if custo is not None and custo_orig:
            res["variacao_pct"] = float(((custo / custo_orig) - 1) * 100)
        if b["custo_publicado"] is not None and custo_orig is not None and custo_orig != b["custo_publicado"]:
            avisos.append("O recálculo dos itens originais não reproduz o custo publicado. Confira preços e versão.")
    # Impressão digital do conteúdo calculado: permite provar depois que o orçamento usou esta versão.
    canon = json.dumps({k: res[k] for k in ("origem", "regra", "descricao", "unidade", "justificativa", "itens")},
                       sort_keys=True, ensure_ascii=False, default=str)
    res["assinatura"] = hashlib.sha256(canon.encode()).hexdigest()
    return res
