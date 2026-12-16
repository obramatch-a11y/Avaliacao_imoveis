"""Box-Cox e I de Moran conferidos com bibliotecas de referência (scipy, esda/libpysal) quando instaladas."""
import math
import random

import pytest

from app.estatistica import box_cox, moran


def _dados(semente=3, n=60):
    r = random.Random(semente)
    area = [r.uniform(40, 200) for _ in range(n)]
    vagas = [r.choice([0, 1, 2]) for _ in range(n)]
    # y log-normal em função de área e vagas: λ verdadeiro perto de 0
    y = [math.exp(10 + 0.009 * a + 0.12 * v + r.gauss(0, 0.15)) for a, v in zip(area, vagas)]
    return y, {"area": area, "vagas": vagas}


def test_boxcox_sem_regressoras_igual_scipy():
    scipy = pytest.importorskip("scipy.stats")
    r = random.Random(1)
    y = [r.lognormvariate(3, 0.5) ** 0.7 for _ in range(80)]
    ref = scipy.boxcox_normmax(y, method="mle")
    assert abs(box_cox(y)["lambda"] - ref) < 2e-3


def test_boxcox_com_regressoras_igual_mle_numerico():
    np = pytest.importorskip("numpy")
    y, cols = _dados()
    X = np.column_stack([np.ones(len(y))] + [np.array(v, float) for v in cols.values()])
    ly = np.log(y)

    def llf(l):
        z = ly if abs(l) < 1e-12 else (np.array(y) ** l - 1) / l
        res = z - X @ np.linalg.lstsq(X, z, rcond=None)[0]
        return -len(y) / 2 * np.log(res @ res / len(y)) + (l - 1) * ly.sum()
    grade = np.linspace(-2, 2, 4001)
    ref = grade[np.argmax([llf(l) for l in grade])]
    b = box_cox(y, cols)
    assert abs(b["lambda"] - ref) < 2e-3
    assert b["sugerida"]["transformacao"] == "ln" and b["ic95"][0] < 0 < b["ic95"][1]
    assert b["llf_referencias"]["nenhuma"] < -1.92                     # escala original fica fora do IC


def test_boxcox_recusa_valor_nao_positivo():
    with pytest.raises(ValueError):
        box_cox([1, 2, 3, 0, 5, 6])


def _pontos(n=50, semente=2):
    r = random.Random(semente)
    return [(-8.05 + r.uniform(-0.05, 0.05), -34.9 + r.uniform(-0.05, 0.05)) for _ in range(n)]


def test_moran_igual_esda_knn():
    pytest.importorskip("esda")
    import numpy as np
    from esda.moran import Moran
    from libpysal.weights import KNN
    pts = _pontos()
    r = random.Random(5)
    v = [p[0] * 50 + p[1] * 30 + r.gauss(0, 0.3) for p in pts]          # tendência espacial forte
    xy = np.array([[p[1] * 111.32 * math.cos(math.radians(-8.05)), p[0] * 110.57] for p in pts])
    w = KNN.from_array(xy, k=5); w.transform = "r"
    ref = Moran(np.array(v), w, permutations=0)
    # mesma vizinhança nas duas implementações (fórmula e momentos conferidos)
    m = moran(v, None, permutacoes=199, vizinhos=[w.neighbors[i] for i in range(len(pts))])
    # e a vizinhança geodésica própria é praticamente a mesma nesta área pequena
    assert abs(moran(v, pts, k=5, permutacoes=0)["I"] - ref.I) < 0.01
    assert abs(m["I"] - ref.I) < 1e-4
    assert abs(m["z"] - ref.z_rand) < 1e-3
    assert m["p_permutacao"] < 0.05 and "positiva" in m["leitura"]


def test_moran_sem_estrutura_e_validacoes():
    pts = _pontos(40, 9)
    r = random.Random(11)
    m = moran([r.gauss(0, 1) for _ in pts], pts, k=4, permutacoes=499, semente=3)
    assert m["p_permutacao"] > 0.05 and m["E_I"] == round(-1 / 39, 6)
    with pytest.raises(ValueError):
        moran([1] * 10, _pontos(10))
    with pytest.raises(ValueError):
        moran([1, 2, 3], _pontos(3))
