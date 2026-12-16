"""Critérios QUANTITATIVOS da ABNT NBR 14653-2:2011 (modelos de regressão linear), conferidos contra o texto da norma.

Fonte: ABNT NBR 14653-2:2011, Tabela 1 (itens 2, 4, 5, 6), Tabela 2, Tabela 5 e Anexo A.2 (micronumerosidade).
O que NÃO é verificável por cálculo e fica com o avaliador: item 1 (caracterização do imóvel avaliando), item 3
(identificação dos dados, fotos, características observadas no local), exigências do 9.2.1.1 e coerência/elasticidades.
Este módulo calcula apenas o enquadramento de cada item quantitativo; não declara conformidade nem grau final do laudo.
"""
from __future__ import annotations

from typing import Callable

ITEM = {
    2: "Quantidade mínima de dados efetivamente utilizados — 6(k+1), 4(k+1), 3(k+1) [Tabela 1, item 2]",
    4: "Extrapolação [Tabela 1, item 4]",
    5: "Nível de significância máximo de cada regressor, teste bicaudal — 10 %, 20 %, 30 % [Tabela 1, item 5]",
    6: "Nível de significância máximo do teste F — 1 %, 2 %, 5 % [Tabela 1, item 6]",
}
_ORDEM = {"III": 3, "II": 2, "I": 1, None: 0}


def grau_item2(n: int, k: int) -> str | None:
    for g, m in (("III", 6), ("II", 4), ("I", 3)):
        if n >= m * (k + 1):
            return g
    return None


def grau_item5(p_regressores: list[float]) -> str | None:
    """p-valores bicaudais de CADA regressor (sem o intercepto). Vale o pior."""
    if not p_regressores or any(not 0 <= p <= 1 for p in p_regressores):
        return None
    pior = max(p_regressores)
    for g, lim in (("III", 0.10), ("II", 0.20), ("I", 0.30)):
        if pior <= lim:
            return g
    return None


def grau_item6(p_f: float | None) -> str | None:
    if p_f is None or not 0 <= p_f <= 1:
        return None
    for g, lim in (("III", 0.01), ("II", 0.02), ("I", 0.05)):
        if p_f <= lim:
            return g
    return None


def grau_precisao(amplitude_ic80: float | None) -> str | None:
    """Tabela 5: amplitude do IC de 80 % em torno da estimativa de tendência central: ≤30 % III, ≤40 % II, ≤50 % I."""
    if amplitude_ic80 is None or not 0 <= amplitude_ic80 < float("inf"):
        return None
    for g, lim in (("III", 0.30), ("II", 0.40), ("I", 0.50)):
        if amplitude_ic80 <= lim:
            return g
    return None


def micronumerosidade(n: int, contagens: dict[str, int]) -> list[str]:
    """Anexo A.2 a): ni = dados de mesma característica (variáveis dicotômicas/qualitativas).
    n ≤ 30 → ni ≥ 3; 30 < n ≤ 100 → ni ≥ 10 % de n; n > 100 → ni ≥ 10."""
    minimo = 3 if n <= 30 else (0.10 * n if n <= 100 else 10)
    return [f"{nome}: {c} dado(s) com essa característica; a NBR 14653-2:2011, A.2 a), pede ni ≥ {minimo:g} para n = {n}."
            for nome, c in contagens.items() if c < minimo]


