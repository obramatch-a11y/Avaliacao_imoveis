"""Ajuste exploratório de uma especificação por chamada, sem estado no servidor."""
import math
from fastapi import APIRouter
from fastapi.responses import JSONResponse
from .modelagem import (_num, _transforma, _valor_bruto, ajustar_modelo,
                        montar_matriz, validar_especificacao)

router = APIRouter()


def _campo(v):
    return v.get("campo") or v.get("tecnico") or v["nome"]


def _perfil(matriz, variaveis, perfil):
    origens = {v["nome"]: v for v in variaveis}
    alvo, pendentes = {}, set()
    for c in matriz["colunas"]:
        nome = c["origem"]
        v = origens[nome]
        bruto = _valor_bruto(perfil, v)
        if c["tipo"] == "indicadora":
            if str(bruto) != c["referencia"] and not any(
                j["origem"] == nome and j.get("categoria") == str(bruto)
                for j in matriz["colunas"]
            ):
                pendentes.add(nome)
            alvo[c["nome"]] = int(str(bruto) == c["categoria"])
            continue
        if v.get("mapa") and v["tipo"] in ("proxy", "ordinal"):
            bruto = v["mapa"].get(str(bruto))
        x = _num(bruto)
        tr = v.get("transformacao", "nenhuma")
        if x is None or (tr == "quadrado" and x < 0):
            pendentes.add(nome)
            continue
        valor = _transforma(x, tr)
        if valor is None or not math.isfinite(valor):
            pendentes.add(nome)
        else:
            alvo[c["nome"]] = valor
    return (None if pendentes else alvo), sorted(pendentes)


