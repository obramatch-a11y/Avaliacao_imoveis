"""Auditoria científica: motor OLS do app x statsmodels/scipy (referências independentes).
Bases SINTÉTICAS (sementes fixas). Rodar com: pytest tests/auditoria  (exige numpy, scipy, statsmodels — só ambiente de teste)."""
import math
import numpy as np
import pytest

sm = pytest.importorskip("statsmodels.api")
st = pytest.importorskip("scipy.stats")
from statsmodels.stats.stattools import durbin_watson, jarque_bera
from statsmodels.stats.diagnostic import het_breuschpagan
from statsmodels.stats.outliers_influence import variance_inflation_factor
from app import estatistica as E

ATOL, RTOL = 1e-8, 1e-6


def base(seed, n, k, escala=1.0, hetero=False):
    r = np.random.default_rng(seed)
    X = r.normal(size=(n, k)) * np.array([10 ** (i % 3) for i in range(k)]) * escala + 50
    ruido = r.normal(size=n) * (1 + (np.abs(X[:, 0] - 50) / 20 if hetero else 0)) * 5
    y = 1000 + X @ np.arange(1, k + 1) * 3 + ruido
    return y, {f"x{i}": X[:, i].tolist() for i in range(k)}, X


def close(a, b, rtol=RTOL, atol=ATOL):
    return np.allclose(np.asarray(a, float), np.asarray(b, float), rtol=rtol, atol=atol * max(1.0, float(np.max(np.abs(b)))))


CASOS = [(1, 10, 1), (2, 30, 3), (3, 100, 5), (4, 500, 8), (5, 1000, 10), (6, 5000, 6), (7, 10000, 4), (8, 40, 4)]


@pytest.mark.parametrize("seed,n,k", CASOS)
def test_ols_completo(seed, n, k):
    y, cols, X = base(seed, n, k)
    m = E.regressao(y.tolist(), cols, 0.80)
    Xc = sm.add_constant(X)
    f = sm.OLS(y, Xc).fit()
    assert close(m["coeficientes"], f.params)
    assert close(m["erros_padrao"], f.bse)
    assert close(m["t"], f.tvalues)
    assert close(m["p_valores"], f.pvalues, rtol=1e-5, atol=1e-10)
    assert close(m["r2"], f.rsquared) and close(m["r2_ajustado"], f.rsquared_adj)
    assert close(m["F"], f.fvalue) and close(m["F_p_valor"], f.f_pvalue, rtol=1e-5, atol=1e-10)
    assert close(m["erro_padrao_regressao"], math.sqrt(f.scale))
    assert close(m["sq_residuos"], f.ssr) and close(m["sq_total"], f.centered_tss) and close(m["sq_regressao"], f.ess)
    assert close(m["intervalos_confianca"], f.conf_int(alpha=0.20))
    infl = f.get_influence()
    assert close(m["alavancagem"], infl.hat_matrix_diag)
    assert close(m["distancia_cook"], infl.cooks_distance[0])
    assert close(m["residuos_padronizados"], infl.resid_studentized_internal)
    assert close(m["durbin_watson"], durbin_watson(f.resid[np.argsort(f.fittedvalues, kind="stable")]))  # NBR 14653-2, A.2.1.4: ordenado pelos ajustados
    jb = jarque_bera(f.resid)
    assert close(m["normalidade"]["jarque_bera"], jb[0]) and close(m["normalidade"]["p_valor"], jb[1], rtol=1e-5, atol=1e-10)
    lm, lmp, _, _ = het_breuschpagan(f.resid, Xc)
    assert close(m["heterocedasticidade_bp"]["estatistica"], lm) and close(m["heterocedasticidade_bp"]["p_valor"], lmp, rtol=1e-5, atol=1e-10)
    if k >= 2 and n <= 1000:
        for i in range(k):
            assert close(m["vif"][f"x{i}"], variance_inflation_factor(Xc, i + 1), rtol=1e-5)


