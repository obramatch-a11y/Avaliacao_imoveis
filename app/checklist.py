"""Checklist de verificação do modelo de regressão (16 itens), com os números e as séries de cada gráfico.

Duas origens de critério, sempre identificadas em `origem`:
- "norma": ABNT NBR 14653-2:2011 (Tabelas 1 e 5 e Anexo A), pelos mesmos limites de app/nbr14653.py;
- "pratica": referência de curso ou de bibliografia, que a norma não exige (R² > 0,75, F > 20, Cook < 1, resíduo relativo < 40 %,
  faixas de aceitação da normalidade).

Situações: ok, atencao, rever, olhar (depende do olhar do avaliador) e pendente (falta dado do avaliando).
O checklist organiza a conferência. Não declara grau de fundamentação nem conformidade do laudo.
"""
from __future__ import annotations

import math
from typing import Any

from app import estatistica as E

AREAS = {"area_privativa", "area_construida", "area_territorial", "area_total", "area"}
# (limite do resíduo padronizado, % da curva normal, faixa do checklist do curso)
FAIXAS_NORMAIS = ((1.0, 68, 66, 74), (1.64, 90, 85, 95), (1.96, 95, 95, 100))
R2_IDEAL, F_IDEAL, COOK_MAX, RELATIVO_MAX, CORREL_MAX = 0.75, 20.0, 1.0, 0.40, 0.80
QUEDA_MINIMA = 1e-9


def _br(v: float | None, casas: int = 2) -> str:
    if v is None or not math.isfinite(v):
        return "não calculado"
    return f"{v:,.{casas}f}".replace(",", "_").replace(".", ",").replace("_", ".")


def _pc(v: float | None, casas: int = 1) -> str:
    return "não calculado" if v is None or not math.isfinite(v) else _br(100 * v, casas) + "%"


def _qt(q: int, um: str, varios: str) -> str:
    return f"{q} {um if q == 1 else varios}"


def _p(v: float | None) -> str:
    return "não calculado" if v is None else "menor que 0,01%" if v < 0.0001 else _pc(v, 2)


def _normalidade(padronizados: list[float], testes: dict) -> dict:
    n, um = len(padronizados), 100 / len(padronizados)
    faixas = []
    for lim, ref, lo, hi in FAIXAS_NORMAIS:
        dentro = sum(abs(r) <= lim for r in padronizados)
        pct = 100 * dentro / n
        falta = max(lo - pct, pct - hi, 0)
        faixas.append({"limite": lim, "referencia": ref, "min": lo, "max": hi, "dentro": dentro, "pct": pct,
                       "situacao": "ok" if falta <= 1e-9 else "atencao" if falta <= um + 1e-9 else "rever"})
    sw = (testes.get("shapiro_wilk") or {}).get("p_valor")
    rejeita = testes["p_valor"] < 0.05 or (sw is not None and sw < 0.05)
    fora = any(f["situacao"] == "rever" for f in faixas)
    # Com 30 imóveis, um só vale 3,3 pontos: faixa estourada por até um imóvel, sem teste rejeitando, não é sinal de problema.
    sit = "rever" if fora and rejeita else "atencao" if fora or rejeita else "ok"
    return {"situacao": sit, "faixas": faixas, "peso_de_um_imovel": um, "jarque_bera_p": testes["p_valor"], "shapiro_p": sw,
            "assimetria": testes["assimetria"]}


def _direcao(pontos: list[list[float]]) -> str:
    ys = [p[1] for p in pontos]
    escala = max(map(abs, ys)) or 1
    passos = [b - a for a, b in zip(ys, ys[1:]) if abs(b - a) > QUEDA_MINIMA * escala]
    if not passos:
        return "constante"
    return "sobe" if all(s > 0 for s in passos) else "desce" if all(s < 0 for s in passos) else "muda"


