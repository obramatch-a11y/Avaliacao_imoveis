import asyncio

import httpx
import pytest

from app import sinapi_caixa as sc

ZIP = b"PK\x03\x04" + b"x" * 60
URL = "https://www.caixa.gov.br/Downloads/sinapi-relatorios-mensais/SINAPI-2026-11-formato-xlsx.zip"


@pytest.fixture(autouse=True)
def limpo(monkeypatch):
    monkeypatch.setattr(sc, "PONTE_URL", "https://ponte.supabase.co/functions/v1/x")
    sc._ponte["ate"] = 0.0
    yield
    sc._ponte["ate"] = 0.0


def rede(ponte_status=200, chamadas=None):
    def responder(req):
        if chamadas is not None:
            chamadas.append(req.url.host)
        if req.url.host == sc.HOST:
            return httpx.Response(403, content=b"<!DOCTYPE html>")
        if req.url.host != "ponte.supabase.co":
            return httpx.Response(404)
        assert req.url.params["u"] == URL and req.headers["x-region"] == "sa-east-1"
        if ponte_status == 503:
            return httpx.Response(503, headers={"x-motivo": "auto302"})
        return httpx.Response(ponte_status, content=ZIP)
    return httpx.MockTransport(responder)


def test_403_direto_usa_ponte_e_lembra(monkeypatch):
    chamadas = []
    monkeypatch.setattr(sc, "_transport", rede(chamadas=chamadas))
    corpo, motivo, st, hdr = asyncio.run(sc.tentar(URL, "zip"))
    assert (corpo, motivo, hdr["x-ponte"]) == (ZIP, "ok", "1")
    asyncio.run(sc.tentar(URL, "zip"))
    assert chamadas == [sc.HOST, "ponte.supabase.co", "ponte.supabase.co"]


def test_auto302_na_ponte_e_retentavel(monkeypatch):
    monkeypatch.setattr(sc, "_transport", rede(503))
    _, motivo, _, _ = asyncio.run(sc.tentar(URL, "sonda"))
    assert motivo == "auto302" and motivo in sc.RETENTAVEIS


def test_ponte_nao_entrega_html_como_zip(monkeypatch):
    def responder(req):
        return httpx.Response(403 if req.url.host == sc.HOST else 200, content=b"<html>")
    monkeypatch.setattr(sc, "_transport", httpx.MockTransport(responder))
    assert asyncio.run(sc.tentar(URL, "zip"))[1] == "nao_zip"


def test_outros_hosts_nao_passam_pela_ponte(monkeypatch):
    chamadas = []
    monkeypatch.setattr(sc, "_transport", rede(chamadas=chamadas))
    asyncio.run(sc.tentar("https://exemplo.com/a.zip", "zip"))
    assert chamadas == ["exemplo.com"]


def test_catalogo_grande_e_linear():
    """A regex antiga levava minutos numa página assim e travou o Render (16/12/2026)."""
    import time
    texto = "x" * 400_000 + ' href="/Downloads/sinapi-relatorios-mensais/SINAPI-2026-11-formato-xlsx.zip" ' + "a.b" * 300_000
    inicio = time.monotonic()
    saida = sc.parse_catalogo(texto)
    assert time.monotonic() - inicio < 1
    assert saida["2026-11"][0]["nome"] == "SINAPI-2026-11-formato-xlsx.zip"