@pytest.mark.parametrize("seed,n,k", [(11, 30, 2), (12, 200, 4)])
def test_predicao_ic_ip(seed, n, k):
    y, cols, X = base(seed, n, k)
    m = E.regressao(y.tolist(), cols, 0.80)
    x0 = {f"x{i}": 55.0 + i for i in range(k)}
    p = E.predizer(m, x0, 0.80)
    f = sm.OLS(y, sm.add_constant(X)).fit()
    pr = f.get_prediction(np.array([[1.0] + [x0[f"x{i}"] for i in range(k)]])).summary_frame(alpha=0.20)
    assert close(p["estimativa"], pr["mean"].iloc[0])
    assert close(p["ic"], [pr["mean_ci_lower"].iloc[0], pr["mean_ci_upper"].iloc[0]])
    assert close(p["ip"], [pr["obs_ci_lower"].iloc[0], pr["obs_ci_upper"].iloc[0]])


@pytest.mark.parametrize("df", [1, 2, 5, 10, 28, 100, 5000])
@pytest.mark.parametrize("p", [0.60, 0.80, 0.90, 0.975, 0.995])
def test_t_ppf(df, p):
    assert close(E.t_ppf(p, df), st.t.ppf(p, df), rtol=1e-6)


@pytest.mark.parametrize("seed", [1, 2, 3])
def test_descritiva_e_percentis(seed):
    v = np.random.default_rng(seed).lognormal(12, .5, 57)
    d = E.descritiva(v.tolist())
    assert close(d["media"], v.mean()) and close(d["variancia"], v.var(ddof=1)) and close(d["desvio_padrao"], v.std(ddof=1))
    for q in (5, 10, 25, 50, 75, 90, 95):
        assert close(d["percentis"][str(q)], np.percentile(v, q))
    assert close(d["coef_variacao"], v.std(ddof=1) / v.mean())


def test_mal_condicionado_preco_em_reais_area_em_m2_e_ano():
    """Escalas muito diferentes (R$ ~1e6, m², ano ~2000): inversão direta de X'X pode perder precisão."""
    r = np.random.default_rng(9); n = 60
    area = r.uniform(40, 300, n); ano = r.uniform(1980, 2024, n); y = 5e5 + 8e3 * area + 100 * ano + r.normal(0, 3e4, n)
    m = E.regressao(y.tolist(), {"area": area.tolist(), "ano": ano.tolist()}, 0.8)
    f = sm.OLS(y, sm.add_constant(np.c_[area, ano])).fit()
    assert close(m["coeficientes"], f.params, rtol=1e-5)
    assert close(m["erros_padrao"], f.bse, rtol=1e-5)


def test_colinearidade_perfeita_e_constante():
    a = list(map(float, range(20))); y = [2 * v + 1 for v in a]
    with pytest.raises(E.ModeloSingular):
        E.regressao(y, {"a": a, "b": [2 * v for v in a]})
    with pytest.raises(E.ModeloSingular):
        E.regressao(y, {"a": a, "c": [5.0] * 20})


@pytest.mark.parametrize("eps,rtol", [(1e-3, 1e-8), (1e-6, 1e-5)])
def test_quase_colinear_estavel_como_statsmodels(eps, rtol):
    """Regressão do defeito P0 corrigido: via equações normais o erro chegava a 82% sem aviso."""
    r = np.random.default_rng(3); n = 80
    a = r.normal(size=n) * 10 + 100; b = a + r.normal(size=n) * eps; y = 3 * a + r.normal(size=n)
    m = E.regressao(y.tolist(), {"a": a.tolist(), "b": b.tolist()})
    f = sm.OLS(y, sm.add_constant(np.c_[a, b])).fit()
    assert close(m["coeficientes"], f.params, rtol=rtol) and close(m["erros_padrao"], f.bse, rtol=rtol)
    assert m["numero_condicao"] > 1e4


def test_colinearidade_numerica_extrema_recusada_nao_silenciosa():
    r = np.random.default_rng(3); n = 80
    a = r.normal(size=n) * 10 + 100; b = a + r.normal(size=n) * 1e-12; y = 3 * a + r.normal(size=n)
    with pytest.raises(E.ModeloSingular):
        E.regressao(y.tolist(), {"a": a.tolist(), "b": b.tolist()})


def test_vif_nao_explode_com_muitas_variaveis():
    """Regressão do defeito de desempenho: VIF recursivo era fatorial em k."""
    import time
    y, cols, _ = base(5, 1000, 12)
    t = time.time(); E.regressao(y.tolist(), cols); assert time.time() - t < 5
