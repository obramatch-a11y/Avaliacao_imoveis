"""CUB pré-coletado: competência esperada, aviso de defasagem, ordem de uso e regras do coletor."""
import asyncio
from datetime import date

from app import cub_dados
from scripts import coletar_cub

HOJE = date(2026, 12, 16)
REC = {"uf": "AC", "mes": "2026-03", "projetos": {"R8-N": 3250.36}, "fonte": "Sinduscon-AC via CBIC", "url": "u", "sha256": "x"}


def test_esperado_e_defasagem():
    assert cub_dados.esperado(HOJE) == "2026-11"
    assert cub_dados.esperado(date(2027, 1, 5)) == "2026-12"
    assert cub_dados.defasagem("2026-11", HOJE) == 0
    assert cub_dados.defasagem("2026-03", HOJE) == 8


def test_aviso_informa_o_mes_do_boletim():
    r = cub_dados.montar(REC, "", HOJE)
    assert r["defasagem_meses"] == 8 and r["competencia"] == "2026-03"
    assert "março/2026" in r["aviso_competencia"] and "novembro/2026" in r["aviso_competencia"]
    assert cub_dados.montar({**REC, "mes": "2026-11"}, "", HOJE)["aviso_competencia"] == ""


def test_obter_usa_dados_coletados_e_historico(monkeypatch):
    dados = {"coletado_em": "2026-12-16T10:00:00+00:00", "ufs": {"AC": REC},
             "historico": {"AC": {"2026-02": {"projetos": {"R8-N": 3200.0}, "fonte": "f", "url": "u"}}}}

    async def carregar(cliente=None):
        return dados
    monkeypatch.setattr(cub_dados, "carregar", carregar)
    r = asyncio.run(cub_dados.obter("AC", hoje=HOJE))
    assert r["coletado_automaticamente"] and r["projetos"]["R8-N"] == 3250.36
    assert asyncio.run(cub_dados.obter("AC", "2026-02", HOJE))["projetos"]["R8-N"] == 3200.0


def test_sem_github_usa_reserva(monkeypatch):
    async def carregar(cliente=None):
        return None
    monkeypatch.setattr(cub_dados, "carregar", carregar)
    r = asyncio.run(cub_dados.obter("PE", hoje=HOJE))
    assert r and not r["coletado_automaticamente"] and r["arquivo_historico"]
    assert asyncio.run(cub_dados.obter("TO", hoje=HOJE)) is None


def test_coletor_nunca_troca_por_mais_antigo_nem_apaga():
    d = {}
    novo = {**REC, "mes": "2026-11", "via": "cbic", "obtido": "a"}
    coletar_cub.mesclar(d, "AC", novo, [], "t1")
    coletar_cub.mesclar(d, "AC", {**REC, "via": "cbic", "obtido": "b"}, [], "t2")
    assert d["ufs"]["AC"]["mes"] == "2026-11" and set(d["historico"]["AC"]) == {"2026-03", "2026-11"}
    coletar_cub.mesclar(d, "AC", None, ["403"], "t3")
    assert d["ufs"]["AC"]["mes"] == "2026-11" and d["falhas"]["AC"]["log"] == ["403"]


def test_coletor_recusa_fonte_nao_oficial():
    import pytest
    with pytest.raises(ValueError):
        coletar_cub.normalizar("AL", {"mes": "2026-11", "projetos": {"R8-N": 1}, "nao_oficial": True}, "x")


def test_servidor_completa_em_segundo_plano_e_entrega_o_mais_novo(monkeypatch):
    import time
    from fastapi.testclient import TestClient
    from app import cub, main
    dados = {"coletado_em": "x", "ufs": {"SE": {**REC, "uf": "SE", "mes": "2026-10"}}, "falhas": {"SE": {"log": ["403"]}}, "historico": {}}

    async def carregar(cliente=None):
        cub_dados._cache["dados"] = dados
        return dados
    chamadas = []

    async def buscar(uf, log, estado):
        chamadas.append(uf)
        return {"uf": uf, "mes": "2026-11", "projetos": {"R8-N": 2105.07}, "fonte": "Sinduscon-SE"}
    monkeypatch.setattr(cub_dados, "carregar", carregar)
    monkeypatch.setattr(cub, "buscar", buscar)
    monkeypatch.setitem(main._COMPLEMENTO, "SE", 0)
    main._CACHE_CUB.pop("SE", None)
    cli = TestClient(main.app)
    primeira = cli.get("/api/custos/cub?uf=SE").json()
    assert primeira["competencia"] == "2026-10" and chamadas == ["SE"]
    for _ in range(50):
        if "SE" in main._CACHE_CUB:
            break
        time.sleep(0.02)
    segunda = cli.get("/api/custos/cub?uf=SE").json()
    assert segunda["competencia"] == "2026-11" and segunda["via"] == "servidor"
    assert chamadas == ["SE"]          # não repete a consulta dentro de 6 h
    main._CACHE_CUB.pop("SE", None)
