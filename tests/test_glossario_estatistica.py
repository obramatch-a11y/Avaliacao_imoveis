"""Os números do dicionário (static/glossario-estatistica.js) conferem com SciPy/Statsmodels."""
import math
from pathlib import Path
import numpy as np, pytest

TXT = Path("static/glossario-estatistica.js").read_text(encoding="utf-8")
U = np.array([5200, 5600, 5800, 6000, 6300, 6900.])
A = np.array([50, 60, 65, 70, 80, 95.]); P = np.array([300, 345, 370, 390, 445, 520.])


def br(x, d=2):
    s = f"{x:,.{d}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


def tem(x, d=2):
    assert br(x, d) in TXT, br(x, d)


def test_media_desvio_erro_padrao_e_intervalo():
    st = pytest.importorskip("scipy.stats")
    m, s = U.mean(), U.std(ddof=1); ep = s / math.sqrt(6)
    tem(m); tem(s); tem(ep); tem(((U - m) ** 2).sum()); tem(s ** 2); tem(s / math.sqrt(24))
    for c, d in ((0.8, 3), (0.95, 3)):
        t = st.t.ppf(1 - (1 - c) / 2, 5); tem(t, d); tem(t * ep); tem(m - t * ep); tem(m + t * ep)
    for g in (4, 10, 30): tem(st.t.ppf(0.9, g), 3)
    tem(st.norm.ppf(0.9), 3)
    t = (m - 5500) / ep; tem(t); tem(2 * st.t.sf(t, 5), 3); tem(st.t.sf(t, 5), 3)
    tem((2 * st.t.ppf(0.9, 5) * ep) / m * 100, 1)


def test_regressao():
    sm = pytest.importorskip("statsmodels.api")
    r = sm.OLS(P, sm.add_constant(A)).fit()
    tem(r.params[1]); tem(r.params[0], 1); tem(r.bse[1], 4); tem(r.tvalues[1], 1); tem(r.rsquared, 4); tem(r.rsquared_adj, 4)
    tem(r.fvalue, 1); tem(r.ssr, 0); tem(r.centered_tss, 0); tem(math.sqrt(r.mse_resid), 4)
    lo, hi = r.conf_int(0.2)[1]; tem(lo); tem(hi)
    for e in r.resid: assert br(abs(e), 1) in TXT
    st = pytest.importorskip("scipy.stats"); tem(2 * st.t.sf(4.92 / 3.5, 4), 3)
