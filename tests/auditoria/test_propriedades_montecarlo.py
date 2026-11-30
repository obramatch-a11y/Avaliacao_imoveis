"""Auditoria: Monte Carlo (cobertura de IC/IP) e propriedades metamórficas do motor OLS. Dados SINTÉTICOS, sementes fixas."""
import numpy as np
import pytest
from app import estatistica as E


def _gera(r, n=40):
    x1 = r.uniform(40, 200, n); x2 = r.integers(1, 5, n).astype(float)
    y = 20000 + 5000 * x1 + 15000 * x2 + r.normal(0, 40000, n)
    return y, {"area": x1.tolist(), "q": x2.tolist()}


def test_monte_carlo_cobertura_ic_coeficiente_e_ip_predicao():
    r = np.random.default_rng(2024); N = 600; cob_b = cob_ic = cob_ip = 0
    for _ in range(N):
        y, c = _gera(r)
        m = E.regressao(y.tolist(), c, 0.80)
        lo, hi = m["intervalos_confianca"][1]; cob_b += lo <= 5000 <= hi
        x0 = {"area": 100.0, "q": 2.0}; p = E.predizer(m, x0, 0.80)
        media = 20000 + 5000 * 100 + 15000 * 2; cob_ic += p["ic"][0] <= media <= p["ic"][1]
        novo = media + r.normal(0, 40000); cob_ip += p["ip"][0] <= novo <= p["ip"][1]
    # cobertura nominal 80%; tolerância de ±5 pp (erro-padrão do Monte Carlo ≈ 1,6 pp)
    for nome, c in (("beta", cob_b), ("IC média", cob_ic), ("IP individual", cob_ip)):
        assert abs(c / N - 0.80) < 0.05, f"{nome}: cobertura {c / N:.3f}"


def test_ic_da_media_mais_estreito_que_ip():
    y, c = _gera(np.random.default_rng(1)); m = E.regressao(y.tolist(), c)
    p = E.predizer(m, {"area": 100.0, "q": 2.0})
    assert (p["ic"][1] - p["ic"][0]) < (p["ip"][1] - p["ip"][0])


def test_invariancia_a_reordenacao_das_amostras():
    y, c = _gera(np.random.default_rng(5)); m1 = E.regressao(y.tolist(), c)
    idx = np.random.default_rng(6).permutation(len(y))
    m2 = E.regressao(y[idx].tolist(), {k: np.array(v)[idx].tolist() for k, v in c.items()})
    assert np.allclose(m1["coeficientes"], m2["coeficientes"], rtol=1e-9) and np.allclose(m1["erros_padrao"], m2["erros_padrao"], rtol=1e-9)
    assert abs(m1["r2"] - m2["r2"]) < 1e-12


def test_mudanca_de_escala_de_x_e_y():
    y, c = _gera(np.random.default_rng(7)); m1 = E.regressao(y.tolist(), c)
    m2 = E.regressao((y / 1000).tolist(), {"area": (np.array(c["area"]) * 10.7639).tolist(), "q": c["q"]})  # R$ mil e pés²
    assert np.isclose(m2["coeficientes"][1] * 10.7639, m1["coeficientes"][1] / 1000, rtol=1e-9)
    assert np.isclose(m1["r2"], m2["r2"], atol=1e-12) and np.isclose(m1["t"][1], m2["t"][1], rtol=1e-9)


def test_identidade_observado_ajustado_residuo_e_somas_de_quadrados():
    y, c = _gera(np.random.default_rng(8)); m = E.regressao(y.tolist(), c)
    assert np.allclose(np.array(m["ajustados"]) + np.array(m["residuos"]), y, rtol=0, atol=1e-6)
    assert np.isclose(m["sq_regressao"] + m["sq_residuos"], m["sq_total"], rtol=1e-12)
    assert abs(sum(m["residuos"])) < 1e-6 * len(y)          # intercepto -> resíduos somam 0
    assert np.isclose(sum(m["alavancagem"]), m["k"] + 1, rtol=1e-9)   # traço do chapéu = p


def test_dummies_codificacoes_equivalentes_mesmo_ajuste():
    """Trocar a categoria de referência não muda ajustados nem R² (equivalência entre codificações válidas)."""
    r = np.random.default_rng(9); n = 90; b = r.integers(0, 3, n); a = r.uniform(40, 200, n)
    y = 1e5 + 4000 * a + np.array([0, 2e4, -1e4])[b] + r.normal(0, 1e4, n)
    f = lambda ref: E.regressao(y.tolist(), {"a": a.tolist(), **{f"b{j}": (b == j).astype(float).tolist() for j in range(3) if j != ref}})
    m0, m1 = f(0), f(1)
    assert np.allclose(m0["ajustados"], m1["ajustados"], rtol=1e-9) and np.isclose(m0["r2"], m1["r2"], atol=1e-12)


def test_armadilha_dummy_todas_categorias_e_recusada():
    r = np.random.default_rng(10); n = 30; b = r.integers(0, 3, n); y = r.normal(size=n)
    cols = {f"b{j}": (b == j).astype(float).tolist() for j in range(3)}
    with pytest.raises(E.ModeloSingular):
        E.regressao(y.tolist(), cols)


def test_reprodutibilidade_bit_a_bit():
    y, c = _gera(np.random.default_rng(11))
    assert E.regressao(y.tolist(), c)["coeficientes"] == E.regressao(y.tolist(), c)["coeficientes"]


def test_dados_insuficientes_falham_claramente():
    with pytest.raises(ValueError, match="insuficientes"):
        E.regressao([1.0, 2.0, 3.0], {"a": [1.0, 2.0, 4.0], "b": [3.0, 1.0, 2.0]})
