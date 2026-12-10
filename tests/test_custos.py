import pytest
from app.custos import ross, ross_heidecke, evolutivo, involutivo, HEIDECKE

# Pontos conferidos na tabela de Ross-Heidecke (Moreira; Fiker, 5.2.3), em % do custo depreciável
TAB = [  # (idade %, estado, valor %)
    (10, "a", 5.50), (10, "c", 7.88), (10, "d", 13.2), (10, "e", 22.6), (10, "f", 36.9), (10, "g", 55.2), (10, "h", 76.6),
    (20, "c", 14.2), (20, "d", 19.1), (2, "c", 3.51), (2, "e", 18.9), (2, "g", 53.1),
]


@pytest.mark.parametrize("pct,estado,esp", TAB)
def test_tabela_ross_heidecke(pct, estado, esp):
    assert ross_heidecke(pct, 100, estado) * 100 == pytest.approx(esp, abs=0.06)


def test_limites():
    assert ross(0, 50) == 0 and ross(50, 50) == 1 and ross(99, 50) == 1
    assert ross_heidecke(50, 50, "a") == 1.0 and ross_heidecke(0, 50, "i") == 1.0
    assert HEIDECKE["a"][1] == 0.0


def bens(**k):
    b = {"descricao": "casa", "area": 100, "custo_unitario": 2000, "residual_pct": 20, "idade": 20, "vida_util": 40, "estado": "e", "justificativa": "CUB mês X"}
    b.update(k)
    return b


def test_exemplo_do_livro_dantas():
    # CN 100.000, residual 20%, 20 de 40 anos, reparos simples → d = 0,375 + 0,625·0,181
    r = evolutivo({"terreno": {"valor": 0, "justificativa": "x"}, "benfeitorias": [bens(area=1, custo_unitario=100000)], "comercializacao": {"valor": 1, "justificativa": "x"}})
    b = r["benfeitorias"][0]
    assert b["coef_depreciacao"] == pytest.approx(0.375 + 0.625 * 0.181)
    assert b["depreciacao"] == pytest.approx(0.488125 * 80000)
    assert r["valor"] == pytest.approx(100000 - 0.488125 * 80000)


def test_evolutivo_soma_e_fator():
    r = evolutivo({"terreno": {"area": 300, "valor_unitario": 1000, "justificativa": "comparativo"}, "benfeitorias": [bens()], "comercializacao": {"valor": 1.1, "justificativa": "mercado aquecido"}})
    assert r["terreno"] == 300000 and r["valor"] == pytest.approx((300000 + r["custo_reedicao_total"]) * 1.1)
    assert r["participacao"]["terreno"] + r["participacao"]["benfeitorias"] == pytest.approx(1)


@pytest.mark.parametrize("mut,msg", [
    (lambda c: c["comercializacao"].pop("justificativa"), "justificativa"),
    (lambda c: c["benfeitorias"][0].pop("residual_pct"), "residual"),
    (lambda c: c["benfeitorias"][0].pop("estado"), "estado"),
    (lambda c: c["terreno"].pop("justificativa"), "justificativa"),
    (lambda c: c.__setitem__("benfeitorias", []), "benfeitoria"),
])
def test_evolutivo_exige_dados(mut, msg):
    c = {"terreno": {"valor": 1, "justificativa": "x"}, "benfeitorias": [bens()], "comercializacao": {"valor": 1, "justificativa": "x"}}
    mut(c)
    with pytest.raises(ValueError, match=msg):
        evolutivo(c)


INV = dict(area_vendavel=2000, preco_venda_m2=8000, area_construida=2600, custo_m2=3000, outras_despesas_pct=10, despesas_venda_pct=8,
           lucro_pct=15, prazo_obra_meses=24, prazo_receb_meses=30, taxa_mensal_pct=1, aquisicao_pct=4, justificativa_projeto="projeto-padrão local", area_terreno=1500)


def test_involutivo_conta():
    r = involutivo(INV)
    vgv = 2000 * 8000
    vp_r = vgv * 0.92 / 1.01 ** 30
    vp_c = 2600 * 3000 * 1.10 / 1.01 ** 24
    esp = (vp_r - vp_c - 0.15 * vgv) / 1.04
    assert r["valor_terreno"] == pytest.approx(esp) and r["viavel"] is (esp > 0)
    assert r["valor_m2_terreno"] == pytest.approx(esp / 1500)


