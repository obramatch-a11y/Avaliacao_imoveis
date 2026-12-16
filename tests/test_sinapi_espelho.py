import asyncio
import hashlib
import json

import httpx

from app import sinapi_espelho as esp

DADOS = b"PK\x03\x04conteudo"
SHA = hashlib.sha256(DADOS).hexdigest()


def entrada(sha=SHA, mes="2026-11"):
    return dict(competencia=mes, sha256=sha, arquivo=f"SINAPI-{mes}-{sha[:12]}.zip", obtido="2026-12-15T00:00:00+00:00")


def transporte(lista, corpo=DADOS, destino="https://release-assets.githubusercontent.com/x"):
    def responder(req):
        if req.url.host == "raw.githubusercontent.com":
            final = destino + ("?m" if req.url.path.endswith("manifesto.json") else "?z")
            return httpx.Response(302, headers={"location": final})
        if req.url.query == b"m":
            return httpx.Response(200, content=json.dumps({"arquivos": lista}))
        return httpx.Response(200, content=corpo)
    return httpx.MockTransport(responder)


def ler(t, mes="2026-11"):
    return asyncio.run(esp.ler(mes, t))


def test_le_ultima_versao_conferida():
    antiga = entrada("a" * 64)
    dados, e = ler(transporte([antiga, entrada()]))
    assert dados == DADOS and e["sha256"] == SHA and e["versoes"] == 2


def test_recusa_hash_divergente():
    assert ler(transporte([entrada()], corpo=b"PK\x03\x04outro")) is None


def test_nao_troca_competencia():
    assert ler(transporte([entrada()]), "2026-10") is None


def test_nao_sai_do_github():
    assert ler(transporte([entrada()], destino="https://exemplo.com/x")) is None


def test_ignora_manifesto_invalido():
    assert esp.entradas("<html>") == []
    assert esp.entradas(json.dumps({"arquivos": [dict(entrada(), arquivo="../x.zip")]})) == []


def test_download_usa_espelho_quando_caixa_recusa(monkeypatch):
    from app import sinapi_caixa as sc
    espelho = transporte([entrada()])

    def responder(req):
        return httpx.Response(403) if req.url.host == sc.HOST else espelho.handler(req)
    monkeypatch.setattr(sc, "_transport", httpx.MockTransport(responder))
    sc._cache.clear()
    sc._catalogo.update(quando=0, dados={})
    try:
        dados, obtido = asyncio.run(sc.download("2026-11"))
        assert dados == DADOS and obtido.startswith("2026-12-15")
        assert sc._meta["2026-11"]["origem"] == "espelho_oficial"
    finally:
        sc._cache.clear()
        sc._meta.clear()
