"""Diagnósticos adicionais para apoio à decisão (técnicas clássicas de engenharia de avaliações).

- Box–Cox: sugere a transformação da variável dependente pela verossimilhança perfilada (Box e Cox, 1964).
- Chauvenet: sinaliza valores atípicos da variável dependente (critério clássico para saneamento da amostra).
- Cp de Mallows: compara subconjuntos de variáveis (usado em simulacoes.py).
Tudo é sinalização/simulação; nada é removido ou aplicado sem decisão do avaliador.
"""
from __future__ import annotations

import math
from typing import Sequence

from app import estatistica as E

LAMBDAS_PADRAO = {-1.0: "inversa", -0.5: "inversa da raiz", 0.0: "ln", 0.5: "raiz", 1.0: "nenhuma", 2.0: "quadrado"}


def chauvenet(valores: Sequence[float], ids: Sequence) -> list:
    """Ids cujo desvio padronizado em relação à média torna improvável a observação: n·P(|Z|>z) < 0,5. Aplicação única (sem iterar)."""
    n = len(valores)
    if n < 5:
        return []
    m = sum(valores) / n
    s = math.sqrt(sum((v - m) ** 2 for v in valores) / (n - 1))
    if s == 0:
        return []
    return [i for i, v in zip(ids, valores) if n * math.erfc(abs(v - m) / s / math.sqrt(2)) < 0.5]


def boxcox(y: Sequence[float], colunas: dict[str, Sequence[float]]) -> dict | None:
    """Perfil da log-verossimilhança em λ ∈ [-2, 2] (passo 0,1). Requer y > 0. Devolve λ̂, intervalo aproximado de 95% e a transformação padrão sugerida."""
    if not y or min(y) <= 0 or len(y) < 10:
        return None
    n = len(y)
    soma_ln = sum(math.log(v) for v in y)
    perfil: list[tuple[float, float]] = []
    for i in range(-20, 21):
        lam = round(i * 0.1, 1)
        z = [math.log(v) if lam == 0 else (v ** lam - 1) / lam for v in y]
        try:
            sqr = E.regressao(z, colunas, 0.8, _vif=False)["sq_residuos"]
        except (ValueError, E.ModeloSingular):
            return None
        if sqr <= 0:
            return None
        perfil.append((lam, -n / 2 * math.log(sqr / n) + (lam - 1) * soma_ln))
    lhat, lmax = max(perfil, key=lambda t: t[1])
    dentro = [lam for lam, ll in perfil if 2 * (lmax - ll) <= 3.841]
    padrao = {l for l in LAMBDAS_PADRAO}
    candidatos = [l for l in dentro if l in padrao]
    # preferência: identidade se estiver no intervalo; senão ln; senão o padrão mais próximo de λ̂
    sug = 1.0 if 1.0 in candidatos else 0.0 if 0.0 in candidatos else (min(candidatos, key=lambda l: abs(l - lhat)) if candidatos else None)
    return {"lambda": lhat, "intervalo95": [min(dentro), max(dentro)] if dentro else None, "sugerida_lambda": sug,
            "sugerida": LAMBDAS_PADRAO.get(sug) if sug is not None else None}