def test_involutivo_sensibilidade_monotona():
    g = involutivo(INV)["sensibilidade"]["terreno"]
    assert g[2][2] == pytest.approx(involutivo(INV)["valor_terreno"])
    assert g[2][4] > g[2][2] > g[2][0]  # preço maior → terreno maior
    assert g[0][2] > g[2][2] > g[4][2]  # custo maior → terreno menor


def test_involutivo_inviavel_e_validacoes():
    r = involutivo({**INV, "preco_venda_m2": 3000})
    assert r["viavel"] is False and "alerta" in r
    d = dict(INV); d.pop("lucro_pct")
    with pytest.raises(ValueError, match="lucro"):
        involutivo(d)
    with pytest.raises(ValueError, match="justificativa"):
        involutivo({**INV, "justificativa_projeto": ""})


def test_endpoints():
    from fastapi.testclient import TestClient
    import app.main as M
    c = TestClient(M.app)
    assert len(c.get("/api/custos/estados").json()["estados"]) == 9
    r = c.post("/api/custos/involutivo", json=INV)
    assert r.status_code == 200 and "sensibilidade" in r.json()
    r = c.post("/api/custos/evolutivo", json={"terreno": {"valor": 1}, "benfeitorias": [bens()], "comercializacao": {"valor": 1, "justificativa": "x"}})
    assert r.status_code == 422 and "justificativa" in r.json()["erro"]


def test_sinapi_ibge_endpoint(monkeypatch):
    from fastapi.testclient import TestClient
    from app import main
    main._CACHE_SINAPI.clear()

    class R:
        def raise_for_status(self): pass
        def json(self): return [{"V": "Valor"}, {"V": "1789.90", "D3C": "202608"}, {"V": "1799.75", "D3C": "202610"}]

    class C:
        async def __aenter__(self): return self
        async def __aexit__(self, *a): pass
        async def get(self, url): return R()

    monkeypatch.setattr(main.httpx, "AsyncClient", lambda **k: C())
    cl = TestClient(main.app)
    j = cl.get("/api/custos/sinapi?uf=pe").json()
    assert j["meses"][-1]["valor"] == 1799.75 and j["meses"][-1]["mes"] == "2026-10"
    assert cl.get("/api/custos/sinapi?uf=XX").status_code == 422


def test_log_custos_registra_falha_cub(monkeypatch):
    from fastapi.testclient import TestClient
    from app import main
    main._LOG_CUSTOS.clear()

    class C:
        def __init__(self, **k): pass
        async def __aenter__(self): return self
        async def __aexit__(self, *a): pass
        async def get(self, url): raise main.httpx.ConnectError("x")

    monkeypatch.setattr(main.httpx, "AsyncClient", C)
    cl = TestClient(main.app)
    assert cl.get("/api/custos/cub?uf=AL").status_code == 503
    reg = cl.get("/api/custos/log").json()["registros"]
    assert reg[0]["fonte"] == "CUB" and reg[0]["ok"] is False


def test_parse_cub_tabela_e_endpoint(monkeypatch):
    from fastapi.testclient import TestClient
    from app import main
    html = "<table><tr><td>Out/26</td><td>2.251,90</td><td>0,52%</td></tr><tr><td>Set/26</td><td>2.240,23</td></tr><tr><td>Set/26</td><td>2.240,23</td></tr></table>"
    m = main._parse_cub_tabela(html)
    assert [x["mes"] for x in m] == ["2026-09", "2026-10"] and m[-1]["valor"] == 2251.90
    main._CACHE_CUB.clear()

    class R:
        status_code = 200
        text = html

    class C:
        def __init__(self, **k): pass
        async def __aenter__(self): return self
        async def __aexit__(self, *a): pass
        async def get(self, url): return R()

    monkeypatch.setattr(main.httpx, "AsyncClient", C)
    j = TestClient(main.app).get("/api/custos/cub?uf=pe").json()
    assert j["meses"][-1]["valor"] == 2251.90 and "não oficial" in j["fonte"]


def test_prompt_ia_custos_nao_sugere_valores():
    from app import ia
    for t in ("custos_ajuda", "custos_relatorio"):
        p = ia.montar_prompt_texto(t, {"evolutivo_resultado": {"valor": 1000}})
        assert "NÃO sugira valores de mercado" in p or "Não invente números" in p
        assert "grau de fundamentação" in p