def _curvatura(mod: dict) -> float | None:
    """Os resíduos fazem arco? Regride o resíduo em ajustado e ajustado² e devolve o p-valor do termo ao quadrado."""
    aj = mod["ajustados"]
    m = sum(aj) / len(aj)
    dp = math.sqrt(sum((v - m) ** 2 for v in aj) / len(aj))
    if dp <= 0:
        return None
    z = [(v - m) / dp for v in aj]
    try:
        return E.regressao(mod["residuos"], {"z": z, "z2": [v * v for v in z]}, _vif=False)["p_valores"][2]
    except (E.ModeloSingular, ValueError):
        return None


def _correlacoes(mod: dict, cols: dict[str, list[float]], y: list[float]) -> dict:
    """Isoladas, com influência (parcial descontando todas as outras variáveis e o preço, como no relatório usado em aula) e
    parcial só entre independentes. A segunda sobe naturalmente quando o modelo explica muito; por isso não reprova sozinha."""
    nomes = list(cols)
    inv = mod["_XtX_inv"]
    simples = E.matriz_correlacao(cols)["matriz"]
    # O bloco dos regressores em (X'X)^-1, com intercepto, é a inversa dos produtos centrados: dá a parcial entre Xi e Xj dado o resto.
    parciais = [[1.0 if i == j else -inv[i + 1][j + 1] / math.sqrt(inv[i + 1][i + 1] * inv[j + 1][j + 1])
                 for j in range(len(nomes))] for i in range(len(nomes))]
    # Partindo da inversa dos regressores, incluir y soma b_i·b_j/SQR a cada termo.
    b, sqr = mod["coeficientes"][1:], mod["sq_residuos"]
    ext = [[inv[i + 1][j + 1] + b[i] * b[j] / sqr for j in range(len(nomes))] for i in range(len(nomes))]
    com_preco = [[1.0 if i == j else -ext[i][j] / math.sqrt(ext[i][i] * ext[j][j]) for j in range(len(nomes))] for i in range(len(nomes))]
    com_y = []
    for i, n_ in enumerate(nomes):
        t = mod["t"][i + 1]
        com_y.append({"nome": n_, "isolada": E.correlacao(cols[n_], y), "influencia": t / math.sqrt(t * t + mod["gl_residuos"])})
    altas = [{"a": nomes[i], "b": nomes[j], "isolada": simples[i][j], "influencia": parciais[i][j]}
             for i in range(len(nomes)) for j in range(i)
             if max(abs(simples[i][j] or 0), abs(parciais[i][j])) >= CORREL_MAX]
    return {"nomes": nomes, "isoladas": simples, "influencia": com_preco, "so_independentes": parciais, "com_preco": com_y, "altas": altas}


def _com_predicao(c: dict) -> list[list]:
    """[x, central, confiança inferior e superior, predição inferior e superior]."""
    return [[*p, *q] for p, q in zip(c["pontos"], c["predicao"])]


def _valor_total(mat: dict, por_nome: dict, curvas: list[dict], dep: dict) -> dict | None:
    """Valor total em função da área, dentro da amostra. Com preço unitário, total = unitário × área."""
    campo_dep = dep.get("campo") or dep.get("nome")
    alvo = {"valor_unitario": {"area_privativa"}, "valor_total": AREAS}.get(campo_dep)
    if not alvo:
        return None
    for c in curvas:
        v = por_nome.get(c["nome"]) or {}
        if (v.get("campo") or v.get("nome")) in alvo and not c["discreta"]:
            unit = campo_dep == "valor_unitario"
            pts = [[x, *(None if v is None else v * x if unit else v for v in ys)] for x, *ys in _com_predicao(c)]
            uni = [[x, *(None if v is None else v if unit else v / x for v in ys)] for x, *ys in _com_predicao(c)]
            topo = max(range(len(pts)), key=lambda i: pts[i][1])
            fundo = min(range(len(pts)), key=lambda i: pts[i][1])
            return {"variavel": c["nome"], "pontos": pts, "unitario": uni, "direcao": _direcao(pts), "referencia": c["referencia"],
                    "maximo": pts[topo], "minimo": pts[fundo]}
    return None


