"""Critérios QUANTITATIVOS da ABNT NBR 14653-3:2019 (imóveis rurais), conferidos contra o texto da edição fornecida.

Fonte: Tabelas 1 a 10, 9.2.3 (exemplo resolvido), 9.5.2 d) e Anexo A.2 a). Como na Parte 2, o app só enquadra os
itens que se calculam; caracterização, apresentação dos dados com foto, vistoria e demais exigências são do avaliador.
Diferenças em relação à Parte 2:2011 (urbana) que este módulo respeita: quantidade mínima 4/3/2·(k+1); extrapolação
com 20 % (II) e 30 % (I) e limite "dobro do limite amostral superior"; pontos mínimos 15/9/6 (regressão) e 13/8/5
(fatores); intervalo do conjunto de fatores 0,80–1,25 / 0,70–1,40 / 0,50–2,00; evolutivo com 2 itens (6/4/2 pontos).
Inconsistência do próprio texto, registrada e NÃO resolvida aqui: a Tabela 2 admite Grau I com 2(k+1) dados, mas o
Anexo A.2 a) pede n ≥ 3(k+1) para evitar micronumerosidade. O app mostra os dois resultados lado a lado.
"""
from __future__ import annotations

_ORD = {"III": 3, "II": 2, "I": 1}
_GRAU = {3: "III", 2: "II", 1: "I"}


def _por_limite(valor, limites):
    for g, lim in limites:
        if valor <= lim:
            return g
    return None


def grau_item2_regressao(n: int, k: int) -> str | None:
    """Tabela 2, item 2: 4(k+1), 3(k+1), 2(k+1)."""
    for g, m in (("III", 4), ("II", 3), ("I", 2)):
        if n >= m * (k + 1):
            return g
    return None


def micronumerosidade(n: int, k: int, contagens: dict[str, int] | None = None) -> list[str]:
    """Anexo A.2 a): n ≥ 3(k+1); ni ≥ 3 para dicotômicas e nos extremos de códigos alocados/ajustados."""
    avisos = []
    if n < 3 * (k + 1):
        avisos.append(f"Anexo A.2 a): n = {n} < 3(k+1) = {3 * (k + 1)}. Atenção: a Tabela 2 admite Grau I com 2(k+1); "
                      "o texto da norma é divergente nesse ponto e a decisão é do avaliador.")
    for nome, c in (contagens or {}).items():
        if c < 3:
            avisos.append(f"{nome}: {c} dado(s) com essa característica; o Anexo A.2 a) pede ni ≥ 3.")
    return avisos


def grau_item5(p_regressores: list[float]) -> str | None:
    if not p_regressores or any(not 0 <= p <= 1 for p in p_regressores):
        return None
    return _por_limite(max(p_regressores), (("III", 0.10), ("II", 0.20), ("I", 0.30)))


def grau_item6(p_f: float | None) -> str | None:
    if p_f is None or not 0 <= p_f <= 1:
        return None
    return _por_limite(p_f, (("III", 0.01), ("II", 0.02), ("I", 0.05)))


def grau_item4_extrapolacao(fora: list[dict]) -> str | None:
    """Tabela 2, item 4. fora: [{valor, minimo, maximo, variacao}] só das variáveis extrapoladas, em medidas originais;
    variacao = |V(avaliando) − V(limite)| / V(limite) (de per si). Para o Grau I informe também 'simultanea' em cada
    item (mesmo valor). Limites: entre metade do mínimo e o dobro do máximo; II só uma variável e ≤ 20 %; I ≤ 30 %."""
    if not fora:
        return "III"
    dentro = all(f["minimo"] * 0.5 <= f["valor"] <= f["maximo"] * 2 for f in fora)
    if not dentro or any(f.get("variacao") is None for f in fora):
        return None
    if len(fora) == 1 and fora[0]["variacao"] <= 0.20:
        return "II"
    simult = fora[0].get("simultanea")
    if all(f["variacao"] <= 0.30 for f in fora) and simult is not None and simult <= 0.30:
        return "I"
    return None


def grau_precisao(amplitude_ic80: float | None) -> str | None:
    """Tabela 6: ≤30 % III, ≤40 % II, ≤50 % I; acima de 50 % não há classificação."""
    if amplitude_ic80 is None or amplitude_ic80 < 0:
        return None
    return _por_limite(amplitude_ic80, (("III", 0.30), ("II", 0.40), ("I", 0.50)))


def grau_item2_fatores(n: int) -> str | None:
    """Tabela 4, item 2: 12, 5, 3."""
    return "III" if n >= 12 else "II" if n >= 5 else "I" if n >= 3 else None


def grau_item5_fatores(produtos: list[float], n: int) -> str | None:
    """Tabela 4, item 5: 0,80–1,25 (III), 0,70–1,40 (II), 0,50–2,00 (I); nota a: menos de 5 dados → só 0,80–1,25."""
    if not produtos:
        return None
    lo, hi = min(produtos), max(produtos)
    if 0.80 <= lo and hi <= 1.25:
        return "III"
    if n < 5:
        return None
    if 0.70 <= lo and hi <= 1.40:
        return "II"
    if 0.50 <= lo and hi <= 2.00:
        return "I"
    return None


