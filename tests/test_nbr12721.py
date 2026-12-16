"""ABNT NBR 12721:2006 (corrigida 3, 2021): dados conferidos contra a edição fornecida. Nenhum PDF é versionado."""
import pytest
from app import nbr12721 as n
from app.cub_adaptadores import VALIDOS


def test_areas_da_tabela1():
    assert n.PROJETOS["R8-N"]["equiv"] == 4135.22 and n.PROJETOS["R1-N"]["real"] == 106.44
    assert n.PROJETOS["GI"]["equiv"] is None          # a Tabela 1 só dá a área real do galpão
    for p in n.PROJETOS.values():
        assert p["equiv"] is None or p["equiv"] <= p["real"]


def test_padroes_batem_com_o_leitor_de_boletins():
    canon = {"R1": "R1", "PP4": "PP4", "R8": "R8", "R16": "R16", "CSL-8": "CSL8", "CSL-16": "CSL16", "CAL-8": "CAL8"}
    for k, v in n.PADROES.items():
        assert VALIDOS[canon[k]] == v


def test_formula_8_3_1_1_3_com_ofe_menos_ofd():
    c = n.custo_unitario_construcao(2000, 1000, elevadores=100_000, instalacoes=50_000, fundacoes_especiais=80_000,
                                    fundacoes_diretas=30_000, adm_pct=5, financeiro_pct=2, lucro_pct=10)
    assert c == pytest.approx((2000 + (100_000 + 50_000 + 50_000) / 1000) * 1.05 * 1.02 * 1.10)
    assert n.custo_unitario_construcao(2000, 1000) == 2000


def test_coeficientes_5_7_3():
    assert n.verificar_coeficiente("varanda", 0.8) is None
    assert "5.7.2" in n.verificar_coeficiente("garagem_subsolo", 0.4)
    assert n.verificar_coeficiente("desconhecido", 9) is None


def test_sugestao_de_projeto():
    s = n.sugerir_projeto("multifamiliar", pavimentos=10, dormitorios=3)
    assert s[0]["sigla"] == "R8-N"
    assert n.sugerir_projeto("unifamiliar", dormitorios=4)[0]["sigla"] == "R1-A"


def test_lista_8_3_5_tem_os_dez_itens():
    assert len(n.NAO_INCLUIDOS_NO_CUB) == 10 and any("elevador" in x for x in n.NAO_INCLUIDOS_NO_CUB)


def test_endpoints():
    from fastapi.testclient import TestClient
    from app.main import app
    c = TestClient(app)
    j = c.get("/api/nbr12721/projetos", params={"tipo": "multifamiliar", "pavimentos": 16, "dormitorios": 4}).json()
    assert j["candidatos"][0]["sigla"] == "R16-A" and "acabamentos" in j["nota"]
    r = c.post("/api/nbr12721/custo-unitario", json={"cub": 2000, "area_equivalente": 1000, "elevadores": 100000})
    assert r.json()["custo_unitario"] == pytest.approx(2100)
    assert c.post("/api/nbr12721/custo-unitario", json={"cub": 0, "area_equivalente": 1}).status_code == 422
