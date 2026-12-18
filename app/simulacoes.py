"""Simulações de melhoria do modelo (apoio à decisão do avaliador).

Cada cenário refaz o ajuste com o MESMO motor determinístico (`ajustar_modelo`) e informa os critérios quantitativos da
NBR 14653-2:2011 que dependem só dos dados (itens 2, 5 e 6). Nada aqui decide pelo avaliador nem declara grau de fundamentação:
os cenários mostram o efeito de cada mudança para que ele escolha, com a justificativa técnica que a norma exige.
"""
from __future__ import annotations

import copy
import re
from typing import Any

from app.diagnosticos_extra import boxcox, chauvenet
from app.modelagem import EspecificacaoInvalida, ajustar_modelo, montar_matriz

MAX_N = 3000          # acima disso só os cenários mais baratos
MAX_REMOCOES = 14
LIMITE_P_ITEM5 = 0.30  # maior p-valor tolerado na Tabela 1, item 5 (Grau I)


def _ni(n: int) -> float:
    return 3 if n <= 30 else 0.1 * n if n <= 100 else 10


def _resumo(m: dict) -> dict:
    mo, nb = m["modelo"], m["nbr14653_2"]
    vif = [v for v in (mo.get("vif") or {}).values() if v is not None]
    return {
        "n": mo["n"], "k": mo["k"], "n_sobre_k1": round(mo["n"] / (mo["k"] + 1), 2),
        "r2": round(mo["r2"], 4), "r2_aj": round(mo["r2_ajustado"], 4), "F_p": mo["F_p_valor"], "pior_p": nb["pior_p_regressor"],
        "item2": nb["item2"], "item5": nb["item5"], "item6": nb["item6"], "teto": nb["resumo"].get("teto_pelos_itens_quantitativos"),
        "jb_p": mo["normalidade"]["p_valor"], "bp_p": (mo.get("heterocedasticidade_bp") or {}).get("p_valor"), "dw": mo["durbin_watson"],
        "vif_max": round(max(vif), 2) if vif else None, "categorias_ralas": len(nb["micronumerosidade_ni"]),
        "influentes": len(m["observacoes_influentes"]),
    }


_ORD = {"III": 3, "II": 2, "I": 1, None: 0}


def _pontos(r: dict) -> int:
    """Soma dos graus (III=3, II=2, I=1, não atende=0) dos itens 2, 5 e 6 — usado só para ordenar sugestões."""
    return sum(_ORD.get(r.get(k), 0) for k in ("item2", "item5", "item6"))


def _roda(regs, vars_, ids, extra=None) -> dict | None:
    try:
        return ajustar_modelo(regs, vars_, ids, None, 0.80)
    except (EspecificacaoInvalida, ValueError, ZeroDivisionError):
        return None


def _p_por_variavel(m: dict) -> dict[str, float]:
    """Menor p-valor de cada variável original (para nominais, o melhor entre as indicadoras)."""
    mo, out = m["modelo"], {}
    por_origem = {c["nome"]: c["origem"] for c in m["matriz"]["colunas"]}
    for nome, p in zip(mo["nomes"][1:], mo["p_valores"][1:]):
        o = por_origem.get(nome, nome)
        out[o] = min(out.get(o, 1.0), p)
    return out


