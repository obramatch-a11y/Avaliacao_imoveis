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


def test_proveniencia_e_duplicidade():
    from pathlib import Path
    import json
    from scripts.pncp_orla import BASE
    doc = json.loads((Path(__file__).parent / "fixtures/pncp_orla.json").read_text())
    assert doc["planilha"] == BASE+"18"
    assert len(doc["fontes"]) == 3
    assert len(doc["itens"]) == 6
    assert len({i["codigo"] for i in doc["itens"]}) == 5
    it = dict(doc["itens"][0], fonte=doc["planilha"], sha256_arquivo=doc["fontes"][-1]["sha256"])
    candidatos, descartes = filtrar([it, it], {it["codigo"]: "Descrição de controle"})
    assert descartes["duplicada"] == 1
    assert candidatos[0]["sha256_arquivo"] == it["sha256_arquivo"]
    assert candidatos[0]["revisao_humana"] == "pendente"
