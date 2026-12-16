"""P01 · descoberta, retentativa contra o auto-302 do CDN, 404 semântico, última competência e comparação.
Sem rede: o transporte do httpx é substituído por MockTransport."""
import asyncio
import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app import sinapi_caixa as ca
from app.main import app

ZIP = b"PK\x03\x04" + b"\0" * 64
BASE = "https://www.caixa.gov.br/Downloads/sinapi-relatorios-mensais/"


def padrao(m):
    return f"{BASE}SINAPI-{m}-formato-xlsx.zip"


@pytest.fixture
def rede(monkeypatch):
    """Instala um roteador de respostas por URL. Cada valor é uma lista consumida em ordem (a última se repete)."""
    monkeypatch.setattr(ca.sinapi_reserva, "BUILD", ca.sinapi_reserva.BUILD / "sem_boletins")
    estado = dict(rotas={}, chamadas=[], esperas=[], clientes=0)

    def handler(req: httpx.Request):
        u = str(req.url)
        estado["chamadas"].append((u, req.headers.get("range")))
        fila = estado["rotas"].get(u)
        if fila is None:
            return httpx.Response(404)
        r = fila.pop(0) if len(fila) > 1 else fila[0]
        return r() if callable(r) else r

    async def dormir(s):
        estado["esperas"].append(s)

    original = ca.cliente

    def contando():
        estado["clientes"] += 1
        return original()

    monkeypatch.setattr(ca, "_transport", httpx.MockTransport(handler))
    monkeypatch.setattr(ca, "_dormir", dormir)
    monkeypatch.setattr(ca, "cliente", contando)
    ca._cache.clear(); ca._meta.clear(); ca._diag.clear()
    ca._catalogo.update(quando=0, dados={})
    yield estado
    ca._cache.clear(); ca._meta.clear(); ca._catalogo.update(quando=0, dados={})


def auto302(u):
    return httpx.Response(302, headers={"location": u})


def ok206():
    return httpx.Response(206, content=ZIP[:4], headers={"last-modified": "Fri, 11 Dec 2026 18:49:17 GMT"})


def rodar(coro):
    return asyncio.run(coro)


# ---- 200 e 206 ------------------------------------------------------------------------------------

def test_download_200(rede):
    rede["rotas"][padrao("2026-11")] = [lambda: httpx.Response(206, content=ZIP[:4]), lambda: httpx.Response(200, content=ZIP)]
    raw, _ = rodar(ca.download("2026-11"))
    assert raw == ZIP
    assert ca._meta["2026-11"]["origem"] == "padrao" and ca._meta["2026-11"]["retificacao"] == 0
    assert rede["esperas"] == []                       # sem falha, sem espera


def test_sonda_usa_range_de_4_bytes(rede):
    rede["rotas"][padrao("2026-11")] = [ok206]
    achado = rodar(ca.resolver("2026-11", []))
    assert achado["url"] == padrao("2026-11") and achado["publicado"].startswith("Fri, 11 Dec 2026")
    assert rede["chamadas"][-1][1] == "bytes=0-3"


# ---- auto-302 ---------------------------------------------------------------------------------------

def test_auto302_depois_200_usa_conexao_nova_e_backoff(rede):
    u = padrao("2026-10")
    rede["rotas"][u] = [lambda: auto302(u), lambda: auto302(u), ok206]
    log = []
    achado = rodar(ca.resolver("2026-10", log))
    assert achado and [e["motivo"] for e in log if e["modo"] == "sonda"] == ["auto302", "auto302", "ok"]
    assert len(rede["esperas"]) == 2 and all(0.3 <= e <= ca.ESPERA_MAX for e in rede["esperas"])
    assert rede["clientes"] >= 3                       # uma conexão nova por tentativa
    assert not any(c[0] not in (u, ca.PAGINA_OFICIAL, ca.API_DOWNLOADS) for c in rede["chamadas"])  # nunca seguiu o redirecionamento


