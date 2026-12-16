"""Métodos evolutivo e involutivo (NBR 14653-1/-2) e depreciação de Ross-Heidecke.
Nenhum parâmetro de mercado (custo, BDI, lucro, taxas, fatores) tem valor padrão: tudo é informado e justificado pelo avaliador."""
from __future__ import annotations
import math

# Coeficientes de Heidecke por estado de conservação (Dantas, quadro 3.4; Moreira/Fiker, tabela de Ross-Heidecke)
HEIDECKE = {
    "a": ("Novo", 0.0),
    "b": ("Entre novo e regular", 0.00032),
    "c": ("Regular", 0.0252),
    "d": ("Entre regular e reparos simples", 0.0809),
    "e": ("Reparos simples", 0.181),
    "f": ("Entre reparos simples e importantes", 0.332),
    "g": ("Reparos importantes", 0.526),
    "h": ("Entre reparos importantes e sem valor", 0.752),
    "i": ("Sem valor (demolição)", 1.0),
}


def _f(x):
    try:
        v = float(str(x).replace(",", ".")) if isinstance(x, str) else float(x)
        return v if math.isfinite(v) else None
    except (TypeError, ValueError):
        return None


def ross(idade: float, vida_util: float) -> float:
    """Depreciação de Ross como fração do custo depreciável: (α² + α)/2, α = idade/vida útil (limitado a 1)."""
    if idade < 0:
        raise ValueError("A idade não pode ser negativa.")
    if vida_util <= 0:
        raise ValueError("A vida útil deve ser maior que zero.")
    a = min(max(idade / vida_util, 0.0), 1.0)
    return (a * a + a) / 2.0


def ross_heidecke(idade: float, vida_util: float, estado: str) -> float:
    """Coeficiente misto d = ross + (1 - ross)·c, em fração do custo depreciável."""
    if estado not in HEIDECKE:
        raise ValueError("Estado de conservação inválido (use a a i).")
    r = ross(idade, vida_util)
    return r + (1.0 - r) * HEIDECKE[estado][1]


METODOS_DEPRECIACAO = {"ross_heidecke": "Ross-Heidecke", "linear": "Linear", "componentes": "Por componentes (Ross-Heidecke por componente)"}


def depreciacao(b: dict, rot: str) -> tuple[float, dict]:
    """Coeficiente de depreciação (fração do custo depreciável) pelo método escolhido, com a memória do cálculo."""
    metodo = b.get("metodo_depreciacao") or "ross_heidecke"
    if metodo not in METODOS_DEPRECIACAO:
        raise ValueError(f"{rot}: método de depreciação inválido.")
    idade, vida = _f(b.get("idade")), _f(b.get("vida_util"))
    if metodo == "ross_heidecke":
        d = ross_heidecke(idade, vida, b["estado"])
        return d, {"metodo": metodo, "formula": "d = R + (1 − R)·c; R = (α² + α)/2; α = idade/vida útil",
                   "alfa": min(idade / vida, 1.0), "ross": ross(idade, vida), "heidecke": HEIDECKE[b["estado"]][1]}
    if metodo == "linear":
        if idade < 0 or vida <= 0:
            raise ValueError(f"{rot}: idade e vida útil inválidas.")
        d = min(idade / vida, 1.0)
        return d, {"metodo": metodo, "formula": "d = idade / vida útil (limitado a 1)", "alfa": d}
    comps = b.get("componentes") or []
    if len(comps) < 2:
        raise ValueError(f"{rot}: informe ao menos dois componentes (nome, peso %, idade, vida útil, estado).")
    soma_p, d, mem = 0.0, 0.0, []
    for j, c in enumerate(comps, 1):
        nome = str(c.get("nome") or f"Componente {j}").strip()
        pz, ic, vc = _f(c.get("peso_pct")), _f(c.get("idade")), _f(c.get("vida_util"))
        if pz is None or ic is None or vc is None or pz <= 0 or c.get("estado") not in HEIDECKE:
            raise ValueError(f"{rot}: componente «{nome}» precisa de peso (%), idade, vida útil e estado (a a i).")
        dj = ross_heidecke(ic, vc, c["estado"])
        soma_p += pz
        d += pz / 100.0 * dj
        mem.append({"nome": nome, "peso_pct": pz, "idade": ic, "vida_util": vc, "estado": c["estado"], "coef": dj, "contribuicao": pz / 100.0 * dj})
    if abs(soma_p - 100.0) > 0.5:
        raise ValueError(f"{rot}: os pesos dos componentes somam {soma_p:.1f}%; devem somar 100%.")
    return d, {"metodo": metodo, "formula": "d = Σ pesoᵢ · dᵢ (dᵢ por Ross-Heidecke de cada componente)", "componentes": mem}