def enquadrar(graus: dict[int, str | None], pontos_minimos: tuple[int, int, int],
              obrigatorios: dict[str, tuple[tuple[int, ...], str]]) -> dict:
    """Soma de pontos (I=1, II=2, III=3) e itens obrigatórios. obrigatorios[g] = (itens, grau mínimo deles);
    os demais itens precisam do grau mínimo 'resto' definido abaixo para cada g."""
    pts = sum(_ORD.get(g, 0) for g in graus.values())
    resto = {"III": "II", "II": "I", "I": "I"}
    final = None
    for g, minimo in zip(("III", "II", "I"), pontos_minimos):
        itens, grau_ob = obrigatorios[g]
        ok_ob = all(_ORD.get(graus.get(i), 0) >= _ORD[grau_ob] for i in itens)
        ok_resto = all(_ORD.get(v, 0) >= _ORD[resto[g]] for i, v in graus.items() if i not in itens)
        if pts >= minimo and ok_ob and ok_resto:
            final = g
            break
    return {"pontos": pts, "grau": final}


def enquadrar_regressao(graus: dict[int, str | None]) -> dict:
    """Tabela 3: 15/9/6; III: 2, 5 e 6 em III e demais ≥ II; II: 2, 5 e 6 ≥ II e demais ≥ I; I: todos ≥ I."""
    return enquadrar(graus, (15, 9, 6), {"III": ((2, 5, 6), "III"), "II": ((2, 5, 6), "II"), "I": ((), "I")})


def enquadrar_fatores(graus: dict[int, str | None]) -> dict:
    """Tabela 5: 13/8/5; III: 2, 4 e 5 em III e demais ≥ II; II: 2, 4 e 5 em II e demais ≥ I; I: todos ≥ I."""
    return enquadrar(graus, (13, 8, 5), {"III": ((2, 4, 5), "III"), "II": ((2, 4, 5), "II"), "I": ((), "I")})


def grau_benfeitorias(partes: list[dict]) -> dict:
    """9.2.3: soma dos pontos de cada item ponderada pela participação no valor global das benfeitorias, arredondada.
    partes: [{valor, grau}] (benfeitorias reprodutivas e não reprodutivas)."""
    total = sum(p["valor"] for p in partes)
    if total <= 0 or any(p.get("grau") not in _ORD for p in partes):
        return {"indice": None, "grau": None}
    indice = sum(_ORD[p["grau"]] * p["valor"] / total for p in partes)
    arred = int(indice + 0.5)   # arredondamento comercial para inteiro, como no exemplo da norma (2,20 → 2)
    return {"indice": indice, "grau": _GRAU.get(arred)}


def enquadrar_evolutivo(grau_terra_nua: str | None, grau_benfeitorias: str | None,
                        fracao_terra_nua: float | None = None) -> dict:
    """Tabelas 9 e 10 (6/4/2 pontos; III e II exigem os itens 1 e 2 no grau correspondente). 9.5.2 d): se a terra
    nua ou as benfeitorias representarem menos de 15 % do valor total, aquele item pode receber 2 pontos."""
    g = {1: grau_terra_nua, 2: grau_benfeitorias}
    nota = None
    if fracao_terra_nua is not None:
        if fracao_terra_nua < 0.15 and _ORD.get(g[1], 0) < 2:
            g[1], nota = "II", "9.5.2 d): terra nua < 15 % do total; item 1 com 2 pontos."
        elif 1 - fracao_terra_nua < 0.15 and _ORD.get(g[2], 0) < 2:
            g[2], nota = "II", "9.5.2 d): benfeitorias < 15 % do total; item 2 com 2 pontos."
    r = enquadrar(g, (6, 4, 2), {"III": ((1, 2), "III"), "II": ((1, 2), "II"), "I": ((), "I")})
    r["nota"] = nota
    r["precisao"] = "Não se especifica grau de precisão no método evolutivo (9.5.3)."
    return r


def vti(vtn: float, vbr: float, vbnr: float, aa: float = 0.0, pa: float = 0.0) -> float:
    """8.4.1: VTI = VTN + VBR + VBNR + AA − PA."""
    return vtn + vbr + vbnr + aa - pa


def vtn(vti_: float, vbr: float, vbnr: float, aa: float = 0.0, pa: float = 0.0) -> float:
    """8.4.2: VTN = VTI − VBR − VBNR − AA + PA."""
    return vti_ - vbr - vbnr - aa + pa


def campo_de_arbitrio(estimativa: float) -> tuple[float, float]:
    """8.1.6: ±15 % em torno da estimativa de tendência central."""
    return estimativa * 0.85, estimativa * 1.15