def test_auto302_permanente_vira_404_semantico(rede):
    u = padrao("2026-09")
    rede["rotas"][u] = [lambda: auto302(u)]
    with pytest.raises(ca.HTTPException) as e:
        rodar(ca.download("2026-09"))
    assert e.value.status_code == 404 and "não localizada" in e.value.detail and ca.PAGINA_OFICIAL in e.value.detail
    sondas = [x for x in ca._diag["2026-09"] if x["modo"] == "sonda" and x["url"] == u]
    assert len(sondas) == ca.TENTATIVAS and all(x["motivo"] == "auto302" for x in sondas)
    assert rede["esperas"] == sorted(rede["esperas"]) or max(rede["esperas"]) <= ca.ESPERA_MAX


def test_redirecionamento_externo_nao_e_seguido(rede):
    u = padrao("2026-08")
    rede["rotas"][u] = [lambda: httpx.Response(302, headers={"location": "https://exemplo.com/x.zip"})]
    with pytest.raises(ca.HTTPException) as e:
        rodar(ca.download("2026-08"))
    assert e.value.status_code == 404
    assert all("exemplo.com" not in c[0] for c in rede["chamadas"])
    assert rede["esperas"] == []                       # redirecionamento externo não é transitório


def test_erro_de_rede_continua_503(rede):
    u = padrao("2026-07")

    def quebra():
        raise httpx.ConnectError("sem rota")
    rede["rotas"][u] = [quebra]
    with pytest.raises(ca.HTTPException) as e:
        rodar(ca.download("2026-07"))
    assert e.value.status_code == 503


# ---- conteúdo inválido ---------------------------------------------------------------------------------

def test_zip_invalido_503(rede):
    u = padrao("2026-06")
    rede["rotas"][u] = [lambda: httpx.Response(200, content=b"<html>bloqueado</html>")]
    with pytest.raises(ca.HTTPException) as e:
        rodar(ca.download("2026-06"))
    assert e.value.status_code == 503


def test_zip_acima_de_32_mib_413(rede):
    u = padrao("2026-05")
    grande = ZIP + b"\0" * (ca.MAX_BYTES + 1024)
    rede["rotas"][u] = [lambda: httpx.Response(206, content=ZIP[:4]), lambda: httpx.Response(200, content=grande)]
    with pytest.raises(ca.HTTPException) as e:
        rodar(ca.download("2026-05"))
    assert e.value.status_code == 413
    assert ca._cache == {}


# ---- catálogo e retificação ----------------------------------------------------------------------------

HTML = f"""<html><a href="{BASE}SINAPI-2026-09-formato-xlsx.zip">XLSX</a>
<a href="/Downloads/sinapi-relatorios-mensais/SINAPI-2026-09-formato-pdf.zip">PDF</a>
<a href="/Downloads/sinapi-relatorios-mensais/SINAPI-2026-09-retificacao-2-formato-xlsx.zip">retif</a>
<a href="/Downloads/sinapi-relatorios-mensais/SINAPI-2026-09-retificacao-formato-xlsx.zip">retif</a>
<a href="https://malicioso.example/Downloads/SINAPI-2026-09-formato-xlsx.zip">x</a>
<a href="/Downloads/outra/arquivo.zip">sem competência</a></html>"""


def test_parse_catalogo():
    cat = ca.parse_catalogo(HTML)
    assert list(cat) == ["2026-09"]
    nomes = [(e["formato"], e["retificacao"]) for e in cat["2026-09"]]
    assert nomes[0] == ("xlsx", 2) and ("pdf", 0) in nomes and ("xlsx", 1) in nomes
    assert all(e["url"].startswith(BASE) for e in cat["2026-09"])   # terceiros e itens sem competência ficam de fora


def test_parse_catalogo_json_do_sharepoint():
    j = json.dumps({"d": {"results": [{"ServerRelativeUrl": "/Downloads/sinapi-relatorios-mensais/SINAPI-2026-10-formato-xlsx.zip"}]}})
    assert "2026-10" in ca.parse_catalogo(j.replace("/", "\\/"))


def test_retificacao_dupla_prefere_a_mais_recente(rede):
    rede["rotas"][ca.PAGINA_OFICIAL] = [lambda: httpx.Response(200, content=HTML.encode())]
    r2 = f"{BASE}SINAPI-2026-09-retificacao-2-formato-xlsx.zip"
    rede["rotas"][r2] = [ok206, lambda: httpx.Response(200, content=ZIP)]
    raw, _ = rodar(ca.download("2026-09"))
    assert raw == ZIP and ca._meta["2026-09"] == dict(ca._meta["2026-09"], url=r2, retificacao=2, origem="catalogo")