def candidato(corpo, *, reamostrar=False):
    regs, vs = corpo["registros"], corpo["variaveis"]
    if not isinstance(regs, list) or not 3 <= len(regs) <= 500:
        raise ValueError("Selecione entre 3 e 500 registros para o laboratório.")
    if not isinstance(vs, list) or not 2 <= len(vs) <= 9:
        raise ValueError("Escolha uma resposta e de um a oito preditores.")
    ids = [r["id"] for r in regs]
    if any(type(i) not in (int, str) or i == "" for i in ids) or len(set(map(str, ids))) != len(ids):
        raise ValueError("Revise IDs ausentes ou duplicados.")
    validar_especificacao(vs)
    dep = next(v for v in vs if v["papel"] == "dependente")
    proibidos = {_campo(dep)}
    if _campo(dep) in {"valor_unitario", "valor_total"}:
        proibidos |= {"valor_unitario", "valor_total"}
    for v in vs:
        if v is dep:
            continue
        d = v.get("derivada") or {}
        if {_campo(v), d.get("a"), d.get("b")} & proibidos:
            raise ValueError("Vazamento da resposta em " + v["nome"])
        if v["tipo"] == "derivada" and not str(v.get("justificativa") or "").strip():
            raise ValueError("Justifique a variável derivada em Variáveis.")
        if v["tipo"] in ("nominal", "geografica", "proxy"):
            vals = [_valor_bruto(r, v) for r in regs]
            if v["tipo"] == "nominal" or (not v.get("mapa") and all(_num(a) is None for a in vals)):
                if len(set(map(str, vals))) > 13:
                    raise ValueError("Categoria com mais de 13 níveis. Revise a especificação.")
    mat = montar_matriz(regs, vs)
    if mat["excluidos"]:
        ex = mat["excluidos"][0]
        raise ValueError(f"Base incompatível, {len(mat['excluidos'])} exclusão(ões). "
                         f"ID {ex['id']} · {', '.join(ex['motivos'])}")
    if len(mat["colunas"]) > min(12, int(corpo.get("maximo", 12))):
        raise ValueError("Limite de regressoras excedido após codificação.")
    for v in vs:
        if v.get("transformacao") == "quadrado":
            vals = [_num(_valor_bruto(r, v)) for r in regs]
            if any(x is None or x < 0 for x in vals):
                raise ValueError("Quadrado sem inversão unívoca no domínio admitido.")
    if reamostrar:
        from .estatistica import bootstrap_coeficientes
        linhas = mat["linhas"]
        nomes = [c["nome"] for c in mat["colunas"]]
        if len(set(nomes)) != len(nomes) or "(Intercepto)" in nomes:
            raise ValueError("Confira os nomes repetidos dos coeficientes.")
        return bootstrap_coeficientes(
            [l["y"] for l in linhas], {n: [l["x"][n] for l in linhas] for n in nomes},
            b=corpo.get("b", 500), nivel=float(corpo.get("nivel", .80)), semente=0)
    alvo, falta = _perfil(mat, vs, corpo.get("perfil", {}))
    saida = ajustar_modelo(regs, vs, avaliando=alvo, graficos=True,
                           nivel_confianca=float(corpo.get("nivel", .80)))
    m = saida["modelo"]
    if m["validacao_loo"] is None:
        raise ValueError("Exclusão individual singular. Revise categorias raras e alavancagem.")
    for nome, sinal in corpo.get("sinais", {}).items():
        if nome in m["nomes"][1:] and m["coeficientes"][m["nomes"].index(nome)] * int(sinal) <= 0:
            raise ValueError("Sinal incompatível com a hipótese na escala ajustada de " + nome)
    e = saida.get("estimativa") or {}
    centro = e.get("escala_original", {}).get("estimativa")
    linhas = []
    for o in saida["observacoes"]:
        pred = o.get("sem_linha")
        delta = pred - centro if pred is not None and centro is not None else None
        linhas.append({k: o[k] for k in ("id", "residuo", "alavancagem", "cook")} |
                      {"variacao": delta, "sem_linha": pred})
    linhas.sort(key=lambda r: abs(r["variacao"]) if r["variacao"] is not None else -1,
                reverse=True)
    cv = None
    try:
        from .estatistica import validacao_cruzada
        L = mat["linhas"]; nomes_x = [c["nome"] for c in mat["colunas"]]
        r = validacao_cruzada([l["y"] for l in L], {n: [l["x"][n] for l in L] for n in nomes_x}, k=min(5, len(L)), repeticoes=3, semente=0)
        cv = {k: r[k] for k in ("k", "repeticoes", "semente", "n_predicoes", "rmse", "mae", "r2_fora_da_amostra")} | {"dobras_descartadas": len(r["dobras_descartadas"])}
    except (ValueError, ArithmeticError):
        cv = None   # sem validação cruzada quando o ajuste por dobras não é possível; nada é preenchido
    # Box-Cox da resposta na escala original (diagnóstico; a transformação continua escolhida em Variáveis)
    bc = None
    try:
        from .estatistica import box_cox
        L = mat["linhas"]; nomes_x = [c["nome"] for c in mat["colunas"]]
        y_orig = [_num(_valor_bruto(r, dep)) for r in regs]
        if all(v is not None and v > 0 for v in y_orig) and len(y_orig) == len(L):
            bc = box_cox(y_orig, {nx: [l["x"][nx] for l in L] for nx in nomes_x})
            bc["transformacao_atual"] = dep.get("transformacao", "nenhuma")
    except (ValueError, ArithmeticError):
        bc = None
    # I de Moran dos resíduos, só com coordenadas em pelo menos 80% das amostras (nunca completa coordenada)
    mo = {"disponivel": False, "motivo": "Menos de 80% das amostras têm latitude e longitude."}
    try:
        from .estatistica import moran
        res = {str(o["id"]): o["residuo"] for o in saida["observacoes"] if o.get("residuo") is not None}
        pares = []
        for r in regs:
            la, lo = _num(r.get("latitude")), _num(r.get("longitude"))
            if la is not None and lo is not None and -90 <= la <= 90 and -180 <= lo <= 180 and str(r["id"]) in res:
                pares.append((res[str(r["id"])], (la, lo)))
        if len(pares) >= max(8, 0.8 * len(regs)):
            mo = {"disponivel": True, **moran([p[0] for p in pares], [p[1] for p in pares], k=min(5, len(pares) - 1),
                                              permutacoes=499, semente=0), "com_coordenadas": len(pares), "total": len(regs)}
    except (ValueError, ArithmeticError) as exc:
        mo = {"disponivel": False, "motivo": str(exc)}
    return {
        "box_cox": bc, "moran": mo,
        "cv": cv, "assinatura": mat["assinatura"], "falta": falta, "estimativa": centro,
        "ic": e.get("escala_original", {}).get("ic"), "precisao80": e.get("grau_precisao_ic80"),
        "fora": [k for k, v in e.get("extrapolacao", {}).items() if not v["dentro"]],
        "alertas": saida["alertas_modelo"] + alertas_interacao(vs), "observacoes": linhas,
        "triagem": {k: saida["nbr14653_2"][k] for k in ("item2", "item5", "item6")},
        "loo": {k: m["validacao_loo"][k] for k in ("rmse", "mae", "press")},
        "max_cook": max(m["distancia_cook"]),
        **{k: m[k] for k in ("n", "k", "nomes", "coeficientes", "p_valores", "r2",
                            "r2_ajustado", "erro_padrao_regressao", "F", "F_p_valor",
                            "vif", "aic", "aicc", "bic", "sq_regressao", "sq_residuos",
                            "sq_total", "gl_residuos", "robusto_hc3")},
    }


@router.get("/api/laboratorio/guia")
def guia_indicadores():
    from .lab_explicacoes import guia
    return guia()


def alertas_interacao(vs: list[dict]) -> list[str]:
    """Princípio hierárquico: interação (a × b) sem as duas variáveis principais no modelo."""
    presentes = {_campo(v) for v in vs if v.get("papel") != "dependente" and v.get("tipo") != "derivada"}
    saida = []
    for v in vs:
        d = v.get("derivada") or {}
        if v.get("tipo") == "derivada" and d.get("op") == "*" and v.get("papel") != "dependente":
            faltam = [x for x in (d.get("a"), d.get("b")) if x not in presentes]
            if faltam:
                saida.append(f"Interação {v.get('nome')} sem a(s) variável(is) principal(is) {', '.join(map(str, faltam))} no modelo. "
                             "Inclua-as ou justifique (princípio hierárquico).")
    return saida


@router.post("/api/laboratorio/candidato")
def avaliar(corpo: dict):
    try:
        return JSONResponse(candidato(corpo))
    except (ValueError, TypeError, ArithmeticError, KeyError, AttributeError) as ex:
        return JSONResponse({"erro": str(ex) or "Confira as entradas."}, status_code=422)

@router.post("/api/laboratorio/candidato/bootstrap")
def reamostrar_candidato(corpo: dict):
    try:
        return JSONResponse(candidato(corpo, reamostrar=True))
    except (ValueError, TypeError, ArithmeticError, KeyError, AttributeError) as ex:
        return JSONResponse({"erro": str(ex) or "Confira as entradas."}, status_code=422)