def _exige(d: dict, campos: list[tuple[str, str]], bloco: str):
    falta = [rot for k, rot in campos if _f(d.get(k)) is None]
    if falta:
        raise ValueError(f"{bloco}: informe " + ", ".join(falta) + ".")


def _just(d: dict, rot: str):
    if not str(d.get("justificativa") or "").strip():
        raise ValueError(f"{rot}: informe a justificativa/fonte.")


VARIACOES_SENS = (-20, -10, 0, 10, 20)


def _sensibilidade(cfg: dict) -> dict:
    """Efeito, sobre o valor final, de variar um parâmetro por vez (-20% a +20%). Não é análise de risco nem intervalo de confiança."""
    import copy

    def com(variacao, parametro):
        c = copy.deepcopy(cfg); c["_sem_sensibilidade"] = True
        k = 1 + variacao / 100.0
        if parametro == "terreno":
            t = c["terreno"]
            for campo in (("valor",) if _f(t.get("valor")) is not None else ("valor_unitario",)):
                t[campo] = _f(t[campo]) * k
        elif parametro == "custo":
            for b in c["benfeitorias"]:
                b["custo_unitario"] = _f(b["custo_unitario"]) * k
        elif parametro == "comercializacao":
            c["comercializacao"]["valor"] = _f(c["comercializacao"]["valor"]) * k
        elif parametro == "vida_util":
            for b in c["benfeitorias"]:
                b["vida_util"] = _f(b["vida_util"]) * k
        return evolutivo(c)["valor"]
    nomes = {"terreno": "Valor do terreno", "custo": "Custo unitário de construção", "comercializacao": "Fator de comercialização", "vida_util": "Vida útil"}
    base = evolutivo({**cfg, "_sem_sensibilidade": True})["valor"]
    linhas = []
    for p, rot in nomes.items():
        vals = [com(v, p) for v in VARIACOES_SENS]
        linhas.append({"parametro": p, "rotulo": rot, "valores": vals, "delta_pct": [(x / base - 1) * 100 if base else None for x in vals]})
    return {"variacoes_pct": list(VARIACOES_SENS), "base": base, "linhas": linhas,
            "nota": "Um parâmetro por vez, os demais fixos. Mostra quais premissas mais movem o valor; não mede incerteza."}