def test_catalogo_com_nome_diferente_do_padrao(rede):
    real = f"{BASE}SINAPI-2026-08-referencia-formato-xlsx.zip"
    rede["rotas"][ca.PAGINA_OFICIAL] = [lambda: httpx.Response(200, content=f'<a href="{real}">x</a>'.encode())]
    rede["rotas"][real] = [ok206, lambda: httpx.Response(200, content=ZIP)]
    rodar(ca.download("2026-08"))
    assert ca._meta["2026-08"]["url"] == real
    assert not any(c[0] == padrao("2026-08") for c in rede["chamadas"])   # o padrão nem foi tentado


def test_pagina_oficial_em_auto302_nao_trava(rede):
    rede["rotas"][ca.PAGINA_OFICIAL] = [lambda: auto302(ca.PAGINA_OFICIAL)]
    rede["rotas"][padrao("2026-11")] = [ok206, lambda: httpx.Response(200, content=ZIP)]
    rodar(ca.download("2026-11"))
    assert ca._meta["2026-11"]["origem"] == "padrao"


# ---- rotas ---------------------------------------------------------------------------------------------------

def test_rota_ultima_pula_meses_sem_arquivo(rede, monkeypatch):
    from datetime import datetime, timezone
    monkeypatch.setattr(ca, "_hoje", lambda: datetime(2026, 12, 15, tzinfo=timezone.utc))
    for m in ("2026-12", "2026-11", "2026-10", "2026-09"):
        rede["rotas"][padrao(m)] = [lambda m=m: auto302(padrao(m))]
    rede["rotas"][padrao("2026-11")] = [ok206]
    r = TestClient(app).get("/api/sinapi/ultima")
    assert r.status_code == 200 and r.json()["competencia"] == "2026-11" and r.json()["origem"] == "padrao"
    assert r.json()["pico_rss_mb"] > 0


def test_rota_ultima_maximo_4_meses_e_404(rede, monkeypatch):
    from datetime import datetime, timezone
    monkeypatch.setattr(ca, "_hoje", lambda: datetime(2027, 2, 3, tzinfo=timezone.utc))
    r = TestClient(app).get("/api/sinapi/ultima")
    assert r.status_code == 404 and "2026-11" in r.json()["detail"] and "2027-02" in r.json()["detail"]
    consultados = {c[0] for c in rede["chamadas"] if c[0].endswith("formato-xlsx.zip")}
    assert consultados == {padrao(m) for m in ("2027-02", "2027-01", "2026-12", "2026-11")}


def test_api_expoe_retificacao_e_url_real(rede, monkeypatch):
    rede["rotas"][ca.PAGINA_OFICIAL] = [lambda: httpx.Response(200, content=HTML.encode())]
    r2 = f"{BASE}SINAPI-2026-09-retificacao-2-formato-xlsx.zip"
    rede["rotas"][r2] = [ok206, lambda: httpx.Response(200, content=ZIP)]
    monkeypatch.setattr(ca, "extract", lambda *a: [["1", "Ensaio", "M", "G", 10.0, None]])
    r = TestClient(app).get("/api/custos/caixa/referencias?competencia=2026-09&uf=PE&regime=SD")
    j = r.json()
    assert r.status_code == 200 and j["retificacao"] == 2 and j["url"] == r2 and j["origem"] == "catalogo"
    assert j["link_oficial"] == ca.PAGINA_OFICIAL


def test_api_404_chega_ao_cliente(rede):
    u = padrao("2026-03")
    rede["rotas"][u] = [lambda: auto302(u)]
    r = TestClient(app).get("/api/custos/caixa/referencias?competencia=2026-03&uf=PE&regime=SD")
    assert r.status_code == 404 and "upload manual" in r.json()["detail"] and int(r.headers["x-tentativas"]) >= ca.TENTATIVAS


def test_diagnostico_registra_tentativas(rede):
    u = padrao("2026-02")
    rede["rotas"][u] = [lambda: auto302(u), ok206]
    j = TestClient(app).get("/api/custos/caixa/diagnostico?competencia=2026-02").json()
    assert j["localizada"] and [t["motivo"] for t in j["tentativas"] if t["modo"] == "sonda"] == ["auto302", "ok"]


