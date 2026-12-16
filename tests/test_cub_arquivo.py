from app import cub_arquivo


def test_identifica_copia_arquivada():
    b = cub_arquivo.obter("PE")
    assert b["arquivo_historico"] and b["desatualizado"] and "arquivada" in b["fonte"]
    assert len(b["projetos"]) == 19 and len(b["sha256"]) == 64 and b["url"].startswith("https://")


def test_nao_troca_competencia_nem_uf():
    assert cub_arquivo.obter("PE", "2026-10") is None
    assert cub_arquivo.obter("AL") is None


def test_cobertura_e_integridade():
    import json
    itens = json.loads(cub_arquivo.ARQUIVO.read_text(encoding="utf-8"))["boletins"]
    assert len({b["uf"] for b in itens}) == 25
    assert len({(b["uf"], b["mes"]) for b in itens}) == len(itens)
    assert all(len(b["projetos"]) == 19 and len(b["sha256"]) == 64 and b["url"] and b["obtido"] for b in itens)


def test_rota_usa_arquivo_quando_cbic_cai(monkeypatch):
    import asyncio
    import httpx
    from app import cub

    async def cai(*a, **k):
        raise httpx.ConnectError("fora")
    monkeypatch.setattr(cub, "_cbic", cai)
    monkeypatch.setattr(cub, "historico", lambda: [])
    r = asyncio.run(cub.boletins("RN", "2026-08"))
    assert r["arquivo_historico"] and r["projetos"]["R8-N"] == 2150.02
