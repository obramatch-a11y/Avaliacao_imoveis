from app.main import expandir_locais


def test_varias_cidades_e_bairros_gerais():
    assert expandir_locais("Jaboatão; Maceió", "Candeias, Piedade") == [
        ("Jaboatão", "Candeias"), ("Jaboatão", "Piedade"), ("Maceió", "Candeias"), ("Maceió", "Piedade")]


def test_bairros_por_cidade():
    r = expandir_locais("Jaboatão; Maceió", "Jaboatão: Candeias, Piedade; Maceió: Prado, Poço, Ponta Grossa")
    assert r == [("Jaboatão", "Candeias"), ("Jaboatão", "Piedade"), ("Maceió", "Prado"), ("Maceió", "Poço"), ("Maceió", "Ponta Grossa")]


def test_sem_bairro_e_cidade_sem_grupo():
    assert expandir_locais("Recife", "") == [("Recife", "")]
    assert expandir_locais("Recife; Olinda", "recife: Boa Viagem") == [("Recife", "Boa Viagem"), ("Olinda", "")]


def test_unico_bairro_continua_igual_e_remove_repetidos():
    assert expandir_locais("Recife", "Boa Viagem") == [("Recife", "Boa Viagem")]
    assert expandir_locais("Recife", "A, A") == [("Recife", "A")]


def test_coleta_multilocal_ponta_a_ponta(monkeypatch):
    import time
    from fastapi.testclient import TestClient
    import app.main as M

    async def falso(params, fontes, ao_progredir=None, cancelado=None, chave_api=None):
        n = {"Candeias": 1, "Piedade": 2, "Prado": 3}.get(params.bairro, 4)
        itens = [{"fonte": "teste", "titulo": f"Apto {params.bairro} {i}", "preco": f"R$ {300000 + i * 1000 + n * 7}", "bairro": params.bairro,
                  "area": f"{60 + i + n} m²", "detalhes": "", "url": f"http://x/{params.cidade}/{params.bairro}/{i}"} for i in range(n)]
        if ao_progredir:
            ao_progredir(1, itens)
        return itens, ["ok"]

    monkeypatch.setattr(M, "coletar_fontes", falso)
    c = TestClient(M.app)
    r = c.post("/coleta", data={"uf": "PE", "cidade": "Jaboatão; Maceió", "bairro": "Jaboatão: Candeias, Piedade; Maceió: Prado", "limite_paginas": 1, "fontes": ["olx"]})
    assert r.status_code == 200
    jid = r.json()["id"]
    for _ in range(50):
        j = c.get(f"/coleta/{jid}").json()
        if j["estado"] != "rodando":
            break
        time.sleep(0.1)
    assert j["estado"] == "concluida" and j["encontrados"] == 6
    res = M.JOBS[jid]["resultado"]
    assert sorted({(a.cidade, a.bairro) for a in res}) == [("Jaboatão", "Candeias"), ("Jaboatão", "Piedade"), ("Maceió", "Prado")]


def test_limite_de_combinacoes():
    from fastapi.testclient import TestClient
    import app.main as M
    r = TestClient(M.app).post("/coleta", data={"uf": "PE", "cidade": "A1; A2; A3", "bairro": "b1,b2,b3,b4,b5", "fontes": ["olx"]})
    assert r.status_code == 422 and "12" in r.json()["erro"]