def test_comparar_um_zip_por_vez(rede, monkeypatch):
    a, b = {"2026-10": ZIP + b"a", "2026-11": ZIP + b"b"}["2026-10"], ZIP + b"b"
    for m, corpo in (("2026-10", a), ("2026-11", b)):
        rede["rotas"][padrao(m)] = [ok206, lambda c=corpo: httpx.Response(200, content=c)]
    tabelas = {
        "2026-10": [["1", "Concreto fck 25", "M3", "G", 100.0, None], ["2", "Tijolo", "UN", "G", 2.0, None],
                    ["3", "Sem preço", "UN", "G", None, None], ["9", "Só antes", "UN", "G", 5.0, None]],
        "2026-11": [["1", "Concreto fck 25", "M3", "G", 110.0, None], ["2", "Tijolo", "UN", "G", 1.9, None],
                    ["3", "Sem preço", "UN", "G", 4.0, None], ["8", "Só depois", "UN", "G", 5.0, None]],
    }
    abertos = []

    def falso(raw, month, uf, regime, kind):
        abertos.append((month, len(ca._cache)))
        return tabelas[month]
    monkeypatch.setattr(ca, "extract", falso)
    r = TestClient(app).get("/api/custos/caixa/comparar?de=2026-10&para=2026-11&uf=PE&regime=SD")
    j = r.json()
    assert r.status_code == 200 and [i["codigo"] for i in j["itens"]] == ["1", "2"]
    assert j["itens"][0] | {} == dict(j["itens"][0], variacao=10.0, variacao_pct=10.0)
    assert j["itens"][1]["variacao"] == -0.1 and j["itens"][1]["variacao_pct"] == -5.0
    assert j["sem_custo"] == 1                          # custo ausente não vira zero nem entra na variação
    assert j["so_em_de"] == 1 and j["so_em_para"] == 1
    assert all(n <= 1 for _, n in abertos)              # nunca dois ZIPs ao mesmo tempo no cache


def test_comparar_valida_entrada():
    c = TestClient(app)
    base = "/api/custos/caixa/comparar?uf=PE&regime=SD"
    assert c.get(base + "&de=2026-10&para=2026-10").status_code == 422
    assert c.get(base + "&de=2026-13&para=2026-10").status_code == 422
    assert c.get("/api/custos/caixa/comparar?de=2026-10&para=2026-11&uf=ZZ&regime=SD").status_code == 422


def test_parse_retificacao_com_sufixo_oficial():
    t = f'<a href="{BASE}SINAPI-2026-01-formato-xlsx_Retificacao02.zip">r</a><a href="{BASE}SINAPI-2026-01-formato-xlsx.zip">o</a>'
    e = ca.parse_catalogo(t)["2026-01"]
    assert [x["retificacao"] for x in e] == [2, 0]


def test_retificacao_especulativa_so_depois_do_padrao(rede):
    r = f"{BASE}SINAPI-2026-04-formato-xlsx_Retificacao02.zip"
    rede["rotas"][r] = [ok206, lambda: httpx.Response(200, content=ZIP)]
    rodar(ca.download("2026-04"))
    assert ca._meta["2026-04"]["retificacao"] == 2 and ca._meta["2026-04"]["origem"] == "especulativo"
    ordem = [c[0] for c in rede["chamadas"]]
    assert ordem.index(padrao("2026-04")) < ordem.index(r)


def test_catalogo_le_indice_sharepoint_com_retentativa(rede):
    """O índice JSON da CAIXA lista arquivos; o primeiro 302 é repetido e as retificações vêm ordenadas."""
    corpo = json.dumps({"value": [
        {"FileLeafRef": "SINAPI-2026-11-formato-xlsx.zip", "FileRef": "/Downloads/sinapi-relatorios-mensais/SINAPI-2026-11-formato-xlsx.zip"},
        {"FileLeafRef": "x", "FileRef": "/Downloads/sinapi-relatorios-mensais/SINAPI-2026-11-formato-xlsx_Retificacao01.zip"},
        {"FileLeafRef": "x", "FileRef": "/Outro/SINAPI-2026-11-formato-xlsx.zip"},
    ]})
    rede["rotas"][ca.API_DOWNLOADS] = [httpx.Response(302), httpx.Response(200, content=corpo.encode())]
    dados = asyncio.run(ca.catalogo([], forcar=True))
    assert [e["retificacao"] for e in dados["2026-11"]] == [1, 0]
    assert all(e["url"].startswith(BASE) for e in dados["2026-11"])
    assert len(rede["esperas"]) >= 1