def evolutivo(cfg: dict) -> dict:
    """Valor = (terreno + benfeitorias depreciadas) × fator de comercialização."""
    t = cfg.get("terreno") or {}
    vt = _f(t.get("valor"))
    if vt is None:
        a, u = _f(t.get("area")), _f(t.get("valor_unitario"))
        if a is None or u is None:
            raise ValueError("Terreno: informe o valor total ou a área e o valor unitário (R$/m²).")
        if a <= 0 or u <= 0:
            raise ValueError("Informe área e preço unitário positivos.")
        vt = a * u
    if vt < 0:
        raise ValueError("Terreno: valor negativo.")
    # unidade em condomínio/prédio: só a parte do terreno que cabe à unidade (fração ideal = área relativa do terreno)
    fi = _f(t.get("fracao_ideal_pct"))
    terreno_inteiro, area_rel_terreno = vt, None
    if fi is not None:
        if not 0 < fi <= 100:
            raise ValueError("Terreno: a fração ideal deve estar entre 0 e 100% (ex.: 0,85% ou 12,5%).")
        vt = terreno_inteiro * fi / 100.0
        a_t = _f(t.get("area"))
        area_rel_terreno = a_t * fi / 100.0 if a_t is not None else None
    _just(t, "Terreno")
    bens = cfg.get("benfeitorias") or []
    if not bens:
        raise ValueError("Informe ao menos uma benfeitoria.")
    linhas, soma_ca, soma_cn, avisos = [], 0.0, 0.0, []
    for i, b in enumerate(bens, 1):
        rot = f"Benfeitoria {i}"
        _exige(b, [("area", "a área (m²)"), ("custo_unitario", "o custo unitário (R$/m²)"), ("residual_pct", "o valor residual (%)"), ("idade", "a idade (anos)"), ("vida_util", "a vida útil (anos)")], rot)
        _just(b, rot + " (custo unitário)")
        if b.get("estado") not in HEIDECKE:
            raise ValueError(f"{rot}: escolha o estado de conservação.")
        area, cu, res, idade, vida = (_f(b[k]) for k in ("area", "custo_unitario", "residual_pct", "idade", "vida_util"))
        # Trava de dupla depreciação: custo que já desconta o desgaste não pode passar por Ross-Heidecke de novo.
        origem = b.get("origem_custo")
        if origem not in (None, "", "novo", "ja_depreciado"):
            raise ValueError(f"{rot}: origem do custo inválida (use «novo» ou «ja_depreciado»).")
        if origem == "ja_depreciado" and (idade > 0 or b["estado"] != "a" or res > 0):
            raise ValueError(f"{rot}: dupla depreciação bloqueada. O custo informado já desconta o desgaste; "
                             "para não depreciar de novo, use idade 0, estado «a» (novo) e residual 0, ou informe o custo de construir NOVO.")
        if origem in (None, ""):
            avisos.append(f"{rot}: a origem do custo unitário não foi declarada. Confirme que é o custo de construir NOVO, sem desconto de desgaste, "
                          "senão haverá dupla depreciação.")
        if area <= 0 or cu <= 0:
            raise ValueError(f"{rot}: área e custo unitário devem ser positivos.")
        if not 0 <= res <= 100:
            raise ValueError(f"{rot}: o residual deve estar entre 0 e 100%.")
        base_c = b.get("base_custo")
        if base_c not in (None, "", "cub", "orcamento", "outro"):
            raise ValueError(f"{rot}: base do custo inválida (use «cub», «orcamento» ou «outro»).")
        if base_c == "cub" and not b.get("parcelas_adicionais"):
            from app.nbr12721 import NAO_INCLUIDOS_NO_CUB
            avisos.append(f"{rot}: o CUB não inclui, entre outros, {NAO_INCLUIDOS_NO_CUB[0]}; {NAO_INCLUIDOS_NO_CUB[1]}; "
                          f"{NAO_INCLUIDOS_NO_CUB[7]}; {NAO_INCLUIDOS_NO_CUB[8]} (NBR 12721, 8.3.5). Some essas parcelas ao custo "
                          "(NBR 14653-2, 8.3.1.1.3) ou declare que já estão incluídas.")
        ac = _f(b.get("area_comum")) or 0.0
        ce = _f(b.get("coef_equiv"))
        if ce is not None and b.get("dependencia"):
            from app.nbr12721 import verificar_coeficiente
            aviso_c = verificar_coeficiente(b["dependencia"], ce)
            if aviso_c:
                avisos.append(f"{rot}: {aviso_c}")
        if ac < 0:
            raise ValueError(f"{rot}: a área comum não pode ser negativa.")
        if ce is not None and ce <= 0:
            raise ValueError(f"{rot}: o coeficiente de equivalência deve ser maior que zero.")
        area_eq = (area + ac) * (ce if ce is not None else 1.0)  # área relativa de construção (privativa + comum rateada) × equivalência de custo
        cn = area_eq * cu
        cd = cn * (1 - res / 100.0)
        d, mem_dep = depreciacao(b, rot)
        dep = d * cd
        ca = cn - dep
        soma_cn += cn
        soma_ca += ca
        linhas.append({"descricao": b.get("descricao") or f"Benfeitoria {i}", "area": area, "area_comum": ac, "coef_equiv": ce, "area_equivalente": area_eq, "custo_unitario": cu, "custo_novo": cn, "custo_depreciavel": cd,
                       "idade": idade, "vida_util": vida, "estado": b["estado"], "estado_nome": HEIDECKE[b["estado"]][0], "coef_ross": ross(idade, vida),
                       "coef_heidecke": HEIDECKE[b["estado"]][1], "origem_custo": origem or None, "coef_depreciacao": d, "depreciacao": dep, "custo_reedicao": ca,
                       "metodo_depreciacao": mem_dep["metodo"], "memoria_depreciacao": mem_dep, "base_custo": base_c or None,
                       "parcelas_adicionais": bool(b.get("parcelas_adicionais")), "justificativa": b.get("justificativa")})
    fc = cfg.get("comercializacao") or {}
    f = _f(fc.get("valor"))
    if f is None or f <= 0:
        raise ValueError("Fator de comercialização: informe o valor (use 1,00 se não houver diferença, justificando).")
    _just(fc, "Fator de comercialização")
    base = vt + soma_ca
    total = base * f
    sens = None if cfg.get("_sem_sensibilidade") else _sensibilidade(cfg)
    etapas = _etapas(t, vt, fi, linhas, f, fc, base, total, sens)
    return {"avisos": avisos, "sensibilidade": sens, "etapas": etapas, "terreno": vt, "terreno_inteiro": terreno_inteiro, "fracao_ideal_pct": fi, "area_relativa_terreno": area_rel_terreno, "benfeitorias": linhas, "custo_novo_total": soma_cn, "custo_reedicao_total": soma_ca, "depreciacao_total": soma_cn - soma_ca,
            "subtotal": base, "fator_comercializacao": f, "valor": total,
            "participacao": {"terreno": vt / base if base else None, "benfeitorias": soma_ca / base if base else None},
            "obs": "Resultado informativo; grau de fundamentação/precisão não é declarado pelo app. Parâmetros e justificativas são do avaliador (NBR 14653-1, método evolutivo)."}