_SIMB = {"nenhuma": "{}", "ln": "ln({})", "raiz": "raiz({})", "inversa": "1/({})", "quadrado": "({})²"}
_DIRETA = {"nenhuma": "{}", "ln": "exp({})", "raiz": "({})²", "inversa": "1 / ({})", "quadrado": "raiz({})"}


def equacao(mat: dict, mod: dict, por_nome: dict) -> str:
    """Equação na forma direta: a variável dependente isolada, na unidade original."""
    def coef(b: float) -> str:
        return f"{abs(b):.6g}".replace(".", ",").replace("e", " × 10^") if b else "0"
    partes = [("-" if mod["coeficientes"][0] < 0 else "") + coef(mod["coeficientes"][0])]
    for c, b in zip(mat["colunas"], mod["coeficientes"][1:]):
        tr = "nenhuma" if c["tipo"] == "indicadora" else (por_nome[c["origem"]].get("transformacao") or "nenhuma")
        partes.append(("- " if b < 0 else "+ ") + coef(b) + " × " + _SIMB[tr].format(c["nome"]))
    dep = mat["dependente"]
    return f"{dep['nome']} = " + _DIRETA[dep["transformacao"]].format(" ".join(partes))


def montar(mat: dict, mod: dict, saida: dict, por_nome: dict, avaliando: dict | None) -> dict:
    from app.efeitos import curvas as _curvas
    from app.modelagem import _inverte

    nb, k, n = saida["nbr14653_2"], mod["k"], mod["n"]
    trans = mat["dependente"]["transformacao"]
    dep = por_nome[mat["dependente"]["nome"]]
    cols = {c["nome"]: [l["x"][c["nome"]] for l in mat["linhas"]] for c in mat["colunas"]}
    todas = saida.get("curvas") or _curvas(mat, mod, por_nome, avaliando)
    curvas = todas.get("avaliando") or todas.get("media") or []
    est = saida.get("estimativa")
    itens: list[dict[str, Any]] = []

    def item(id_, titulo, situacao, valor, criterio, origem="norma", **x):
        itens.append({"id": id_, "n": len(itens) + 1, "titulo": titulo, "situacao": situacao, "valor": valor,
                      "criterio": criterio, "origem": origem, **x})

    passa = lambda g: "ok" if g else "rever"  # noqa: E731
    minimos = {"I": 3 * (k + 1), "II": 4 * (k + 1), "III": 6 * (k + 1)}
    item("quantidade", "Quantidade de dados", passa(nb["item2"]), f"{n} imóveis para " + _qt(k, "variável", "variáveis"),
         f"Grau I: {minimos['I']} · Grau II: {minimos['II']} · Grau III: {minimos['III']}", grau=nb["item2"],
         dados={"n": n, "k": k, "minimos": minimos})
    r2 = mod["r2"]
    item("r2", "Coeficiente de determinação (R²)", "ok" if r2 > R2_IDEAL else "atencao", f"R² {_br(r2)} · ajustado {_br(mod['r2_ajustado'])}",
         "Ideal acima de 0,75. A norma não fixa mínimo", "pratica", dados={"r2": r2, "ajustado": mod["r2_ajustado"], "ideal": R2_IDEAL})
    ps = [{"nome": nm, "p": p, "t": t} for nm, p, t in zip(mod["nomes"][1:], mod["p_valores"][1:], mod["t"][1:])]
    pior = max(ps, key=lambda q: q["p"])
    item("regressores", "Significância de cada variável", passa(nb["item5"]), f"A mais fraca é {pior['nome']}, com {_p(pior['p'])}",
         "Até 30% no Grau I, 20% no II e 10% no III", grau=nb["item5"], dados={"variaveis": ps})
    item("f", "F calculado", "ok" if mod["F"] > F_IDEAL else "atencao", f"F = {_br(mod['F'])}", "Ideal acima de 20. A norma cobra a significância, no item 6",
         "pratica", dados={"F": mod["F"], "ideal": F_IDEAL})
    # Resíduo dividido pelo erro padrão, a mesma conta do relatório usado em aula (sem o ajuste pela alavancagem).
    for o in saida["observacoes"]:
        o["residuo_dp"] = o["residuo"] / mod["erro_padrao_regressao"]
    nr = _normalidade([o["residuo_dp"] for o in saida["observacoes"]], mod["normalidade"])
    nr["outliers"] = [o["id"] for o in saida["observacoes"] if abs(o["residuo_dp"]) > 2]
    item("normalidade", "Normalidade dos resíduos", nr.pop("situacao"), " · ".join(_br(f["pct"], 0) + "%" for f in nr["faixas"])
         + (" · fora da faixa por até um imóvel" if any(f["situacao"] == "atencao" for f in nr["faixas"]) else ""),
         "Perto de 68%, 90% e 95%. Faixas do checklist: 66 a 74, 85 a 95 e 95 a 100", dados=nr)
    item("modelo", "Significância do modelo", passa(nb["item6"]), _p(mod["F_p_valor"]), "Até 5% no Grau I, 2% no II e 1% no III",
         grau=nb["item6"], dados={"p": mod["F_p_valor"]})
    direcoes = [{"nome": c["nome"], "unidade": c["unidade"], "pontos": _com_predicao(c), "referencia": c["referencia"],
                 "discreta": c["discreta"], "dicotomica": por_nome[c["nome"]]["tipo"] == "dicotomica", "direcao": _direcao(c["pontos"])} for c in curvas]
    for c, b in zip(mat["colunas"], mod["coeficientes"][1:]):
        if c["tipo"] in ("indicadora", "ordinal", "proxy"):
            sobe = (b > 0) != (trans == "inversa")
            tr = "nenhuma" if c["tipo"] == "indicadora" else por_nome[c["origem"]].get("transformacao", "nenhuma")
            sobe = sobe != (tr == "inversa")
            direcoes.append({"nome": c["nome"], "unidade": "", "pontos": [], "referencia": None, "discreta": True,
                             "direcao": "sobe" if sobe else "desce", "comparado_a": c.get("referencia")})
    item("hipoteses", "Gráfico das variáveis", "olhar", _qt(len(direcoes), "variável", "variáveis") + " para comparar com o que você espera do mercado",
         "Cada variável precisa seguir a hipótese do avaliador", dados={"variaveis": direcoes, "unidade_y": dep.get("unidade", "")})
    bp, wh = mod["heterocedasticidade_bp"], mod.get("heterocedasticidade_white")
    pvals = [x["p_valor"] for x in (bp, wh) if x]
    # Um ponto muito isolado engana Breusch-Pagan e White: o teste não rejeita, mas o gráfico não está bom.
    curva = _curvatura(mod)
    arco = curva is not None and curva < 0.05
    isolados = [o["id"] for o in saida["observacoes"] if abs(o["residuo_dp"]) > 3]
    item("homocedasticidade", "Homocedasticidade", "olhar" if not pvals else "rever" if len(pvals) > 1 and max(pvals) < 0.05
         else "atencao" if min(pvals) < 0.05 or isolados or arco else "ok",
         "Breusch-Pagan " + _p(bp and bp["p_valor"]) + " · White " + _p(wh and wh["p_valor"]) + (" · há imóvel além de 3 erros padrão" if isolados else "") + (" · os resíduos fazem curva" if arco else ""),
         "Pontos espalhados sem desenho. Nos testes, valor abaixo de 5% indica problema",
         dados={"breusch_pagan_p": bp and bp["p_valor"], "white_p": wh and wh["p_valor"], "isolados": isolados, "curva_p": curva})
    ck = max(saida["observacoes"], key=lambda o: o["cook"])
    acima = [o["id"] for o in saida["observacoes"] if o["cook"] > 4 / n]
    segundo = sorted((o["cook"] for o in saida["observacoes"]), reverse=True)[1]
    destaca = ck["cook"] > 4 / n and ck["cook"] >= 3 * segundo
    item("cook", "Distância de Cook", "rever" if ck["cook"] >= COOK_MAX else "atencao" if destaca else "ok", f"Maior: {_br(ck['cook'])} no imóvel #{ck['id']}" + (", muito acima dos demais" if destaca else ""),
         "Menor que 1. Abaixo disso, um imóvel que se destaca acima de 4/n também pede conferência da ficha", "pratica", dados={"limite": COOK_MAX, "triagem": 4 / n, "destaca": destaca, "acima_da_triagem": acima})
    rel = []
    for o in saida["observacoes"]:
        y, a = _inverte(o["y"], trans), _inverte(o["ajustado"], trans)
        o["observado_original"], o["estimado_original"] = y, a
        o["relativo"] = (y - a) / y if y and a is not None else None
        rel.append(o["relativo"])
    validos = [abs(r) for r in rel if r is not None]
    maior = max(validos) if validos else None
    fora = [o["id"] for o in saida["observacoes"] if o["relativo"] is not None and abs(o["relativo"]) >= RELATIVO_MAX]
    item("relativos", "Resíduos relativos", "olhar" if maior is None else "rever" if fora else "ok",
         f"Maior erro: {_pc(maior)}" + (" · " + _qt(len(fora), "imóvel", "imóveis") + " acima do limite" if fora else ""), "Menores que 40% do preço observado", "pratica",
         dados={"limite": RELATIVO_MAX, "fora": fora})
    perto = sum(v <= 0.15 for v in validos)
    item("aderencia", "Aderência", "olhar", f"{perto} de {n} imóveis com erro de até 15%", "Estimado e observado precisam andar juntos no gráfico",
         "pratica", dados={"ate_15": perto})
    co = _correlacoes(mod, cols, [l["y"] for l in mat["linhas"]])
    pc = max((abs(co[t][i][j] or 0) for t in ("isoladas", "so_independentes") for i in range(k) for j in range(i)), default=None)
    item("correlacoes", "Correlações entre variáveis", "ok" if not co["altas"] else "atencao",
         "Só há uma variável" if pc is None else f"A maior é {_br(pc)}", "Menor que 0,80 entre as independentes, isoladas e com influência",
         dados={**co, "limite": CORREL_MAX})
    if est is None:
        item("precisao", "Projeção e grau de precisão", "pendente", "Preencha o imóvel avaliando", "Amplitude até 50% no Grau I, 40% no II e 30% no III", dados={})
    else:
        a = est["amplitude_ic80_original"]
        item("precisao", "Projeção e grau de precisão", passa(est["grau_precisao_ic80"]), f"Amplitude de {_pc(a)}",
             "Até 50% no Grau I, 40% no II e 30% no III", grau=est["grau_precisao_ic80"],
             dados={"amplitude": a, "estimativa": est["escala_original"]["estimativa"], "ic80": est["ic80_original"]})
    vt = _valor_total(mat, por_nome, curvas, dep)
    if vt is None:
        item("maximos", "Pontos de máximo e mínimo", "olhar", "Sem variável de área para montar a curva do valor total",
             "O valor total deve crescer com a área, sem pico nem vale", "pratica", dados={})
    else:
        item("maximos", "Pontos de máximo e mínimo", "ok" if vt["direcao"] == "sobe" else "rever",
             {"sobe": "O valor total cresce em toda a amostra", "desce": "O valor total cai quando a área aumenta",
              "constante": "O valor total não muda com a área"}.get(vt["direcao"], "A curva do valor total muda de sentido"),
             "O valor total deve crescer com a área, sem pico nem vale", "pratica", dados=vt)
    it4 = nb["item4"]
    faixas = []
    for c in mat["colunas"]:
        if c["tipo"] == "indicadora":
            continue
        raws = [l["xraw"][c["nome"]] for l in mat["linhas"]]
        tr = por_nome[c["origem"]].get("transformacao", "nenhuma")
        faixas.append({"nome": c["nome"], "minimo": min(raws), "maximo": max(raws),
                       "valor": _inverte(float(avaliando[c["nome"]]), tr) if avaliando else None})
    if it4 is None:
        item("extrapolacao", "Extrapolação", "pendente", "Preencha o imóvel avaliando", "Grau III não admite, Grau II admite em uma variável, Grau I em mais de uma",
             dados={"faixas": faixas})
    else:
        ex = it4.get("extrapoladas") or []
        item("extrapolacao", "Extrapolação", "atencao" if it4.get("revisao_superior") and it4["grau"] else passa(it4["grau"]),
             "Fora da amostra: " + ", ".join(ex) if ex else "O avaliando está dentro da amostra em tudo",
             "Grau III não admite, Grau II admite em uma variável, Grau I em mais de uma", grau=it4["grau"],
             dados={"faixas": faixas, "extrapoladas": ex, "motivo": it4.get("motivo")})
    minimo = 3 if n <= 30 else 0.1 * n if n <= 100 else 10
    ni = nb["contagens_ni"]
    poucas = [c for c, q in ni.items() if q < minimo]
    item("micronumerosidade", "Micronumerosidade", "ok" if not poucas else "rever",
         "Não há variável por categoria" if not ni else _qt(len(poucas), "categoria", "categorias") + " com poucos dados" if poucas else "Todas as categorias têm dados suficientes",
         f"Pelo menos {_br(math.ceil(minimo - 1e-9), 0)} imóveis em cada categoria, para {n} dados",
         dados={"contagens": ni, "minimo": minimo, "poucas": poucas})
    return {"itens": itens, "equacao": equacao(mat, mod, por_nome), "transformacao_dependente": trans, "n": n, "k": k,
            "aviso": "Confere números e gráficos do modelo. Não declara grau nem substitui a análise do avaliador."}