def test_catalogo_segue_sem_indice(rede):
    """Se o índice só devolver 302, o catálogo fica vazio e nada quebra."""
    rede["rotas"][ca.API_DOWNLOADS] = [httpx.Response(302)]
    assert asyncio.run(ca.catalogo([], forcar=True)) == {}


# ---- cookie do desafio e índice paginado (medido em 15/12/2026) ----
def desafio(u, cookie="security=true; path=/"):
    return httpx.Response(302, headers={"location": u, "set-cookie": cookie})


def exige_cookie(u, resposta):
    """Rota que só responde depois de receber o cookie do desafio (como o edge da CAIXA)."""
    def r(req=None):
        return resposta
    return r


def test_302_com_cookie_e_repetido_uma_vez_e_resolve(rede, monkeypatch):
    u = padrao("2026-09")
    visto = []

    def handler(req):
        visto.append(req.headers.get("cookie"))
        return ok206() if req.headers.get("cookie") == "security=true" else desafio(u)

    monkeypatch.setattr(ca, "_transport", httpx.MockTransport(handler))
    log = []
    corpo, _ = asyncio.run(ca.com_retentativa(u, "sonda", log))
    assert corpo == ZIP[:4]
    assert visto == [None, "security=true"]
    assert len(log) == 1 and log[0]["cookie_desafio"] is True


def test_cookie_nao_e_reenviado_em_loop(rede, monkeypatch):
    """Se mesmo com o cookie o portal responde 302 (competência não publicada), são só 2 requisições por tentativa."""
    u = padrao("2026-12")
    n = []
    monkeypatch.setattr(ca, "_transport", httpx.MockTransport(lambda req: (n.append(1), desafio(u))[1]))
    corpo, _ = asyncio.run(ca.com_retentativa(u, "sonda", [], tentativas=2))
    assert corpo is None and len(n) == 4


def test_cookie_estranho_ou_de_outro_host_e_ignorado(rede, monkeypatch):
    for ck in ("a=b c; path=/", "x=" + "y" * 200, "=semnome"):
        u = padrao("2026-08")
        n = []
        monkeypatch.setattr(ca, "_transport", httpx.MockTransport(lambda req: (n.append(req.headers.get("cookie")), desafio(u, ck))[1]))
        asyncio.run(ca.tentar(u, "sonda"))
        assert n == [None], ck
    # host fora da CAIXA: não há repetição nem envio de cookie
    n = []
    monkeypatch.setattr(ca, "_transport", httpx.MockTransport(lambda req: (n.append(req.headers.get("cookie")), desafio("https://example.com/x.zip"))[1]))
    corpo, motivo, *_ = asyncio.run(ca.tentar("https://example.com/x.zip", "sonda"))
    assert corpo is None and n == [None]


def test_redirecionamento_para_outro_destino_nao_e_seguido(rede, monkeypatch):
    n = []
    monkeypatch.setattr(ca, "_transport", httpx.MockTransport(
        lambda req: (n.append(str(req.url)), httpx.Response(302, headers={"location": "https://evil.test/a.zip", "set-cookie": "security=true"}))[1]))
    corpo, motivo, *_ = asyncio.run(ca.tentar(padrao("2026-07"), "sonda"))
    assert motivo == "redirecionamento_externo" and n == [padrao("2026-07")]


def _pagina(itens, proxima=None):
    j = {"value": [{"FileLeafRef": i.rsplit("/", 1)[1], "FileRef": i, "Modified": "2026-11-11T12:00:00Z"} for i in itens]}
    if proxima:
        j["odata.nextLink"] = proxima
    return httpx.Response(200, content=json.dumps(j).encode())


