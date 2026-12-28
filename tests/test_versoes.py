import re
from fastapi.testclient import TestClient
from app import versoes
from app.main import app

c = TestClient(app)


def test_pagina_cita_versao_pelo_conteudo_e_so_ela_tem_cache_longo():
    html = c.get("/base").text
    refs = re.findall(r"/static/([\w./-]+)\?v=h(\w+)", html)
    assert len(refs) > 50 and all(versoes.resumo(n) == h for n, h in refs)
    nome, h = refs[0]
    assert "immutable" in c.get(f"/static/{nome}?v=h{h}").headers["cache-control"]
    for v in ("?v=h000000000000", "?v=1", ""):
        assert c.get(f"/static/{nome}{v}").headers["cache-control"] == "no-cache"


def test_arquivo_inexistente_ou_fora_da_pasta_nao_e_resumido():
    assert versoes.resumo("nao-existe.js") is None and versoes.resumo("../app/main.py") is None
    assert versoes.aplicar("/static/nao-existe.js?v=3") == "/static/nao-existe.js?v=3"
