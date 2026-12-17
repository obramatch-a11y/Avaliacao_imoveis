"""Indicadores PNCP: cada compra conta uma vez por código, compra repetida não recontada, rota pública."""
from scripts.pncp_indicadores import agregar

CAT = {"87878": ("CHAPISCO", "M2"), "88489": ("PINTURA", "M2")}


def itens(compra, uf, *cods):
    return [{"codigo": c, "compra": compra, "uf": uf, "data": "2026-12-15"} for c in cods]


def test_conta_uma_vez_por_compra_e_nao_reconta():
    base = {}
    agregar(base, itens("A", "PE", "87878", "87878", "88489") + itens("B", "SP", "87878"), CAT, ["d", "d"], {}, "SINAPI x")
    assert base["codigos"]["87878"]["compras"] == 2 and base["codigos"]["87878"]["ufs"] == {"PE": 1, "SP": 1}
    assert base["codigos"]["88489"]["meses"] == {"2026-12": 1}
    agregar(base, itens("A", "PE", "87878"), CAT, ["e", "e"], {}, "SINAPI x")
    assert base["codigos"]["87878"]["compras"] == 2 and base["coletas"][-1]["compras_novas"] == 0


def test_rota_uso(monkeypatch):
    from fastapi.testclient import TestClient
    from app import main, pncp_dados
    base = {}
    agregar(base, itens("A", "PE", "87878") + itens("B", "SP", "87878"), CAT, ["d", "d"], {}, "SINAPI x")

    async def carregar():
        return base
    monkeypatch.setattr(pncp_dados, "carregar", carregar)
    c = TestClient(main.app)
    j = c.get("/api/pncp/uso?uf=PE").json()
    assert j["codigos"]["87878"] == [2, 1] and j["contratacoes"] == 2 and j["contratacoes_uf"] == 1
    d = c.get("/api/pncp/uso?codigo=87878").json()
    assert d["uso"]["ufs"] == {"PE": 1, "SP": 1}
    assert c.get("/api/pncp/uso?uf=XX").status_code == 422


def test_rota_sem_dados_informa():
    from fastapi.testclient import TestClient
    from app import main
    assert TestClient(main.app).get("/api/pncp/uso?uf=PE").status_code == 503


def test_painel_publico(monkeypatch):
    from app import main, pncp_dados
    from fastapi.testclient import TestClient
    async def carregar():
        return {"compras":{"01234567000123-1-000003/2026":{"uf":"PE","mes":"2026-11","codigos":1}},
                "codigos":{"87878":{"descricao":"Exemplo","unidade":"M2","compras":1,"ufs":{"PE":1}}}}
    monkeypatch.setattr(pncp_dados, "carregar", carregar)
    d=TestClient(main.app).get("/api/pncp/painel").json()
    assert d["compras"][0]["cnpj"]=="01234567000123"
    assert d["servicos"][0]["ufs"]=={"PE":1}


def test_vinculo_sem_inferencia_para_compras_antigas():
    from app.pncp_dados import painel
    base = {"compras":{"antiga":{"uf":"PE","mes":"2026-10","codigos":2}}}
    agregar(base, itens("nova","PE","88489","87878","88489"), CAT, ["a","b"], {}, "ensaio")
    antiga,nova=painel(base)["compras"]
    assert antiga["servicos"] is None
    assert nova["servicos"]==["87878","88489"]