def test_indice_paginado_segue_next_link_em_https(rede):
    p = "/Downloads/sinapi-relatorios-mensais/"
    pag2 = "https://www.caixa.gov.br/_api/web/lists/getbytitle('Downloads')/Items?%24skiptoken=p2"
    rede["rotas"][ca.API_DOWNLOADS] = [_pagina([p + "SINAPI-2026-10-formato-xlsx.zip"], pag2.replace("https", "http"))]
    rede["rotas"][pag2] = [_pagina([p + "SINAPI-2026-11-formato-xlsx.zip"])]
    dados = asyncio.run(ca.catalogo([], forcar=True))
    assert set(dados) == {"2026-10", "2026-11"}
    assert dados["2026-11"][0]["modificado"] == "2026-11-11T12:00:00Z"


def test_indice_nao_segue_next_link_de_outro_host_e_limita_paginas(rede):
    rede["rotas"][ca.API_DOWNLOADS] = [_pagina([], "https://evil.test/x")]
    assert asyncio.run(ca.catalogo([], forcar=True)) == {}
    ca._catalogo.update(quando=0, dados={})
    # laço infinito de páginas: pára em MAX_PAGINAS_INDICE
    rede["rotas"][ca.API_DOWNLOADS] = [_pagina([], ca.API_DOWNLOADS)]
    rede["chamadas"].clear()
    asyncio.run(ca.catalogo([], forcar=True))
    assert len([c for c in rede["chamadas"] if c[0] == ca.API_DOWNLOADS]) == ca.MAX_PAGINAS_INDICE


def test_indice_real_2026_01_so_com_retificacao(rede):
    """Recorte do índice real (15/12/2026): jan e fev/2026 existem só como Retificacao01."""
    caminho = "tests/fixtures/caixa_indice_2026-12-15.json"
    rede["rotas"][ca.API_DOWNLOADS] = [httpx.Response(200, content=open(caminho, "rb").read())]
    dados = asyncio.run(ca.catalogo([], forcar=True))
    assert [e["retificacao"] for e in dados["2026-01"]] == [1] and dados["2026-01"][0]["nome"].endswith("_Retificacao01.zip")
    assert [e["retificacao"] for e in dados["2026-02"]] == [1]
    assert dados["2026-09"][0]["retificacao"] == 0 and "2026-12" not in dados
    assert len(dados) == 26 and min(dados) == "2024-10" and max(dados) == "2026-11"


def test_candidatos_usam_nome_real_da_retificacao(rede):
    rede["rotas"][ca.API_DOWNLOADS] = [httpx.Response(200, content=open("tests/fixtures/caixa_indice_2026-12-15.json", "rb").read())]
    c = asyncio.run(ca.candidatos("2026-01", []))
    assert c[0]["origem"] == "catalogo" and c[0]["url"].endswith("2026-01-formato-xlsx_Retificacao01.zip")


def test_acesso_restrito_nao_e_mes_inexistente(rede):
    rede["rotas"][padrao("2026-11")] = [httpx.Response(403)]
    response = TestClient(app).get("/api/custos/caixa/referencias?competencia=2026-11&uf=PE&regime=SD&tipo=C")
    assert response.status_code == 503
    assert response.headers["x-fonte-restrita"] == "CAIXA"
    assert "restringiu" in response.json()["detail"]


def test_reserva_apenas_hash_conhecido(rede, monkeypatch, tmp_path):
    import hashlib
    from app import sinapi_reserva as reserva
    monkeypatch.setattr(reserva, "HASHES", {"2026-11": hashlib.sha256(ZIP).hexdigest()})
    monkeypatch.setattr(reserva, "BUILD", tmp_path)
    monkeypatch.setattr(reserva, "_FOLDER", type("Folder", (), {"name":str(tmp_path)}))
    assert not reserva.guardar("2026-11", b"divergente")
    assert not reserva.guardar("2026-10", ZIP)
    assert reserva.guardar("2026-11", ZIP)
    rede["rotas"][padrao("2026-11")] = [httpx.Response(403)]
    assert asyncio.run(ca.download("2026-11"))[0] == ZIP
    assert ca._meta["2026-11"]["origem"] == "reserva_verificada"
    (tmp_path/"2026-11").write_bytes(b"alterado")
    assert reserva.ler("2026-11") is None
