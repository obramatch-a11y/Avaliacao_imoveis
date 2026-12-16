"""Depreciação linear e por componentes, com memória em 10 etapas."""
import math

import pytest

from app.custos import evolutivo, ross_heidecke

BASE = {"terreno": {"valor": 100000, "justificativa": "pesquisa"}, "comercializacao": {"valor": 1.0, "justificativa": "mercado"},
        "_sem_sensibilidade": True}
BEN = {"area": 100, "custo_unitario": 2000, "residual_pct": 20, "idade": 10, "vida_util": 50, "estado": "c",
       "justificativa": "CUB R8-N", "origem_custo": "novo"}


def valor(**extra):
    return evolutivo({**BASE, "benfeitorias": [{**BEN, **extra}]})


def test_linear():
    r = valor(metodo_depreciacao="linear")
    b = r["benfeitorias"][0]
    assert math.isclose(b["coef_depreciacao"], 0.2)
    assert math.isclose(b["depreciacao"], 0.2 * 200000 * 0.8)
    assert math.isclose(r["valor"], 100000 + 200000 - 32000)


def test_componentes_media_ponderada():
    comps = [{"nome": "Estrutura", "peso_pct": 60, "idade": 10, "vida_util": 80, "estado": "b"},
             {"nome": "Instalações", "peso_pct": 40, "idade": 10, "vida_util": 25, "estado": "e"}]
    b = valor(metodo_depreciacao="componentes", componentes=comps)["benfeitorias"][0]
    esperado = 0.6 * ross_heidecke(10, 80, "b") + 0.4 * ross_heidecke(10, 25, "e")
    assert math.isclose(b["coef_depreciacao"], esperado)
    assert len(b["memoria_depreciacao"]["componentes"]) == 2


def test_componentes_pesos_devem_somar_100():
    comps = [{"nome": "A", "peso_pct": 50, "idade": 1, "vida_util": 10, "estado": "a"},
             {"nome": "B", "peso_pct": 30, "idade": 1, "vida_util": 10, "estado": "a"}]
    with pytest.raises(ValueError, match="100%"):
        valor(metodo_depreciacao="componentes", componentes=comps)


def test_padrao_continua_ross_heidecke_e_dez_etapas():
    r = valor()
    assert math.isclose(r["benfeitorias"][0]["coef_depreciacao"], ross_heidecke(10, 50, "c"))
    assert [e["n"] for e in r["etapas"]] == list(range(1, 11))
    assert "VI = (" in r["etapas"][8]["memoria"]
