from app import cub_arquivo


def test_identifica_copia_arquivada():
    b = cub_arquivo.obter("PE")
    assert b["arquivo_historico"] and b["desatualizado"] and "arquivada" in b["fonte"]
    assert len(b["projetos"]) == 19 and len(b["sha256"]) == 64 and b["url"].startswith("https://")


def test_nao_troca_competencia_nem_uf():
    assert cub_arquivo.obter("PE", "2026-10") is None
    assert cub_arquivo.obter("TO") is None


def test_cobertura_e_integridade():
    import json
    itens = json.loads(cub_arquivo.ARQUIVO.read_text(encoding="utf-8"))["boletins"]
    assert len({b["uf"] for b in itens}) == 26
    assert len({(b["uf"], b["mes"]) for b in itens}) == len(itens)
    assert all((len(b["projetos"]) == 19 or (b["uf"], b["mes"]) in {("AL", "2026-01"), ("AL", "2026-08")}) and len(b["sha256"]) == 64 and b["url"] and b["obtido"] for b in itens)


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


def test_al_meses_sem_ano_e_valores_pendentes():
    from app.cub_adaptadores import links_estaduais
    for i, nome in enumerate(("JULHO", "AGOSTO", "SETEMBRO"), 7):
        link = f"/wp-content/uploads/sites/3/2026/02/{nome}-RELATORIO-NORMAL.pdf"
        assert f"2026-{i:02}" in links_estaduais("AL", f'<a href="{link}">Tabela</a>')
    for mes, codigo in [("2026-01","CSL16-N"), ("2026-08","R8-A")]:
        item = cub_arquivo.obter("AL", mes)
        assert item["nao_identificados"] == [codigo] and codigo not in item["projetos"]
        assert len(item["projetos"]) == 18 and item["avisos"]
    assert cub_arquivo.obter("AL")["projetos"]["R8-N"] == 2043.76
