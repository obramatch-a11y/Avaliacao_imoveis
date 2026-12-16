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
    # AL tem reserva oficial. TO ainda não tem boletim.
    from app import cub_dados
    monkeypatch.setitem(cub_dados._cache, "dados", None)
    assert cl.get("/api/custos/cub?uf=TO").status_code == 503
    al = cl.get("/api/custos/cub?uf=AL&competencia=2026-11").json()
    assert al["arquivo_historico"] and al["projetos"]["R8-N"] == 2043.76
    reg = cl.get("/api/custos/log").json()["registros"]
    assert reg[0]["fonte"] == "CUB" and reg[0]["ok"] is False


def test_cub_boletim_oficial_todos_os_projetos(monkeypatch):
    from fastapi.testclient import TestClient
    from app import main, cub
    txt = ("correspondentes ao mês de Outubro/2026. R-1-B 2.065,08 R-1-N 2.390,78 R-1-A 2.957,51 PP-4-B 1.871,87 PP-4-N 2.320,73 "
           "R-8-B 1.767,11 R-8-N 1.945,88 R-8-A 2.403,32 R-16-N 1.894,91 R-16-A 2.472,10 PIS 1.395,51 CAL-8-N 2.290,67 CAL-8-A 2.469,92 "
           "CSL-8-N 1.929,73 CSL-8-A 2.137,04 CSL-16-N 2.576,35 CSL-16-A 2.843,97 RP1Q 1.906,89 GI 1.066,36")
    t = cub.ler_tabela(txt)
    assert len(t) == 19 and t["R1-N"] == 2390.78 and t["R8-A"] == 2403.32 and t["R16-N"] == 1894.91 and t["GI"] == 1066.36
    assert cub.ler_mes(txt) == "2026-10"
    main._CACHE_CUB.clear()
    monkeypatch.setattr(cub, "pdf_texto", lambda b: txt)

    class R:
        def __init__(self, url):
            self.status_code = 200 if url.endswith("/98/cubSemDeson") else 404
            self.content = b"%PDF-1.4"

    class C:
        def __init__(self, **k): pass
        async def __aenter__(self): return self
        async def __aexit__(self, *a): pass
        async def get(self, url, **k): return R(url)

    monkeypatch.setattr(main.httpx, "AsyncClient", C)
    j = TestClient(main.app).get("/api/custos/cub?uf=PE").json()
    assert j["mes"] == "2026-10" and j["projetos"]["R1-A"] == 2957.51 and "/98/" in j["url"]

def test_prompt_ia_custos_nao_sugere_valores():
    from app import ia
    for t in ("custos_ajuda", "custos_relatorio"):
        p = ia.montar_prompt_texto(t, {"evolutivo_resultado": {"valor": 1000}})
        assert "NÃO sugira valores de mercado" in p or "Não invente números" in p
        assert "grau de fundamentação" in p


def test_cbic_confere_sinduscon_e_tabela(monkeypatch):
    import asyncio
    from app import cub
    pag = "<input type='hidden' name='csrfmiddlewaretoken' value='tk1' /><select id=\"sinduscon\" name=\"sinduscon\"><option value=\"8\">Sinduscon-DF</option></select>"
    txt_ok = "Sinduscon-DF Outubro/2026 R-1-B 2.065,08 R-1-N 2.390,78 R-1-A 2.957,51 PP-4-B 1.871,87 PP-4-N 2.320,73 R-8-B 1.767,11 R-8-N 1.945,88 R-8-A 2.403,32 R-16-A 2.472,10"
    vistos = []

    class R:
        def __init__(self, c, t=""): self.content, self.text = c, t

    class C:
        async def get(self, url, **k): return R(b"", pag)
        async def post(self, url, data=None, **k):
            vistos.append(data["mes"])
            return R(b"%PDF" if len(vistos) == 2 else b"<html>", "Erro: Relatório ainda não foi publicado")

    monkeypatch.setattr(cub, "pdf_texto", lambda b: txt_ok)
    r = asyncio.run(cub._cbic(C(), "DF", lambda d: None))
    assert r["projetos"]["R1-N"] == 2390.78 and r["sinduscon"] == "Sinduscon-DF" and len(vistos) == 2
    monkeypatch.setattr(cub, "pdf_texto", lambda b: txt_ok.replace("DF", "MT"))
    vistos.clear()
    assert asyncio.run(cub._cbic(C(), "DF", lambda d: None)) is None  # PDF de outro Sinduscon é rejeitado


