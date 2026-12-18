"""V8 fase 10 — validação estatística com dados sintéticos (semente fixa), contra statsmodels quando disponível.
Nenhum dado real. Não depende de valores de referência de bases não recuperadas."""
import math
import random

import pytest

from app import estatistica as E


def base(n=40, seed=8, ln=False):
    r = random.Random(seed)
    area = [r.uniform(40, 200) for _ in range(n)]
    idade = [r.uniform(0, 40) for _ in range(n)]
    vaga = [r.randint(0, 3) for _ in range(n)]
    y = [2000 + 35 * a - 18 * i + 400 * v + r.gauss(0, 300) for a, i, v in zip(area, idade, vaga)]
    if ln:
        y = [math.log(max(v, 1.0)) for v in y]
    return y, {"area": area, "idade": idade, "vaga": vaga}


def test_recupera_coeficientes_verdadeiros_sem_ruido():
    r = random.Random(1)
    x1 = [r.uniform(0, 10) for _ in range(30)]; x2 = [r.uniform(0, 5) for _ in range(30)]
    y = [3 + 2 * a - 4 * b for a, b in zip(x1, x2)]
    m = E.regressao(y, {"x1": x1, "x2": x2})
    for got, want in zip(m["coeficientes"], [3, 2, -4]):
        assert got == pytest.approx(want, abs=1e-8)
    assert m["r2"] == pytest.approx(1.0, abs=1e-10)


@pytest.mark.parametrize("ln", [False, True])
def test_bate_com_statsmodels(ln):
    np = pytest.importorskip("numpy"); sm = pytest.importorskip("statsmodels.api")
    y, cols = base(ln=ln)
    m = E.regressao(y, cols, nivel_confianca=0.80)
    X = sm.add_constant(np.column_stack([cols[k] for k in cols])); ref = sm.OLS(np.array(y), X).fit()
    for a, b in zip(m["coeficientes"], ref.params): assert a == pytest.approx(b, rel=1e-8)
    for a, b in zip(m["erros_padrao"], ref.bse): assert a == pytest.approx(b, rel=1e-8)
    for a, b in zip(m["p_valores"], ref.pvalues): assert a == pytest.approx(b, rel=1e-5, abs=1e-12)
    assert m["r2"] == pytest.approx(ref.rsquared, rel=1e-10)
    assert m["r2_ajustado"] == pytest.approx(ref.rsquared_adj, rel=1e-10)
    assert m["F"] == pytest.approx(ref.fvalue, rel=1e-8)
    assert m["aic"] == pytest.approx(ref.aic, rel=1e-8)
    # decisão documentada do motor: resíduos ordenados pelo valor ajustado (a ordem das linhas é arbitrária em corte transversal)
    ordem = np.argsort(ref.fittedvalues, kind="stable")
    assert m["durbin_watson"] == pytest.approx(sm.stats.stattools.durbin_watson(ref.resid[ordem]), rel=1e-8)
    ic = ref.conf_int(alpha=0.20)
    for (lo, hi), (rlo, rhi) in zip(m["intervalos_confianca"], ic): assert (lo, hi) == pytest.approx((rlo, rhi), rel=1e-7)


def test_colinearidade_perfeita_e_sinalizada_e_nao_inventa_resultado():
    r = random.Random(2)
    a = [r.uniform(0, 10) for _ in range(25)]
    y = [1 + 2 * v + r.gauss(0, 1) for v in a]
    try:
        m = E.regressao(y, {"a": a, "b": [2 * v for v in a]})
    except Exception:
        return  # recusar é aceitável
    assert m["posto"] < 3, "posto deficiente deve ser reportado"


def test_suficiencia_segue_nbr14653_2_tabela1():
    k = 3  # mínimos: I = 3(k+1), II = 4(k+1), III = 6(k+1)
    assert E.suficiencia(30, 30, k)["minimos"] == {"I": 12, "II": 16, "III": 24}
    for n, grau in [(11, None), (12, "I"), (15, "I"), (16, "II"), (23, "II"), (24, "III")]:
        assert E.suficiencia(n, n, k)["grau_quantitativo_maximo"] == grau, n