def _etapas(t, vt, fi, linhas, f, fc, base, total, sens) -> list[dict]:
    """Memória de cálculo nas 10 etapas do método evolutivo: VI = (VT + CB) × FC."""
    brl = lambda x: f"R$ {x:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")
    bens = "; ".join(f"{l['descricao']}: {l['area']:g} m²" + (f" + {l['area_comum']:g} m² comum" if l["area_comum"] else "") for l in linhas)
    proj = "; ".join(f"{l['descricao']}: base {({'cub': 'CUB (projeto-padrão)', 'orcamento': 'orçamento', 'outro': 'outra fonte'}).get(l['base_custo'], 'não informada')}" for l in linhas)
    return [
        {"n": 1, "etapa": "Valor do terreno", "resultado": vt, "memoria": f"VT = {brl(vt)}" + (f" (fração ideal {fi:g}%)" if fi else ""), "justificativa": t.get("justificativa")},
        {"n": 2, "etapa": "Caracterização das benfeitorias", "memoria": bens},
        {"n": 3, "etapa": "Projeto-padrão / base do custo", "memoria": proj},
        {"n": 4, "etapa": "Área equivalente", "memoria": "; ".join(f"{l['descricao']}: ({l['area']:g} + {l['area_comum']:g}) × {l['coef_equiv'] or 1:g} = {l['area_equivalente']:g} m²" for l in linhas)},
        {"n": 5, "etapa": "Custo de reprodução (novo)", "resultado": sum(l["custo_novo"] for l in linhas),
         "memoria": "; ".join(f"{l['descricao']}: {l['area_equivalente']:g} m² × {brl(l['custo_unitario'])}/m² = {brl(l['custo_novo'])}" for l in linhas)},
        {"n": 6, "etapa": "Parcelas não contempladas pelo CUB", "memoria": "; ".join(
            f"{l['descricao']}: " + ("declaradas incluídas no custo unitário" if l["parcelas_adicionais"] else ("não declaradas (ver aviso)" if l["base_custo"] == "cub" else "não se aplica (custo não é CUB)")) for l in linhas)},
        {"n": 7, "etapa": "Depreciação", "resultado": sum(l["depreciacao"] for l in linhas),
         "memoria": "; ".join(f"{l['descricao']}: {METODOS_DEPRECIACAO[l['metodo_depreciacao']]}, d = {l['coef_depreciacao']:.4f} × custo depreciável {brl(l['custo_depreciavel'])} = {brl(l['depreciacao'])}" for l in linhas)},
        {"n": 8, "etapa": "Fator de comercialização", "resultado": f, "memoria": f"FC = {f:g}", "justificativa": fc.get("justificativa")},
        {"n": 9, "etapa": "Resultado", "resultado": total, "memoria": f"VI = ({brl(vt)} + {brl(base - vt)}) × {f:g} = {brl(total)}"},
        {"n": 10, "etapa": "Sensibilidade", "memoria": "; ".join(f"{x['rotulo']}: {x['delta_pct'][0]:+.1f}% a {x['delta_pct'][-1]:+.1f}%" for x in sens["linhas"]) if sens else "não calculada"},
    ]