def test_paggo_tabela_html():
    from app.cub import ler_tabelas_html
    h = ("<h2>Tabela completa de outubro de 2026</h2><table><tr><th>Projeto padrão</th><th>Baixo</th><th>Normal</th><th>Alto</th></tr>"
         "<tr><td>R-1</td><td>2.057,99<br><small>0,1%</small></td><td>2.355,79</td><td>3.227,77</td></tr><tr><td>PP-4</td><td>1.897,98</td><td>2.262,52</td><td>–</td></tr>"
         "<tr><td>R-8</td><td>1.810,17</td><td>2.037,34</td><td>2.596,00</td></tr><tr><td>R-16</td><td>–</td><td>1.989,28</td><td>2.581,72</td></tr><tr><td>PIS</td><td>1.379,53</td><td>–</td><td>–</td></tr></table>"
         "<table><tr><th>Projeto</th><th>Normal</th><th>Alto</th></tr><tr><td>CSL-8</td><td>1.988,56</td><td>2.220,59</td></tr><tr><td>GI</td><td>1.164,02</td></tr></table>"
         "<table><tr><th>Projeto</th><th>Baixo</th><th>Normal</th><th>Alto</th></tr><tr><td>R-1</td><td>1.960,27</td><td>2.322,94</td><td>3.079,63</td></tr></table>")
    t = ler_tabelas_html(h)
    assert t["R1-N"] == 2355.79 and t["R16-N"] == 1989.28 and t["R8-A"] == 2596.00 and t["PIS"] == 1379.53 and t["CSL8-A"] == 2220.59 and t["GI"] == 1164.02 and "PP4-A" not in t


def test_paggo_json_embutido():
    from app.cub import ler_json_paggo, PROJETOS
    cods = {"R1_B": 2057.99, "R1_N": 2355.79, "R1_A": 3227.77, "PP4_B": 1897.98, "PP4_N": 2262.52, "R8_B": 1810.17, "R8_N": 2037.34, "R8_A": 2596, "R16_N": 1989.28,
            "R16_A": 2581.72, "PIS": 1379.53, "CAL8_N": 2357.9, "CAL8_A": 2574.68, "CSL8_N": 1988.56, "CSL8_A": 2220.59, "CSL16_N": 2661.05, "CSL16_A": 2966.09, "RP1Q": 2060.17, "GI": 1164.02}
    corpo = ",".join(f'\\\\"{k}\\\\":{{\\\\"valor\\\\":{v},\\\\"var_mes\\\\":0.1}}' for k, v in cods.items())
    html = '<script>self.__next_f.push([1,"{\\\\"onerado\\\\":{\\\\"padroes\\\\":{' + corpo + '}},\\\\"desonerado\\\\":{\\\\"padroes\\\\":{\\\\"R1_N\\\\":{\\\\"valor\\\\":1.0}}}"])</script>'
    t = ler_json_paggo(html)
    assert len(t) == len(PROJETOS) and t["R1-N"] == 2355.79 and t["GI"] == 1164.02 and t["CAL8-A"] == 2574.68


def test_evolutivo_area_relativa_condominio():
    cfg = {"terreno": {"area": 1000, "valor_unitario": 500, "justificativa": "x", "fracao_ideal_pct": 2},
           "benfeitorias": [{"area": 80, "area_comum": 20, "coef_equiv": 0.5, "custo_unitario": 2000, "justificativa": "x", "residual_pct": 0, "idade": 0, "vida_util": 50, "estado": "a"}],
           "comercializacao": {"valor": 1, "justificativa": "x"}}
    r = evolutivo(cfg)
    assert r["terreno_inteiro"] == 500000 and r["terreno"] == 10000 and r["area_relativa_terreno"] == 20
    b = r["benfeitorias"][0]
    assert b["area_equivalente"] == 50 and b["custo_novo"] == 100000
    cfg["terreno"]["fracao_ideal_pct"] = 120
    with pytest.raises(ValueError):
        evolutivo(cfg)
    cfg["terreno"]["fracao_ideal_pct"] = None
    cfg["benfeitorias"][0]["coef_equiv"] = 0
    with pytest.raises(ValueError):
        evolutivo(cfg)


def test_rotulo_sem_sufixo_nao_e_deduzido_pelo_preco():
    """Antes, R-8 solto era atribuído a B/N/A pela ordem dos preços. Agora fica fora e é avisado."""
    from app import cub
    ni = []
    t = cub.ler_tabela("R-8 1.000,00 R-8 1.500,00 R-8 2.000,00 GI 1.200,00 R-1-N 2.390,78", nao_identificados=ni)
    assert t == {"R1-N": 2390.78, "GI": 1200.0} and ni == ["R8"]
