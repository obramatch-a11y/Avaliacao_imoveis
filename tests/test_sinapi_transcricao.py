"""Transcrição do SINAPI: mesma saída do leitor do ZIP, preço ausente não vira zero, SHA-256 conferido, rota rápida."""
import asyncio
import gzip
import hashlib
import json

import httpx

from app import sinapi_transcricao as t

CAT = gzip.compress("tipo,codigo,descricao,unidade,grupo\nC,87878,CHAPISCO,M2,Revestimento\nC,99999,SEM PRECO,M2,X\nI,1,AREIA,M3,Ins\n".encode())


def precos(cols):
    cab = "tipo,codigo," + ",".join(c + s for c in cols for s in ("", "_as"))
    linha = lambda tipo, cod, pe: f"{tipo},{cod}," + ",".join(pe if c == "PE_SD" else "-,-" if cod == "1" else ",-" for c in cols)
    return gzip.compress("\n".join([cab, linha("C", "87878", "3.5,0.0"), linha("C", "99999", ",0.0"), linha("I", "1", "90.0,")]).encode())


def test_registros_preserva_ausencia_e_zero():
    from app.sinapi_caixa import UFS
    pre = precos(t.colunas(UFS))
    r = t.registros(CAT, pre, "PE", "SD", "C")
    assert r == [["87878", "CHAPISCO", "M2", "Revestimento", 3.5, 0.0], ["99999", "SEM PRECO", "M2", "X", None, 0.0]]
    assert t.registros(CAT, pre, "PE", "SD", "I") == [["1", "AREIA", "M3", "Ins", 90.0, None]]
    assert t.registros(CAT, pre, "AC", "SD", "I") == []          # "-" = ausente nesta UF


def test_ler_confere_sha_e_rota_usa_transcricao(monkeypatch):
    from fastapi.testclient import TestClient
    from app import main, sinapi_caixa, sinapi_espelho
    from app.sinapi_caixa import UFS
    monkeypatch.setattr(t, "ler", t._ler_original)
    pre = precos(t.colunas(UFS))
    sha_zip = "a" * 64
    entrada = {"competencia": "2026-11", "sha256": sha_zip, "arquivo": f"SINAPI-2026-11-{sha_zip[:12]}.zip", "obtido": "2026-12-16T00:00:00+00:00",
               "url_oficial": "https://www.caixa.gov.br/Downloads/sinapi-relatorios-mensais/SINAPI-2026-11-formato-xlsx.zip",
               "transcricao": {"catalogo": "SINAPI-2026-11-x.catalogo.csv.gz", "catalogo_sha256": hashlib.sha256(CAT).hexdigest(),
                               "precos": "SINAPI-2026-11-x.precos.csv.gz", "precos_sha256": hashlib.sha256(pre).hexdigest()}}
    arquivos = {"manifesto.json": json.dumps({"arquivos": [entrada]}).encode(), "SINAPI-2026-11-x.catalogo.csv.gz": CAT,
                "SINAPI-2026-11-x.precos.csv.gz": pre}

    def responder(req):
        nome = req.url.path.rsplit("/", 1)[-1]
        return httpx.Response(200, content=arquivos[nome]) if nome in arquivos else httpx.Response(404)
    monkeypatch.setattr(sinapi_caixa, "_transport", httpx.MockTransport(responder))
    t._cache.clear()
    resp = TestClient(main.app).get("/api/custos/caixa/referencias?competencia=2026-11&uf=PE&regime=SD&tipo=C")
    j = resp.json()
    assert "origem" in j, j
    assert j["origem"] == "transcricao_oficial" and j["hash"] == sha_zip and len(j["registros"]) == 2
    t._cache.clear()
    arquivos["SINAPI-2026-11-x.precos.csv.gz"] = pre + b"x"          # adulterado: SHA-256 não confere
    assert asyncio.run(t.ler("2026-11", "PE", "SD", "C", httpx.MockTransport(responder))) is None
    t._cache.clear()
