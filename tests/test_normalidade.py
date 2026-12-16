import pytest

from app import estatistica as es

np = pytest.importorskip("numpy")
stats = pytest.importorskip("scipy.stats")
diag = pytest.importorskip("statsmodels.stats.diagnostic")


@pytest.mark.parametrize("n", [3, 4, 5, 6, 8, 11, 12, 30, 200, 2000])
@pytest.mark.parametrize("forma", ["normal", "exponential"])
def test_contra_bibliotecas(n, forma):
    r = np.random.default_rng(n)
    x = getattr(r, forma)(size=n)
    w, p = stats.shapiro(x)
    meu = es.shapiro_wilk(x.tolist())
    assert meu["estatistica"] == pytest.approx(w, abs=1e-5)
    assert meu["p_valor"] == pytest.approx(p, abs=2e-4)
    if n < 8:
        assert es.anderson_darling(x.tolist()) is None
        return
    a2, pa = diag.normal_ad(x)
    meu = es.anderson_darling(x.tolist())
    assert meu["estatistica"] == pytest.approx(a2, rel=1e-8)
    assert meu["p_valor"] == pytest.approx(pa, abs=1e-8)


def test_sem_variacao_nao_calcula():
    assert es.shapiro_wilk([1.0] * 10) is None
    assert es.anderson_darling([1.0] * 10) is None
