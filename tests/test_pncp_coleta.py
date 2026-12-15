from scripts.pncp_coleta_orcamentos import filtrar

REF = {"87878": "CHAPISCO APLICADO EM ALVENARIAS E ESTRUTURAS DE CONCRETO INTERNAS"}


def test_filtra_copia_literal_codigo_inexistente_curta_e_duplicada():
    itens = [
        {"codigo": "87878", "descricao": "Chapisco aplicado em alvenarias e estruturas de concreto internas"},
        {"codigo": "87878", "descricao": "chapisco em parede interna", "fonte": "u"},
        {"codigo": "87878", "descricao": "Chapisco em parede interna."},
        {"codigo": "87878", "descricao": "chapisco"},
        {"codigo": "00000", "descricao": "qualquer coisa aqui"},
    ]
    ok, d = filtrar(itens, REF)
    assert [i["consulta"] for i in ok] == ["chapisco em parede interna"] and ok[0]["fonte"] == "u"
    assert d == {"codigo_inexistente": 1, "copia_literal": 1, "curta": 1, "duplicada": 1}