CAMPOS_INV = [("area_vendavel", "a área vendável (m²)"), ("preco_venda_m2", "o preço de venda (R$/m²)"), ("area_construida", "a área construída (m²)"),
              ("custo_m2", "o custo de construção (R$/m²)"), ("outras_despesas_pct", "as demais despesas da obra (%)"), ("despesas_venda_pct", "as despesas de venda e impostos (%)"),
              ("lucro_pct", "o lucro do empreendedor (% do VGV)"), ("prazo_obra_meses", "o prazo médio de desembolso da obra (meses)"),
              ("prazo_receb_meses", "o prazo médio de recebimento (meses)"), ("taxa_mensal_pct", "a taxa de desconto mensal (%)"), ("aquisicao_pct", "os custos de aquisição do terreno (%)")]


def _terreno_inv(c: dict, preco_f: float = 1.0, custo_f: float = 1.0) -> dict:
    i = c["taxa_mensal_pct"] / 100.0
    vgv = c["area_vendavel"] * c["preco_venda_m2"] * preco_f
    receita = vgv * (1 - c["despesas_venda_pct"] / 100.0)
    custo = c["area_construida"] * c["custo_m2"] * custo_f * (1 + c["outras_despesas_pct"] / 100.0)
    vp_r = receita / (1 + i) ** c["prazo_receb_meses"]
    vp_c = custo / (1 + i) ** c["prazo_obra_meses"]
    lucro = vgv * c["lucro_pct"] / 100.0
    terreno = (vp_r - vp_c - lucro) / (1 + c["aquisicao_pct"] / 100.0)
    return {"vgv": vgv, "receita_liquida": receita, "custo_obra": custo, "vp_receita": vp_r, "vp_custo": vp_c, "lucro": lucro, "terreno": terreno}


def involutivo(cfg: dict) -> dict:
    """Valor residual do terreno a partir de um empreendimento hipotético (VGV − custos − lucro, a valor presente)."""
    _exige(cfg, CAMPOS_INV, "Involutivo")
    _just(cfg.get("justificativa_projeto") and {"justificativa": cfg["justificativa_projeto"]} or {}, "Projeto hipotético (aproveitamento eficiente)")
    c = {k: float(_f(cfg[k])) for k, _ in CAMPOS_INV}
    for k in ("area_vendavel", "preco_venda_m2", "area_construida", "custo_m2"):
        if c[k] <= 0:
            raise ValueError(f"Involutivo: {k} deve ser maior que zero.")
    for k in ("prazo_obra_meses", "prazo_receb_meses"):
        if c[k] < 0:
            raise ValueError("Os prazos não podem ser negativos.")
    if c["taxa_mensal_pct"] < 0 or c["taxa_mensal_pct"] > 20:
        raise ValueError("Taxa mensal fora do intervalo plausível (0 a 20%).")
    base = _terreno_inv(c)
    var = [-0.2, -0.1, 0.0, 0.1, 0.2]
    grade = [[_terreno_inv(c, 1 + p, 1 + q)["terreno"] for p in var] for q in var]
    a_t = _f(cfg.get("area_terreno"))
    out = dict(base)
    out.update({"valor_terreno": base["terreno"], "viavel": base["terreno"] > 0, "valor_m2_terreno": (base["terreno"] / a_t) if a_t and a_t > 0 else None,
                "sensibilidade": {"variacoes": var, "linhas_custo": var, "colunas_preco": var, "terreno": grade},
                "obs": "Resultado informativo; depende do projeto hipotético e dos parâmetros informados (NBR 14653-1, método involutivo). Terreno ≤ 0 indica empreendimento inviável nas premissas."})
    if base["terreno"] <= 0:
        out["alerta"] = "Com estas premissas o empreendimento não comporta valor de terreno positivo. Revise preço de venda, custo, lucro ou prazos."
    return out
