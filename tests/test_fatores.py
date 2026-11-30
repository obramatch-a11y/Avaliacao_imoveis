import pytest
from app.fatores import homogeneizar

R = [{"id": i, "valor_total": 400000 + i * 10000, "area_privativa": 80 + i, "bairro": "A" if i % 2 else "B", "data_coleta": "2026-06-10"} for i in range(8)]


def test_basico_sem_fatores():
    o = homogeneizar(R, None, {"area_avaliando": 80})
    assert o["n"] == 8 and o["fatores_aplicados"] == [] and o["estimativa_total"] == pytest.approx(o["media_saneada"] * 80)


def test_fator_exige_justificativa():
    with pytest.raises(ValueError):
        homogeneizar(R, None, {"area_avaliando": 80, "oferta": {"valor": 0.9}})


def test_oferta_escala_valores():
    a = homogeneizar(R, None, {"area_avaliando": 80})
    b = homogeneizar(R, None, {"area_avaliando": 80, "oferta": {"valor": 0.9, "justificativa": "x"}})
    assert b["media"] == pytest.approx(a["media"] * 0.9)


def test_localizacao_e_atualizacao():
    c = {"area_avaliando": 80, "bairro_avaliando": "A", "data_ref": "2026-12-10",
         "atualizacao": {"taxa_mensal_pct": 1, "justificativa": "x"},
         "localizacao": {"indices": {"A": 100, "B": 50}, "justificativa": "x"}}
    o = homogeneizar(R, None, c)
    l = o["linhas"][0]  # bairro B
    assert l["fatores"]["localização"] == pytest.approx(2.0) and l["fatores"]["atualização"] == pytest.approx(1.01 ** 6)


def test_bairro_sem_indice_exclui():
    o = homogeneizar(R, None, {"area_avaliando": 80, "bairro_avaliando": "A", "localizacao": {"indices": {"A": 1}, "justificativa": "x"}})
    assert o["n"] == 4 and o["avisos"]