def _mediana(v: list[float]) -> float:
    s_ = sorted(v); n = len(s_)
    return s_[n // 2] if n % 2 else (s_[n // 2 - 1] + s_[n // 2]) / 2


def _agrupa_1d(valores: list[float], k: int) -> list[int]:
    """Partição ótima (mínima soma de quadrados dentro dos grupos) de valores ORDENADOS em k grupos contíguos (programação dinâmica).
    Devolve o rótulo 0..k-1 de cada posição."""
    n = len(valores)
    pre, pre2 = [0.0], [0.0]
    for x in valores:
        pre.append(pre[-1] + x); pre2.append(pre2[-1] + x * x)

    def sse(i, j):  # [i, j)
        m = j - i
        return pre2[j] - pre2[i] - (pre[j] - pre[i]) ** 2 / m
    INF = float("inf")
    d = [[INF] * (n + 1) for _ in range(k + 1)]; cut = [[0] * (n + 1) for _ in range(k + 1)]
    d[0][0] = 0.0
    for g in range(1, k + 1):
        for j in range(g, n + 1):
            for i in range(g - 1, j):
                c = d[g - 1][i] + sse(i, j)
                if c < d[g][j]:
                    d[g][j], cut[g][j] = c, i
    rot, j = [0] * n, n
    for g in range(k, 0, -1):
        i = cut[g][j]
        for t in range(i, j):
            rot[t] = g - 1
        j = i
    return rot


def _cenarios_alocados(registros, variaveis, ids_usados, selec, dep):
    """Para cada variável de texto com muitas categorias, propõe códigos alocados (A.6) por análise de agrupamento do valor mediano por categoria."""
    out = []
    ycampo = dep.get("campo") or dep.get("tecnico") or dep["nome"]
    for v in variaveis:
        if v["papel"] != "independente" or v["tipo"] not in ("nominal", "proxy", "geografica") or v.get("mapa"):
            continue
        campo = v.get("campo") or v.get("tecnico") or v["nome"]
        por: dict[str, list[float]] = {}
        for r in selec:
            x, y = r.get(campo), r.get(ycampo)
            try:
                y = float(y)
            except (TypeError, ValueError):
                continue
            if x not in (None, "") and y == y:
                por.setdefault(str(x), []).append(y)
        if len(por) < 6:
            continue
        cats = sorted(por, key=lambda c: (_mediana(por[c]), c))
        meds = [_mediana(por[c]) for c in cats]
        for k in (3, 4, 5, 6):
            if k >= len(cats):
                break
            rot = _agrupa_1d(meds, k)
            mapa = {c: rot[i] + 1 for i, c in enumerate(cats)}
            grupos = {str(g + 1): [c for i, c in enumerate(cats) if rot[i] == g] for g in range(k)}
            just = (f"Códigos alocados (NBR 14653-2, A.6) construídos por análise de agrupamento do valor mediano por {v['nome']} em {k} grupos, "
                    f"em ordem crescente de valor (1 = menor). Critérios a conferir pelo avaliador; extrapolação vedada.")
            vs = [dict(w, tipo="ordinal", mapa=mapa, justificativa=just, referencia=None) if w["nome"] == v["nome"] else w for w in variaveis]
            m = _roda(registros, vs, ids_usados)
            out.append((f"alocado_{v['nome']}_{k}", f"{v['nome']} como código alocado em {k} grupos",
                        f"substitui as {len(cats)} indicadoras de {v['nome']} por UMA variável de código (1 a {k}), por agrupamento do valor mediano", m,
                        {"aplica_variavel": {"nome": v["nome"], "tipo": "ordinal", "mapa": mapa, "justificativa": just}, "grupos_codigos": {kk: vv[:30] for kk, vv in grupos.items()},
                         "categorias_com_menos_de_3_dados": sorted(c for c in cats if len(por[c]) < 3)[:30]}))
    return out


def simular(registros: list[dict], variaveis: list[dict], ids_usados: list[Any] | None) -> dict:
    base = _roda(registros, variaveis, ids_usados)
    if base is None:
        raise EspecificacaoInvalida("não foi possível ajustar o modelo atual para simular melhorias")
    cen: list[dict] = []
    barato = base["modelo"]["n"] > MAX_N

    def add(cid, titulo, o_que, m, variaveis_removidas=None, extra=None):
        if m is None:
            cen.append({"id": cid, "titulo": titulo, "o_que_muda": o_que, "viavel": False}); return
        d = {"id": cid, "titulo": titulo, "o_que_muda": o_que, "viavel": True, **_resumo(m)}
        if variaveis_removidas:
            d["remove_variaveis"] = variaveis_removidas
            if any(re.search(r"bairro|local|zona|regi|distr|geogr", x, re.I) for x in variaveis_removidas):
                d["perde_localizacao"] = True   # a norma pede que a localização seja considerada; não sugerir como melhor caminho
        if extra:
            d.update(extra)
        cen.append(d)

    add("base", "Modelo atual", "nada", base)
    indep = [v for v in variaveis if v["papel"] == "independente"]
    usados = set(ids_usados) if ids_usados is not None else None
    selec = [r for r in registros if usados is None or r.get("id") in usados]

    # 1) agrupar categorias com poucos dados (micronumerosidade, A.2 a)
    regs2, vars2, grupos = copy.deepcopy(registros), copy.deepcopy(variaveis), {}
    for v in indep:
        if v["tipo"] not in ("nominal", "proxy", "geografica"):
            continue
        campo = v.get("campo") or v.get("tecnico") or v["nome"]
        cont: dict[str, int] = {}
        for r in selec:
            x = r.get(campo)
            if x not in (None, ""):
                cont[str(x)] = cont.get(str(x), 0) + 1
        lim = _ni(sum(cont.values()))
        ralas = sorted(c for c, q in cont.items() if q < lim)
        if len(ralas) >= 2:
            grupos[v["nome"]] = ralas
            for r in regs2:
                if str(r.get(campo)) in ralas:
                    r[campo] = "Outros (agrupado)"
            for w in vars2:
                if w["nome"] == v["nome"]:
                    w.pop("referencia", None)
    m_g = _roda(regs2, vars2, ids_usados) if grupos else None
    if grupos:
        add("agrupar", "Agrupar categorias com poucos dados",
            "; ".join(f"{k}: {len(v)} categorias com menos de ni dados viram 'Outros'" for k, v in grupos.items()), m_g,
            extra={"agrupamentos": {k: v[:25] for k, v in grupos.items()}})

    # 1b) código alocado por agrupamento (A.6) — a alternativa da norma às dezenas de indicadoras
    for cid, tit, oq, m_, ex in _cenarios_alocados(registros, variaveis, ids_usados, selec, next(v for v in variaveis if v["papel"] == "dependente")):
        add(cid, tit, oq, m_, extra=ex)

    # 2) remover cada variável independente isoladamente
    if len(indep) > 1:
        for v in indep[:MAX_REMOCOES]:
            vs = [dict(w, papel="ignorar") if w["nome"] == v["nome"] else w for w in variaveis]
            add(f"sem_{v['nome']}", f"Sem a variável {v['nome']}", f"retira {v['nome']} do modelo", _roda(registros, vs, ids_usados), [v["nome"]])

    # 3) retirar observações influentes sinalizadas
    inf = base["observacoes_influentes"]
    if inf and len(inf) <= max(3, base["modelo"]["n"] // 10):
        ids = [r["id"] for r in selec if r["id"] not in set(inf)]
        add("sem_influentes", "Sem observações influentes", f"retira as amostras {', '.join('#'+str(i) for i in inf)} (confira cada uma antes de retirar)", _roda(registros, variaveis, ids),
            extra={"retira_amostras": inf})

    # 4) transformação da dependente sugerida por Box–Cox (ou ln, se não houver sugestão)
    dep = next(v for v in variaveis if v["papel"] == "dependente")
    bc = None
    if dep.get("transformacao", "nenhuma") == "nenhuma" and not barato:
        try:
            mat = montar_matriz(registros, variaveis, ids_usados)
            ys = [l["y"] for l in mat["linhas"]]
            cols = {c["nome"]: [l["x"][c["nome"]] for l in mat["linhas"]] for c in mat["colunas"]}
            bc = boxcox(ys, cols)
        except (EspecificacaoInvalida, ValueError):
            bc = None
        usa = {"ln": "ln", "raiz": "raiz", "inversa": "inversa", "quadrado": "quadrado"}.get((bc or {}).get("sugerida"), "ln")
        vs = [dict(w, transformacao=usa) if w["papel"] == "dependente" else w for w in variaveis]
        tit = {"ln": "Dependente em logaritmo natural", "raiz": "Dependente em raiz quadrada", "inversa": "Dependente em inversa", "quadrado": "Dependente ao quadrado"}[usa]
        extra = {"muda_dependente_para": usa}
        if bc:
            extra["box_cox"] = {"lambda": round(bc["lambda"], 2), "intervalo95": bc["intervalo95"], "sugerida": bc["sugerida"]}
        lam_txt = ("%.2f" % bc["lambda"]).replace(".", ",") if bc else ""
        add("dep_transf", tit, f"usa {usa} do valor unitário" + (f" (Box–Cox: λ ≈ {lam_txt})" if bc else ""), _roda(registros, vs, ids_usados), extra=extra)

    # 4b) valores atípicos da dependente (Chauvenet)
    ych = [(r["id"], float(r.get(dep.get("campo") or dep.get("tecnico") or dep["nome"]))) for r in selec if isinstance(r.get(dep.get("campo") or dep.get("tecnico") or dep["nome"]), (int, float))]
    atip = chauvenet([v for _, v in ych], [i for i, _ in ych]) if ych else []
    if atip and len(atip) <= max(2, len(ych) // 10):
        ids = [r["id"] for r in selec if r["id"] not in set(atip)]
        add("sem_chauvenet", "Sem valores atípicos (Chauvenet)", f"retira {', '.join('#'+str(i) for i in atip)} da variável dependente (confira os anúncios)", _roda(registros, variaveis, ids), extra={"retira_amostras": atip})

    # 4c) melhor subconjunto de variáveis (todas as combinações; Cp de Mallows)
    if 2 <= len(indep) <= 7 and not barato:
        import itertools
        import time
        t0, achados = time.time(), []
        full = base
        s2full = full["modelo"]["sq_residuos"] / max(1, full["modelo"]["gl_residuos"])
        for r_ in range(1, len(indep)):
            for sub in itertools.combinations(indep, r_):
                if time.time() - t0 > 6:
                    break
                nomes = {w["nome"] for w in sub}
                vs = [dict(w, papel="ignorar") if (w["papel"] == "independente" and w["nome"] not in nomes) else w for w in variaveis]
                m_ = _roda(registros, vs, ids_usados)
                if m_ is None or m_["modelo"]["n"] != full["modelo"]["n"]:
                    continue
                p_ = m_["modelo"]["k"] + 1
                cp = m_["modelo"]["sq_residuos"] / s2full - (m_["modelo"]["n"] - 2 * p_) if s2full > 0 else None
                achados.append((m_, [w["nome"] for w in indep if w["nome"] not in nomes], cp))
        if achados:
            m_, removidas, cp = max(achados, key=lambda t: (_pontos(_resumo(t[0])), t[0]["modelo"]["r2_ajustado"]))
            if _pontos(_resumo(m_)) > _pontos(_resumo(base)) or m_["modelo"]["r2_ajustado"] > base["modelo"]["r2_ajustado"] + 0.02:
                add("subconjunto", "Melhor subconjunto de variáveis", f"mantém {', '.join(w['nome'] for w in indep if w['nome'] not in removidas)}; retira {', '.join(removidas)} (testadas {len(achados)} combinações)", m_, removidas,
                    extra={"cp_mallows": round(cp, 2) if cp is not None else None, "combinacoes_testadas": len(achados)})

    # 5) eliminação regressiva: parte do melhor entre atual e agrupado e tira, uma a uma, a variável menos significativa
    if len(indep) > 1:
        regs_b, vars_b, m_b = (regs2, vars2, m_g) if (m_g and _pontos(_resumo(m_g)) >= _pontos(_resumo(base))) else (registros, variaveis, base)
        retiradas: list[str] = []
        for _ in range(MAX_REMOCOES):
            ps = _p_por_variavel(m_b)
            if len(ps) <= 1:
                break
            pior = max(ps, key=ps.get)
            if ps[pior] <= LIMITE_P_ITEM5:
                break
            retiradas.append(pior)
            vars_b = [dict(w, papel="ignorar") if w["nome"] == pior else w for w in vars_b]
            novo = _roda(regs_b, vars_b, ids_usados)
            if novo is None:
                retiradas.pop(); break
            m_b = novo
        if retiradas:
            add("regressiva", "Eliminação regressiva" + (" (com categorias agrupadas)" if regs_b is regs2 else ""),
                "retira, uma a uma, as variáveis menos significativas (p > 0,30): " + ", ".join(retiradas), m_b, retiradas,
                extra={"agrupa_categorias": bool(regs_b is regs2)})

    ok = [c for c in cen if c["viavel"] and c["id"] != "base" and not c.get("perde_localizacao")]
    ordem = sorted(ok, key=lambda c: (-_pontos(c), -c["r2_aj"]))
    return {"base": cen[0], "cenarios": cen, "melhor_sugerido": ordem[0]["id"] if ordem and _pontos(ordem[0]) > _pontos(cen[0]) else None,
            "aviso": "Simulações exploratórias: mostram o efeito de cada mudança nos critérios quantitativos; a escolha, a coerência econômica e a justificativa são do avaliador."}