_ORD = {None: 0, "I": 1, "II": 2, "III": 3}
_NOME_T = {"nenhuma": "sem transformação", "ln": "com logaritmo (ln)", "raiz": "com raiz quadrada", "inversa": "com inversa (1/x)", "quadrado": "ao quadrado"}


def resumo(chk: dict, meta: str = "II") -> dict:
    c = {"ok": 0, "atencao": 0, "rever": 0, "olhar": 0, "pendente": 0}
    pend = []
    for i in chk["itens"]:
        s = i["situacao"]
        if "grau" in i and s == "ok" and _ORD[i["grau"]] < _ORD[meta]:
            s = "atencao"
        c[s] += 1
        if s in ("rever", "atencao"):
            pend.append({"titulo": i["titulo"], "situacao": s})
    return {**c, "pendencias": pend}


def caminhos(registros: list[dict], variaveis: list[dict], ids_usados: list | None, avaliando: dict | None, meta: str = "II") -> dict:
    """Refaz o ajuste com mudanças de forma e mostra o checklist de cada tentativa. Só simula: nada é aplicado."""
    from app.modelagem import EspecificacaoInvalida, _inverte, _transforma, ajustar_modelo
    if meta not in ("I", "II", "III"):
        raise ValueError("Meta deve ser I, II ou III.")
    dep = next((v for v in variaveis if v.get("papel") == "dependente"), None)
    if dep is None:
        raise EspecificacaoInvalida("defina exatamente uma variável dependente")
    selecionados = len(ids_usados) if ids_usados is not None else len(registros)

    def roda(mudas: dict[str, str], retira: str | None = None, sem: list | None = None) -> dict | None:
        vs, x0 = [], dict(avaliando) if avaliando else None
        for v in variaveis:
            v = dict(v)
            if v["nome"] == retira:
                v["papel"] = "ignorar"
            if v["nome"] in mudas:
                antes = v.get("transformacao") or "nenhuma"
                v["transformacao"] = mudas[v["nome"]]
                if x0 and v["nome"] in x0:
                    bruto = _inverte(float(x0[v["nome"]]), antes)
                    x0[v["nome"]] = _transforma(bruto, v["transformacao"]) if bruto is not None else None
            vs.append(v)
        if x0 and any(q is None for q in x0.values()):
            return None
        ids = ids_usados
        if sem:
            ids = [i for i in (ids_usados if ids_usados is not None else [r.get("id") for r in registros]) if i not in sem]
        try:
            return ajustar_modelo(registros, vs, ids, x0, 0.80)
        except (EspecificacaoInvalida, ValueError, ZeroDivisionError, OverflowError):
            return None

    def linha(id_, titulo, r, **x):
        e = r.get("estimativa")
        return {"id": id_, "titulo": titulo, **resumo(r["checklist"], meta), "r2_ajustado": r["modelo"]["r2_ajustado"],
                "normalidade": [f["pct"] for f in next(i for i in r["checklist"]["itens"] if i["id"] == "normalidade")["dados"]["faixas"]],
                "estimativa": e["escala_original"]["estimativa"] if e else None, **x}

    base = roda({})
    if base is None:
        raise EspecificacaoInvalida("Não foi possível ajustar o modelo atual. Revise as variáveis.")
    saida, atual_y = [], dep.get("transformacao") or "nenhuma"
    n0 = base["modelo"]["n"]
    formas = ("nenhuma", "ln", "raiz", "inversa")

    def tenta(id_, titulo, mudas, **k):
        r = roda(mudas)
        # Transformação que derruba imóveis do cálculo não é comparável.
        if r and r["modelo"]["n"] == n0:
            saida.append(linha(id_, titulo, r, muda=mudas, tipo="forma", **k))

    for t in formas:
        if t != atual_y:
            tenta("y:" + t, f"{dep['nome']} {_NOME_T[t]}", {dep["nome"]: t})
    area = next((v for v in variaveis if v.get("papel") == "independente" and v.get("tipo") == "continua" and (v.get("campo") or v["nome"]) in AREAS), None)
    if area and selecionados <= 800:
        for t in formas:
            if t != (area.get("transformacao") or "nenhuma"):
                tenta("x:" + t, f"{area['nome']} {_NOME_T[t]}", {area["nome"]: t})
        nota = lambda l: (l["rever"], l["atencao"], -l["r2_ajustado"])  # noqa: E731
        my, mx = ([l for l in saida if l["id"].startswith(p)] for p in ("y:", "x:"))
        if my and mx:
            a, b = min(my, key=nota), min(mx, key=nota)
            tenta("xy", f"{a['titulo']} e {b['titulo']}", {**a["muda"], **b["muda"]})
    fracas: dict[str, float] = {}
    for c, p in zip(base["matriz"]["colunas"], base["modelo"]["p_valores"][1:]):
        fracas[c["origem"]] = min(p, fracas.get(c["origem"], 1.0))
    if len(fracas) > 1:
        pior = max(fracas, key=lambda q: fracas[q])
        r = roda({}, retira=pior) if fracas[pior] > 0.10 else None
        if r:
            saida.append(linha("sem:" + pior, f"Sem a variável {pior}", r, retira=pior, tipo="variavel"))
    pontos = [o["id"] for o in base["observacoes"] if abs(o["padronizado"]) > 2.5 or o["cook"] >= COOK_MAX]
    if pontos and len(pontos) <= max(1, 0.1 * n0):
        r = roda({}, sem=pontos)
        if r:
            saida.append(linha("pontos", "Sem " + ", ".join(f"#{i}" for i in pontos), r, tipo="diagnostico", ids=pontos))
    saida.sort(key=lambda l: (l["tipo"] == "diagnostico", l["rever"], l["atencao"], -l["r2_ajustado"]))
    return {"atual": linha("atual", "Modelo atual", base), "caminhos": saida, "meta": meta}
