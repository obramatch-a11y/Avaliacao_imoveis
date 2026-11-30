"""Critérios quantitativos da NBR 14653-2:2011 — casos calculados à mão a partir das Tabelas 1, 2 e 5 e do Anexo A.2."""
import pytest
from app import nbr14653 as N
from app import modelagem as M


@pytest.mark.parametrize("n,g", [(8, None), (9, "I"), (11, "I"), (12, "II"), (17, "II"), (18, "III")])
def test_item2_k2(n, g):
    assert N.grau_item2(n, 2) == g


@pytest.mark.parametrize("p,g", [(0.10, "III"), (0.1001, "II"), (0.20, "II"), (0.2001, "I"), (0.30, "I"), (0.31, None)])
def test_item5(p, g):
    assert N.grau_item5([0.001, p]) == g


@pytest.mark.parametrize("p,g", [(0.01, "III"), (0.015, "II"), (0.02, "II"), (0.05, "I"), (0.06, None), (None, None)])
def test_item6(p, g):
    assert N.grau_item6(p) == g


@pytest.mark.parametrize("a,g", [(0.30, "III"), (0.31, "II"), (0.40, "II"), (0.50, "I"), (0.51, None), (None, None)])
def test_precisao_tabela5(a, g):
    assert N.grau_precisao(a) == g


def test_micronumerosidade_a2():
    assert N.micronumerosidade(30, {"x": 2, "y": 3}) == [N.micronumerosidade(30, {"x": 2})[0]]
    assert len(N.micronumerosidade(60, {"x": 5, "y": 6})) == 1          # ni >= 10 % de 60 = 6
    assert len(N.micronumerosidade(200, {"x": 9, "y": 10})) == 1        # ni >= 10


def _it4(valor):
    info = [{"nome": "area", "minimo": 50.0, "maximo": 100.0, "valor": valor, "dicotomica": False}]
    return N.item4_extrapolacao(info, lambda d: 1000.0 * d["area"])


@pytest.mark.parametrize("valor,g", [(60.0, "III"), (110.0, "II"), (120.0, "I"), (121.0, None), (210.0, None), (24.0, None)])
def test_item4_extrapolacao(valor, g):
    assert _it4(valor)["grau"] == g


def test_item4_dicotomica_vedada():
    r = N.item4_extrapolacao([{"nome": "piscina", "minimo": 0.0, "maximo": 0.0, "valor": 1.0, "dicotomica": True}], lambda d: 1.0)
    assert r["grau"] is None and "A.5" in r["motivo"]


def test_teto_tabela2():
    assert N.resumo_fundamentacao("III", "III", "II", "III")["teto_pelos_itens_quantitativos"] == "II"
    assert N.resumo_fundamentacao("III", "III", "III", "III")["teto_pelos_itens_quantitativos"] == "III"
    assert N.resumo_fundamentacao("I", "III", "III", "III")["teto_pelos_itens_quantitativos"] == "I"
    assert N.resumo_fundamentacao("II", "n/d", "II", "III")["teto_pelos_itens_quantitativos"] == "II"
    assert N.resumo_fundamentacao(None, "III", "III", "III")["teto_pelos_itens_quantitativos"] is None


def test_integracao_ajustar_modelo_com_extrapolacao_em_ln():
    import numpy as np
    r = np.random.default_rng(3); n = 60
    area = r.uniform(50, 100, n); b = r.integers(0, 3, n)
    pu = np.exp(8 + 0.004 * area + np.array([0, .1, -.1])[b] + r.normal(0, .05, n))
    regs = [{"id": i, "pu": float(pu[i]), "area": float(area[i]), "bairro": "ABC"[b[i]]} for i in range(n)]
    v = [{"nome": "PU", "campo": "pu", "tipo": "continua", "papel": "dependente", "transformacao": "ln"},
         {"nome": "Área", "campo": "area", "tipo": "continua", "papel": "independente"},
         {"nome": "Bairro", "campo": "bairro", "tipo": "nominal", "papel": "independente", "referencia": "A"}]
    x0 = {"Área": 110.0, "Bairro=B": 0.0, "Bairro=C": 1.0}
    R = M.ajustar_modelo(regs, v, avaliando=x0)
    nb = R["nbr14653_2"]
    assert nb["item2"] == "III" and nb["item4"]["extrapoladas"] == ["Área"] and nb["item4"]["grau"] in ("II", "I")
    assert R["estimativa"]["amplitude_ic_relativa_escala_original"] is not None
    assert R["estimativa"]["campo_arbitrio_15"][0] == pytest.approx(0.85 * R["estimativa"]["escala_original"]["estimativa"])
    sem = M.ajustar_modelo(regs, v)["nbr14653_2"]
    assert sem["item4"] is None and sem["resumo"]["itens"]["4"] == "n/d"
