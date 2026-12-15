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


# ---- Conferência contra o texto da ABNT NBR 14653-2:2011 (Tabelas 3, 4 e 5; Anexo B) ----------------------------

def _amostra(precos, area=80.0):
    return [{"id": i, "valor_total": p * area, "area_privativa": area, "bairro": "A", "data_coleta": "2026-06-10"}
            for i, p in enumerate(precos)]


def test_item2_quantidade_minima_12_5_3():
    """Tabela 3, item 2: 12 (III), 5 (II), 3 (I). O mínimo da norma é 3, não 5."""
    for n, g in ((12, "III"), (11, "II"), (5, "II"), (4, "I"), (3, "I")):
        o = homogeneizar(_amostra([5000 + 10 * i for i in range(n)]), None, {"area_avaliando": 80})
        assert o["graus"]["item2"] == g, (n, o["graus"])
    o = homogeneizar(_amostra([5000, 5010, 5020]), None, {"area_avaliando": 80})
    assert o["atende_minimo"] is True


def test_item4_intervalo_do_conjunto_de_fatores():
    """Tabela 3, item 4: III 0,80–1,25; II 0,50–2,00; I 0,40–2,50 (com menos de 5 dados, só 0,80–1,25)."""
    R = _amostra([5000] * 6)
    for i, r in enumerate(R):
        r["bairro"] = "A" if i else "B"
    base = {"area_avaliando": 80, "bairro_avaliando": "A"}
    for idx_b, g in ((1 / 1.2, "III"), (1 / 1.9, "II"), (1 / 2.4, "I"), (1 / 2.6, None)):
        R[0]["valor_total"] = 5000 * idx_b * 80   # homogeneizado igual aos demais: não sai no saneamento
        o = homogeneizar(R, None, {**base, "localizacao": {"indices": {"A": 1, "B": idx_b}, "justificativa": "estudo X"}})
        assert o["graus"]["item4"] == g, (idx_b, o["graus"])
    R4 = R[:4]
    R4[0]["valor_total"] = 5000 / 1.3 * 80
    o = homogeneizar(R4, None, {**base, "localizacao": {"indices": {"A": 1, "B": 1 / 1.3}, "justificativa": "x"}})
    assert o["graus"]["item4"] is None   # < 5 dados: fora de 0,80–1,25 não pontua


def test_b22_cada_fator_entre_0_5_e_2():
    R = _amostra([5000] * 6)
    R[0]["bairro"] = "B"
    o = homogeneizar(R, None, {"area_avaliando": 80, "bairro_avaliando": "A",
                               "localizacao": {"indices": {"A": 1, "B": 0.4}, "justificativa": "x"}})
    assert o["linhas"][0]["semelhante_b22"] is False and all(l["semelhante_b22"] for l in o["linhas"][1:])


def test_saneamento_um_a_um_pelo_mais_distante_b3():
    """Anexo B.3: retirar um a um, começando pelo mais distante da média, por critério estatístico consagrado."""
    R = _amostra([5000, 5050, 4950, 5020, 4980, 5010, 4990, 9000])
    o = homogeneizar(R, None, {"area_avaliando": 80})
    assert [l["id"] for l in o["linhas"] if not l["mantido"]] == [7]
    assert o["n_saneados"] == 7 and "Chauvenet" in o["criterio_saneamento"]
    assert "±30" not in o["criterio_saneamento"]


def test_grau_de_precisao_tabela5():
    o = homogeneizar(_amostra([5000 + 10 * i for i in range(10)]), None, {"area_avaliando": 80})
    assert o["graus"]["precisao"] == "III" and 0 < o["amplitude_ic80"] < 0.30


def test_teto_tabela4_pelos_itens_2_e_4():
    o = homogeneizar(_amostra([5000 + 10 * i for i in range(6)]), None, {"area_avaliando": 80})
    assert o["graus"]["teto_tabela4"] == "II"   # item 2 = II (6 dados), item 4 = III (sem fatores)
