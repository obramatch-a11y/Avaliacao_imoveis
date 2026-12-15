"""ABNT NBR 14653-3:2019 (rural): limites conferidos contra a edição fornecida. Nenhum PDF é versionado."""
import pytest
from app import nbr14653_3 as r


def test_exemplo_resolvido_da_norma_9_2_3():
    """Exemplo do 9.2.3: 200 mil no Grau I e 300 mil no Grau III → 0,40 + 1,80 = 2,20 → Grau II."""
    o = r.grau_benfeitorias([{"valor": 200_000, "grau": "I"}, {"valor": 300_000, "grau": "III"}])
    assert o["indice"] == pytest.approx(2.20) and o["grau"] == "II"


@pytest.mark.parametrize("n,k,g", [(16, 3, "III"), (15, 3, "II"), (12, 3, "II"), (8, 3, "I"), (7, 3, None)])
def test_tabela2_item2_rural(n, k, g):
    assert r.grau_item2_regressao(n, k) == g


def test_divergencia_tabela2_x_anexo_a2_e_registrada():
    assert r.grau_item2_regressao(8, 3) == "I" and r.micronumerosidade(8, 3)


def test_itens_5_e_6_e_precisao():
    assert r.grau_item5([0.05, 0.19]) == "II" and r.grau_item5([0.31]) is None
    assert r.grau_item6(0.009) == "III" and r.grau_item6(0.06) is None
    assert [r.grau_precisao(x) for x in (0.3, 0.4, 0.5, 0.51)] == ["III", "II", "I", None]


def test_extrapolacao_rural_20_e_30():
    um = [{"valor": 150, "minimo": 10, "maximo": 100, "variacao": 0.19}]
    assert r.grau_item4_extrapolacao(um) == "II"
    um[0]["variacao"] = 0.25
    assert r.grau_item4_extrapolacao(um) is None   # 1 variável, > 20 %: sem 'simultanea' não chega ao I
    dois = [{"valor": 150, "minimo": 10, "maximo": 100, "variacao": 0.25, "simultanea": 0.29},
            {"valor": 6, "minimo": 10, "maximo": 100, "variacao": 0.10}]
    assert r.grau_item4_extrapolacao(dois) == "I"
    assert r.grau_item4_extrapolacao([{"valor": 201, "minimo": 10, "maximo": 100, "variacao": 0.01}]) is None


def test_tabela4_fatores_rural_difere_da_urbana():
    assert r.grau_item5_fatores([0.72, 1.38], 6) == "II"      # na Parte 2 seria II por 0,50–2,00; aqui 0,70–1,40
    assert r.grau_item5_fatores([0.6, 1.0], 6) == "I"
    assert r.grau_item5_fatores([0.6, 1.0], 4) is None        # nota a
    assert r.grau_item2_fatores(12) == "III" and r.grau_item2_fatores(2) is None


def test_enquadramento_tabela3_e_tabela5():
    assert r.enquadrar_regressao({1: "II", 2: "III", 3: "II", 4: "III", 5: "III", 6: "III"}) == {"pontos": 16, "grau": "III"}
    assert r.enquadrar_regressao({1: "III", 2: "II", 3: "III", 4: "III", 5: "III", 6: "III"})["grau"] == "II"
    assert r.enquadrar_fatores({1: "II", 2: "III", 3: "II", 4: "III", 5: "III"})["grau"] == "III"   # 13 pontos
    assert r.enquadrar_fatores({1: "I", 2: "II", 3: "I", 4: "II", 5: "II"})["grau"] == "II"        # 8 pontos


def test_evolutivo_rural_e_regra_dos_15():
    assert r.enquadrar_evolutivo("III", "III")["grau"] == "III"
    assert r.enquadrar_evolutivo("III", "II")["grau"] == "II"
    o = r.enquadrar_evolutivo("I", "III", fracao_terra_nua=0.10)
    assert o["pontos"] == 5 and o["grau"] == "II" and "15 %" in o["nota"]


def test_equacoes_8_4():
    assert r.vti(1000, 200, 300, 50, 80) == 1470
    assert r.vtn(1470, 200, 300, 50, 80) == 1000
    assert r.campo_de_arbitrio(100) == pytest.approx((85, 115))
