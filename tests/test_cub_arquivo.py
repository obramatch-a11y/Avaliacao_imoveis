from app import cub_arquivo


def test_identifica_copia_arquivada():
    b = cub_arquivo.obter("PE")
    assert b["arquivo_historico"] and b["desatualizado"] and "arquivada" in b["fonte"]
    assert len(b["projetos"]) == 19 and len(b["sha256"]) == 64 and b["url"].startswith("https://")


def test_nao_troca_competencia_nem_uf():
    assert cub_arquivo.obter("PE", "2026-10") is None
    assert cub_arquivo.obter("AC") is None
