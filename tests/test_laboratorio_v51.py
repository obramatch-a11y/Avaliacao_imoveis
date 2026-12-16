"""Validação cruzada e bootstrap conferidos contra NumPy (cálculo independente, mesmas dobras)."""
import math, random
import numpy as np
import pytest
from app.estatistica import validacao_cruzada, bootstrap_coeficientes


def dados(n=40, seed=3):
    r = random.Random(seed)
    x1 = [r.uniform(50, 300) for _ in range(n)]; x2 = [r.randint(0, 4) for _ in range(n)]
    y = [10 + 0.05 * a + 2.0 * b + r.gauss(0, 1.5) for a, b in zip(x1, x2)]
    return y, {"x1": x1, "x2": x2}


def lstsq_pred(y, cols, treino, teste):
    X = np.column_stack([np.ones(len(y))] + [np.array(c, float) for c in cols.values()])
    beta = np.linalg.lstsq(X[treino], np.array(y)[treino], rcond=None)[0]
    return X[teste] @ beta


def test_cv_reproduz_numpy_com_as_mesmas_dobras():
    y, c = dados()
    r = validacao_cruzada(y, c, k=5, repeticoes=2, semente=7)
    por_rep = {}
    for d in r["dobras"]:
        por_rep.setdefault(d["repeticao"], []).append(d["teste"])
    erros = []
    for rep, partes in por_rep.items():
        assert sorted(i for p in partes for i in p) == list(range(40))      # toda observação testada exatamente uma vez por repetição
        for teste in partes:
            treino = [i for i in range(40) if i not in set(teste)]
            erros += list(np.array(y)[teste] - lstsq_pred(y, c, treino, teste))
    assert r["n_predicoes"] == 80 and r["dobras_descartadas"] == []
    assert r["rmse"] == pytest.approx(math.sqrt(np.mean(np.square(erros))), rel=1e-9)
    assert r["mae"] == pytest.approx(np.mean(np.abs(erros)), rel=1e-9)


def test_cv_deterministica_e_semente_muda_dobras():
    y, c = dados()
    a, b, d = validacao_cruzada(y, c, semente=1), validacao_cruzada(y, c, semente=1), validacao_cruzada(y, c, semente=2)
    assert a["rmse"] == b["rmse"] and a["dobras"] == b["dobras"] and a["dobras"] != d["dobras"]


def test_cv_loo_com_k_igual_n_bate_com_press():
    y, c = dados(n=25)
    from app.estatistica import regressao
    m = regressao(y, c)
    r = validacao_cruzada(y, c, k=25)
    h = m["alavancagem"]; res = m["residuos"]
    assert r["rmse"] == pytest.approx(math.sqrt(sum((e / (1 - hh)) ** 2 for e, hh in zip(res, h)) / 25), rel=1e-8)


def test_cv_dobra_singular_e_descartada_e_listada():
    y = [1, 2, 3, 4, 5, 6.0]; c = {"a": [1, 1, 1, 1, 1, 2.0]}      # só a última linha varia: dobras sem ela ficam singulares
    r = validacao_cruzada(y, c, k=3, semente=0)
    assert len(r["dobras_descartadas"]) >= 1 and r["n_predicoes"] < 6


@pytest.mark.parametrize("kw", [dict(k=1), dict(k=100), dict(k=True), dict(repeticoes=0), dict(repeticoes=51)])
def test_cv_validacao_de_parametros(kw):
    y, c = dados()
    with pytest.raises(ValueError):
        validacao_cruzada(y, c, **kw)


def test_bootstrap_intervalos_batem_numpy_percentile_e_cobrem_verdade():
    y, c = dados(n=60)
    r = bootstrap_coeficientes(y, c, b=500, nivel=0.95, semente=11)
    rng = random.Random(11); X = np.column_stack([np.ones(60), c["x1"], c["x2"]]); Y = np.array(y); bs = []
    for _ in range(500):
        ix = [rng.randrange(60) for _ in range(60)]
        bs.append(np.linalg.lstsq(X[ix], Y[ix], rcond=None)[0])
    bs = np.array(bs)
    for j, nm in enumerate(["(Intercepto)", "x1", "x2"]):
        assert r["intervalos"][nm]["inferior"] == pytest.approx(np.percentile(bs[:, j], 2.5), rel=1e-6, abs=1e-9)
        assert r["intervalos"][nm]["superior"] == pytest.approx(np.percentile(bs[:, j], 97.5), rel=1e-6, abs=1e-9)
    assert r["intervalos"]["x1"]["inferior"] < 0.05 < r["intervalos"]["x1"]["superior"]     # verdade (0,05) coberta
    assert r["intervalos"]["x2"]["inferior"] < 2.0 < r["intervalos"]["x2"]["superior"]


def test_bootstrap_instavel_recusa_e_parametros():
    with pytest.raises(ValueError):
        bootstrap_coeficientes([1, 2, 3, 4, 5.0], {"a": [1, 1, 1, 1, 2.0]}, b=200)
    with pytest.raises(ValueError):
        bootstrap_coeficientes(*(lambda d: (d[0], d[1]))(dados()), b=10)


def test_rotas_validam_entrada_e_respondem():
    from fastapi.testclient import TestClient
    from app.main import app
    cli = TestClient(app); y, c = dados()
    r = cli.post("/api/laboratorio/validacao-cruzada", json=dict(y=y, colunas=c, k=5, semente=1))
    assert r.status_code == 200 and r.json()["rmse"] > 0
    assert cli.post("/api/laboratorio/bootstrap", json=dict(y=y, colunas=c, b=200)).status_code == 200
    for rota in ("validacao-cruzada", "bootstrap"):
        assert cli.post(f"/api/laboratorio/{rota}", json=dict(y=[1, "a"], colunas={"x": [1, 2]})).status_code == 422
        assert cli.post(f"/api/laboratorio/{rota}", json=dict(y=y, colunas={})).status_code == 422
    assert cli.post("/api/laboratorio/validacao-cruzada", json=dict(y=y, colunas=c, k="5")).status_code == 422


def test_tetos_de_carga_protegem_o_servidor():
    y = [float(i % 7) + i * 0.01 for i in range(6000)]; c = {"x": [float(i) for i in range(6000)]}
    with pytest.raises(ValueError, match="Carga excessiva"):
        validacao_cruzada(y, c, k=5, repeticoes=50)
    with pytest.raises(ValueError, match="Carga excessiva"):
        bootstrap_coeficientes(y[:2000], {"x": c["x"][:2000]}, b=1000)