def item4_extrapolacao(vars_info: list[dict], estimar: Callable[[dict[str, float]], float | None]) -> dict:
    """Tabela 1, item 4 (extrapolação).
    vars_info: [{nome, minimo, maximo, valor, dicotomica}] em MEDIDAS ORIGINAIS (antes de transformações).
    estimar(valores_originais_por_nome) → valor central na escala original (ou None).

    Interpretação adotada (a redação da norma é ambígua; registrada no resultado): "não superiores a 100 % do limite
    amostral superior" = até 2× o máximo; "nem inferiores à metade do limite amostral inferior" = no mínimo 0,5× o mínimo.
    "Valor estimado não ultrapasse 15 % (II) / 20 % (I) do valor calculado no limite da fronteira amostral" =
    |V(avaliando) − V(variável no limite)| / V(variável no limite) ≤ 15 % / 20 %; no Grau I vale para cada variável
    de per si e para todas simultaneamente. Grau II admite extrapolar apenas UMA variável; Grau III não admite.
    Apoio à leitura "2×": a ABNT NBR 14653-3:2019 (mesma comissão CE-002:134.002), Tabela 2, item 4, e Anexo B.1.4.3,
    escreve explicitamente "não superiores ao dobro do limite amostral superior". Continua sendo interpretação para a
    Parte 2:2011, por isso o aviso de revisão permanece."""
    fora = [v for v in vars_info if not (v["minimo"] <= v["valor"] <= v["maximo"])]
    r = {"extrapoladas": [v["nome"] for v in fora], "detalhe": [], "grau": None,
         "interpretacao": "limites: 0,5×mínimo a 2×máximo; variação do valor estimado em relação ao valor no limite amostral"}
    if not fora:
        r["grau"] = "III"
        return r
    if any(v.get("dicotomica") for v in fora):
        r["motivo"] = "Anexo A.5: vedada a extrapolação de variável dicotômica."
        return r
    if any(v["valor"] > v["maximo"] for v in fora):
        r["revisao_superior"] = True
        r["motivo"] = ("Projeção condicional. O cálculo usa até 2 vezes o máximo como hipótese "
                       "interpretativa (a NBR 14653-3:2019, Tabela 2, item 4, diz 'dobro' com todas as letras). "
                       "Revisar o limite superior da Tabela 1 da Parte 2 antes de pontuar.")
    base = {v["nome"]: v["valor"] for v in vars_info}
    v0 = estimar(base)
    limites_ok, variacoes = True, []
    fronteira = dict(base)
    for v in fora:
        lim = v["maximo"] if v["valor"] > v["maximo"] else v["minimo"]
        dentro = (v["valor"] <= 2.0 * v["maximo"]) if v["valor"] > v["maximo"] else (v["valor"] >= 0.5 * v["minimo"])
        limites_ok = limites_ok and dentro
        fronteira[v["nome"]] = lim
        vl = estimar({**base, v["nome"]: lim})
        var = abs(v0 - vl) / abs(vl) if (v0 is not None and vl not in (None, 0)) else None
        variacoes.append(var)
        r["detalhe"].append({"variavel": v["nome"], "valor": v["valor"], "limite_amostral": lim, "dentro_de_0_5_a_2x": dentro, "variacao_vs_limite": var})
    vs = estimar(fronteira)
    simult = abs(v0 - vs) / abs(vs) if (v0 is not None and vs not in (None, 0)) else None
    r["variacao_simultanea"] = simult
    if not limites_ok or any(x is None for x in variacoes) or simult is None:
        return r
    if len(fora) == 1 and variacoes[0] <= 0.15:
        r["grau"] = "II"
    elif all(x <= 0.20 for x in variacoes) and simult <= 0.20:
        r["grau"] = "I"
    return r


def resumo_fundamentacao(g2: str | None, g4: str | None, g5: str | None, g6: str | None) -> dict:
    """Teto de enquadramento imposto pelos itens quantitativos (Tabela 2, 'itens obrigatórios': 2, 4, 5 e 6 no Grau III
    para o Grau III; 2, 4, 5 e 6 no mínimo no Grau II para o Grau II; todos no mínimo no Grau I para o Grau I).
    O enquadramento final também depende dos itens 1 e 3 e da pontuação mínima (16/10/6) — do avaliador."""
    itens = {2: g2, 4: g4, 5: g5, 6: g6}
    menor = min(_ORDEM[g] for g in itens.values() if g != "n/d")   # "n/d": item 4 depende do imóvel avaliando
    teto = {3: "III", 2: "II", 1: "I", 0: None}[menor]
    return {"itens": {str(k): v for k, v in itens.items()}, "teto_pelos_itens_quantitativos": teto,
            "descricao": ITEM,
            "aviso": ("Enquadramento parcial: itens 1 e 3 (caracterização do imóvel e identificação dos dados com fotos/características "
                      "observadas no local), as exigências do 9.2.1.1 e a pontuação mínima da Tabela 2 (16/10/6 pontos) são "
                      "do avaliador. Não é declaração de conformidade com a ABNT NBR 14653-2:2011.")}
