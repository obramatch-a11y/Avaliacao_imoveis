"""P02 · leitor por coluna (coordenadas do PDF), HTML, XLSX, interface de adaptador e registro das 27 UFs.
Os PDFs são sintéticos (reportlab, só em requirements-dev.txt): reproduzem o layout "PADRÃO BAIXO | NORMAL | ALTO"
visto em boletins de Sinduscons, mas não são documentos oficiais."""
import asyncio
import io
import re
import zipfile

import httpx
import pytest

from app import cub, cub_adaptadores as ad

reportlab = pytest.importorskip("reportlab")
from reportlab.pdfgen import canvas  # noqa: E402

COLS = {"BAIXO": 100, "NORMAL": 260, "ALTO": 420}


def pdf(celulas, cabecalho=("Sinduscon-PB", "CUB/m2 NBR 12.721 Novembro/2026 sem desoneração")):
    """celulas: [(texto, x, y)]. Cada célula é um fragmento independente, como numa tabela de PDF."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=(595, 842))
    c.setFont("Helvetica", 9)
    for i, t in enumerate(cabecalho):
        c.drawString(40, 800 - 14 * i, t)
    for t, x, y in celulas:
        c.drawString(x, y, t)
    c.save()
    return buf.getvalue()


def brl(v):
    return f"{v:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".")


def tabela(valores, y0=700, cab=COLS, ordem=None):
    """valores {(rotulo, col): preço}. Cabeçalho em y0, linhas abaixo; ordem de desenho embaralhável."""
    cel = [(f"PADRÃO {n}", x, y0) for n, x in cab.items()]
    linhas = {}
    for (rot, col), v in valores.items():
        linhas.setdefault(rot, []).append((col, v))
    itens = []
    for i, (rot, cols) in enumerate(linhas.items()):
        y = y0 - 20 * (i + 1)
        for col, v in cols:
            x = cab[col]
            itens += [(rot, x - 30, y), (brl(v), x + 5, y), ("0,10%", x + 60, y)]
    if ordem:
        itens = [itens[i] for i in ordem(len(itens))]
    return cel + itens


# ---- leitor por coluna -------------------------------------------------------------------------------------------

def test_padrao_vem_da_coluna_e_nao_da_ordem_dos_precos():
    # R-8: BAIXO é o MAIOR preço e ALTO o menor. Quem ordenasse por preço trocaria os padrões.
    v = {("R-8", "BAIXO"): 2403.32, ("R-8", "NORMAL"): 1945.88, ("R-8", "ALTO"): 1767.11}
    L = ad.interpretar_pdf(pdf(tabela(v)))
    assert L.projetos == {"R8-B": 2403.32, "R8-N": 1945.88, "R8-A": 1767.11}
    assert L.nao_identificados == []


def test_ordem_de_desenho_embaralhada_nao_importa():
    v = {("R-1", "BAIXO"): 2065.08, ("R-1", "NORMAL"): 2390.78, ("R-1", "ALTO"): 2957.51, ("PP-4", "BAIXO"): 1871.87,
         ("PP-4", "NORMAL"): 2320.73, ("PIS", "NORMAL"): 1395.51}
    L = ad.interpretar_pdf(pdf(tabela(v, ordem=lambda n: list(range(n))[::-1])))
    assert L.projetos == {"R1-B": 2065.08, "R1-N": 2390.78, "R1-A": 2957.51, "PP4-B": 1871.87, "PP4-N": 2320.73, "PIS": 1395.51}
    assert L.paginas["R1-N"] == 1


def test_blocos_com_cabecalhos_proprios_residencial_e_comercial():
    res = tabela({("R-16", "NORMAL"): 1894.91, ("R-16", "ALTO"): 2472.10}, y0=700, cab={"NORMAL": 260, "ALTO": 420})
    com = tabela({("CAL-8", "NORMAL"): 2290.67, ("CAL-8", "ALTO"): 2469.92}, y0=500, cab={"NORMAL": 260, "ALTO": 420})
    L = ad.interpretar_pdf(pdf(res + com))
    assert L.projetos == {"R16-N": 1894.91, "R16-A": 2472.10, "CAL8-N": 2290.67, "CAL8-A": 2469.92}


def test_sem_cabecalho_de_coluna_fica_nao_identificado():
    cel = [("R-8", 70, 650), ("1.767,11", 105, 650), ("R-8", 230, 650), ("1.945,88", 265, 650)]
    L = ad.interpretar_pdf(pdf(cel))
    assert L.projetos == {} and L.nao_identificados == ["R8"]


def test_valor_fora_de_coluna_reconhecida_e_recusado():
    cel = [("PADRÃO BAIXO", 100, 700), ("PADRÃO NORMAL", 260, 700), ("R-8", 70, 680), ("2.000,00", 560, 680)]
    L = ad.interpretar_pdf(pdf(cel))
    assert not any(k.startswith("R8") for k in L.projetos) and "R8" in L.nao_identificados


def test_padrao_invalido_para_o_projeto_e_recusado():
    # PP-4 só existe em B e N: um valor sob a coluna ALTO não pode virar PP4-A
    L = ad.interpretar_pdf(pdf(tabela({("PP-4", "BAIXO"): 1871.87, ("PP-4", "ALTO"): 2900.00, ("R-1", "NORMAL"): 2390.78})))
    assert "PP4-A" not in L.projetos and L.projetos["PP4-B"] == 1871.87 and "PP4" not in L.nao_identificados


def test_texto_rotulado_explicito_e_nao_identificados():
    L = ad.ler_texto_rotulado("R-8-N 1.945,88 R-1 2.390,78 GI 1.066,36 R-16-A 2.472,10")
    assert L.projetos == {"R8-N": 1945.88, "GI": 1066.36, "R16-A": 2472.10} and L.nao_identificados == ["R1"]


def test_pdf_ilegivel_nao_derruba_a_leitura_textual():
    L = ad.interpretar_pdf(b"%PDF-1.4 quebrado", "R-8-N 1.945,88")
    assert L.projetos == {"R8-N": 1945.88} and any("indisponível" in a for a in L.avisos)


# ---- HTML e XLSX ------------------------------------------------------------------------------------------------------

def test_html_por_cabecalho_de_coluna():
    h = """<table><tr><th>Projeto</th><th>Padrão Baixo</th><th>Padrão Normal</th><th>Padrão Alto</th></tr>
    <tr><td>R-8</td><td>1.767,11</td><td>1.945,88</td><td>2.403,32</td></tr>
    <tr><td>PP-4</td><td>1.871,87</td><td>2.320,73</td><td>2.999,99</td></tr>
    <tr><td>GI</td><td></td><td>1.066,36</td><td></td></tr></table>"""
    L = ad.interpretar_html(h)
    assert L.projetos == {"R8-B": 1767.11, "R8-N": 1945.88, "R8-A": 2403.32, "PP4-B": 1871.87, "PP4-N": 2320.73, "GI": 1066.36}
    assert "PP4-A" not in L.projetos


def xlsx(linhas):
    """linhas: [[(coluna, valor)]]. Textos vão para sharedStrings, números ficam como <v>."""
    ss, rows = [], []
    for n, cels in enumerate(linhas, 1):
        cs = []
        for col, v in cels:
            if isinstance(v, str):
                ss.append(v)
                cs.append(f'<c r="{col}{n}" t="s"><v>{len(ss) - 1}</v></c>')
            else:
                cs.append(f'<c r="{col}{n}"><v>{v}</v></c>')
        rows.append(f'<row r="{n}">{"".join(cs)}</row>')
    b = io.BytesIO()
    with zipfile.ZipFile(b, "w") as z:
        z.writestr("xl/worksheets/sheet1.xml", f'<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>{"".join(rows)}</sheetData></worksheet>')
        z.writestr("xl/sharedStrings.xml", '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + "".join(f"<si><t>{s}</t></si>" for s in ss) + "</sst>")
    return b.getvalue()


def test_xlsx_por_cabecalho_de_coluna():
    dados = xlsx([[("A", "Projeto"), ("B", "BAIXO"), ("C", "NORMAL"), ("D", "ALTO")],
                  [("A", "R-8"), ("B", 1767.11), ("C", 1945.88), ("D", 2403.32)],
                  [("A", "PIS"), ("C", 1395.51)]])
    assert ad.interpretar_xlsx(dados).projetos == {"R8-B": 1767.11, "R8-N": 1945.88, "R8-A": 2403.32, "PIS": 1395.51}


def test_xlsx_com_dtd_e_recusado():
    b = io.BytesIO()
    with zipfile.ZipFile(b, "w") as z:
        z.writestr("xl/worksheets/sheet1.xml", '<!DOCTYPE x [<!ENTITY a "b">]><worksheet><sheetData/></worksheet>')
    with pytest.raises(Exception):
        ad.interpretar_xlsx(b.getvalue()).projetos["x"]


# ---- interface de adaptador ---------------------------------------------------------------------------------------------

def boletim_pb():
    v = {("R-8", "BAIXO"): 1767.11, ("R-8", "NORMAL"): 1945.88, ("R-8", "ALTO"): 2403.32, ("GI", "NORMAL"): 1066.36}
    return pdf(tabela(v))


def test_adaptador_buscar_ponta_a_ponta():
    corpo = boletim_pb()
    visto = []

    def h(req):
        visto.append(str(req.url))
        return httpx.Response(200, content=corpo)

    a = ad.AdaptadorPorModelo("PB", "Sinduscon-PB", "https://exemplo.test", "https://exemplo.test/cub/{ano}-{mes}.pdf")
    async def go():
        async with httpx.AsyncClient(transport=httpx.MockTransport(h)) as c:
            return await a.buscar("PB", "2026-11", c)
    b = asyncio.run(go())
    assert visto == ["https://exemplo.test/cub/2026-11.pdf"]
    assert b.uf == "PB" and b.competencia == "2026-11" and b.regime == "Sem desoneração"
    assert b.projetos == {"R8-B": 1767.11, "R8-N": 1945.88, "R8-A": 2403.32, "GI": 1066.36}
    import hashlib
    assert b.sha256 == hashlib.sha256(corpo).hexdigest() and b.dict()["mes"] == "2026-11"


@pytest.mark.parametrize("ano_mes,cabecalho,erro", [
    ("2026-10", ("Sinduscon-PB", "CUB/m2 NBR 12.721 Novembro/2026 sem desoneração"), "Competência"),
    ("2026-11", ("Sinduscon-CE", "CUB/m2 NBR 12.721 Novembro/2026 sem desoneração"), "Entidade"),
    ("2026-11", ("Sinduscon-PB", "CUB/m2 NBR 12.721 Novembro/2026 desonerado"), "desonerado"),
])
def test_adaptador_recusa_documento_errado(ano_mes, cabecalho, erro):
    v = {("R-8", "NORMAL"): 1945.88, ("R-8", "ALTO"): 2403.32}
    a = ad.AdaptadorPorModelo("PB", "Sinduscon-PB", "", "https://exemplo.test/x.pdf")
    with pytest.raises(ValueError, match=erro):
        a.interpretar(pdf(tabela(v), cabecalho), ano_mes)


def test_adaptador_http_e_uf_e_competencia():
    a = ad.AdaptadorPorModelo("PB", "Sinduscon-PB", "", "https://exemplo.test/{ano}-{mes}.pdf")

    async def go(uf, comp, status=200):
        async with httpx.AsyncClient(transport=httpx.MockTransport(lambda r: httpx.Response(status, content=b"x"))) as c:
            return await a.buscar(uf, comp, c)
    with pytest.raises(LookupError):
        asyncio.run(go("PB", "2026-11", 404))
    with pytest.raises(ValueError):
        asyncio.run(go("CE", "2026-11"))
    with pytest.raises(ValueError):
        asyncio.run(go("PB", "2026-13"))


# ---- registro das 27 UFs -------------------------------------------------------------------------------------------------

def test_registro_e_status_das_27_ufs():
    st = ad.status_ufs()
    assert [l["uf"] for l in st] == ad.UFS and len(st) == 27
    assert {l["uf"] for l in st if l["adaptador"]} == set(ad.REGISTRO) == cub.CBIC_UFS | {"SP", "CE", "AL", "AP", "RS", "MS", "TO"}
    assert all(not l["testado"] for l in st)            # ninguém é "testado" sem fixture real
    with pytest.raises(ValueError):
        ad.registrar(ad.AdaptadorPorModelo("XX", "x", "", ""))


def test_validacao_cub_lista_as_27_ufs():
    from pathlib import Path
    md = (Path(__file__).resolve().parent.parent / "VALIDACAO_CUB.md").read_text(encoding="utf-8")
    for uf in ad.UFS:
        assert f"|{uf}|" in md, uf


# ---- estrutura do boletim do Sinduscon-PR (3 blocos) -------------------------------------------------------------------
# Valores transcritos de uma leitura secundária (WebFetch) do boletim de nov/2026 DESONERADO, só para exercitar o
# LAYOUT: PP-4 sem Alto, R-16 sem Baixo, PIS sob a coluna Baixo, RP1Q e GI de valor único, comerciais com 2 colunas.
PR_RES = {("R-1", "BAIXO"): 2603.68, ("R-1", "NORMAL"): 3260.39, ("R-1", "ALTO"): 3998.76,
          ("PP-4", "BAIXO"): 2400.58, ("PP-4", "NORMAL"): 3055.68,
          ("R-8", "BAIXO"): 2272.01, ("R-8", "NORMAL"): 2658.52, ("R-8", "ALTO"): 3244.13,
          ("R-16", "NORMAL"): 2579.47, ("R-16", "ALTO"): 3294.28, ("PIS", "BAIXO"): 1827.43}
PR_COM = {("CAL-8", "NORMAL"): 3015.24, ("CAL-8", "ALTO"): 3248.79, ("CSL-8", "NORMAL"): 2591.72, ("CSL-8", "ALTO"): 2884.74,
          ("CSL-16", "NORMAL"): 3467.92, ("CSL-16", "ALTO"): 3857.24}


def test_estrutura_do_boletim_pr_tres_blocos():
    celulas = (tabela(PR_RES, y0=700) + tabela(PR_COM, y0=520, cab={"NORMAL": 260, "ALTO": 420})
               + [("RP1Q", 70, 380), ("2.812,56", 105, 380), ("0,43%", 160, 380), ("GI", 70, 360), ("1.432,23", 105, 360)])
    L = ad.interpretar_pdf(pdf(celulas))
    assert L.projetos == {
        "R1-B": 2603.68, "R1-N": 3260.39, "R1-A": 3998.76, "PP4-B": 2400.58, "PP4-N": 3055.68,
        "R8-B": 2272.01, "R8-N": 2658.52, "R8-A": 3244.13, "R16-N": 2579.47, "R16-A": 3294.28, "PIS": 1827.43,
        "CAL8-N": 3015.24, "CAL8-A": 3248.79, "CSL8-N": 2591.72, "CSL8-A": 2884.74,
        "CSL16-N": 3467.92, "CSL16-A": 3857.24, "RP1Q": 2812.56, "GI": 1432.23}
    assert L.nao_identificados == [] and len(L.projetos) == 19


def test_r16_sem_baixo_nao_vira_baixo_nem_normal_por_ordem():
    """R-16 tem dois valores sob um cabeçalho de 3 colunas. Pela ordem dos valores seriam BAIXO e NORMAL (errado)."""
    L = ad.interpretar_pdf(pdf(tabela({("R-16", "NORMAL"): 2579.47, ("R-16", "ALTO"): 3294.28, ("R-1", "BAIXO"): 2603.68,
                                       ("R-1", "NORMAL"): 3260.39, ("R-1", "ALTO"): 3998.76})))
    assert L.projetos["R16-N"] == 2579.47 and L.projetos["R16-A"] == 3294.28 and "R16-B" not in L.projetos


# ---- adaptador por página de listagem ----------------------------------------------------------------------------------

BA_HTML = """<a href="https://sinduscon-ba.com.br/wp-content/uploads/2026/12/CUB-Nov-2026.pdf">CUB Novembro 2026</a>
<a href="https://sinduscon-ba.com.br/wp-content/uploads/2026/12/CUB-Nov-2026_Desonerado.pdf">CUB Desonerado</a>
<a href="https://sinduscon-ba.com.br/wp-content/uploads/2026/12/Composicao-CUB-Nov-2026.pdf">Composição</a>
<a href="https://sinduscon-ba.com.br/wp-content/uploads/2026/11/CUB-Out-2026.pdf">CUB Outubro</a>"""
PR_HTML = """<a href="https://sindusconpr.com.br/wp-content/uploads/2026/11/2026-10-Tabela-CUB.pdf">Out</a>
<a href="https://sindusconpr.com.br/wp-content/uploads/2026/11/2026-10-Tabela-CUB-desonerado.pdf">Out des</a>
<a href="https://sindusconpr.com.br/wp-content/uploads/2026/09/2026-8-Tabela-CUB-m2.pdf">Ago</a>
<a href="http://sindusconpr.com.br/wp-content/uploads/2026/09/2026-9-Tabela-CUB.pdf">inseguro http</a>"""


def localizar(uf, html, comp):
    a = ad.REGISTRO[uf]

    async def go():
        async with httpx.AsyncClient(transport=httpx.MockTransport(lambda r: httpx.Response(200, text=html))) as c:
            return await a.localizar(c, comp)
    return asyncio.run(go())


@pytest.mark.parametrize("uf,html,comp,esperado", [
    ("BA", BA_HTML, "2026-11", "https://sinduscon-ba.com.br/wp-content/uploads/2026/12/CUB-Nov-2026.pdf"),
    ("BA", BA_HTML, "2026-10", "https://sinduscon-ba.com.br/wp-content/uploads/2026/11/CUB-Out-2026.pdf"),
    ("PR", PR_HTML, "2026-10", "https://sindusconpr.com.br/wp-content/uploads/2026/11/2026-10-Tabela-CUB.pdf"),
    ("PR", PR_HTML, "2026-08", "https://sindusconpr.com.br/wp-content/uploads/2026/09/2026-8-Tabela-CUB-m2.pdf"),
])
def test_listagem_escolhe_o_arquivo_normal_da_competencia(uf, html, comp, esperado):
    assert localizar(uf, html, comp) == esperado


def test_listagem_sem_a_competencia_ou_via_http_ou_ambigua():
    with pytest.raises(LookupError):
        localizar("BA", BA_HTML, "2026-09")
    with pytest.raises(LookupError):
        localizar("PR", PR_HTML, "2026-09")                  # o único arquivo de set/2026 está em http: recusado
    with pytest.raises(ValueError, match="mais de um"):
        localizar("BA", BA_HTML + BA_HTML.replace("2026/12", "2026/11"), "2026-11")


def test_tipos_de_adaptador_no_registro():
    assert ad.REGISTRO["BA"].tipo == ad.REGISTRO["PR"].tipo == "página" and ad.REGISTRO["CE"].tipo == "página" and ad.REGISTRO["GO"].tipo == "página" and ad.REGISTRO["AM"].tipo == "CBIC"


def test_mg_candidatas_usam_pasta_do_mes_seguinte():
    a = ad.AdaptadorMG()
    assert a.candidatas("2025-04") == ["https://sinduscon-mg.org.br/wp-content/uploads/2025/05/tabela_cub_abril_2025.pdf"]
    assert a.candidatas("2025-12") == ["https://sinduscon-mg.org.br/wp-content/uploads/2026/01/tabela_cub_dezembro_2025.pdf"]
    assert len(a.candidatas("2025-03")) == 2


def test_mg_localiza_a_primeira_candidata_que_existe():
    a = ad.AdaptadorMG()
    visto = []

    def h(req):
        visto.append(str(req.url))
        return httpx.Response(200 if "mar%C3%A7o" in str(req.url) or "março" in str(req.url) else 404, content=b"x")

    async def go():
        async with httpx.AsyncClient(transport=httpx.MockTransport(h)) as c:
            return await a.localizar(c, "2025-03")
    assert "março" in asyncio.run(go()) and len(visto) == 2
    with pytest.raises(LookupError):
        async def nada():
            async with httpx.AsyncClient(transport=httpx.MockTransport(lambda r: httpx.Response(404))) as c:
                return await a.localizar(c, "2025-04")
        asyncio.run(nada())


def test_sp_casa_ano_e_mes_e_registro():
    assert ad.casa_sp("CUB-Novembro-2026.pdf", "2026", 11) and ad.casa_sp("cub_2026-11.pdf", "2026", 11)
    assert not ad.casa_sp("cub_2026-10.pdf", "2026", 11) and not ad.casa_sp("cub_2025-11.pdf", "2026", 11)
    assert {"MG", "SP"} <= set(ad.REGISTRO) and ad.REGISTRO["MG"].tipo == "modelo"


@pytest.mark.parametrize("nome,ano,mes", [
    ("cubjan26.zip", "2026", 1), ("cub_fev2026.zip", "2026", 2), ("cubmar26.zip", "2026", 3),
    ("cub_abr26.zip", "2026", 4), ("maio2026.zip", "2026", 5),
    ("2026-11-Tabela-CUB-m2-variacao-percentualPublicado-1.zip", "2026", 11),
    ("2026-9-Relatorio-5-composicao-cub-m2-valores-em-reais.zip", "2026", 9),
    ("cub_nov2025.zip", "2025", 11), ("cub042024.zip", "2024", 4), ("recubjaneiro24.zip", "2024", 1),
])
def test_ce_reconhece_nomes_reais_da_pagina(nome, ano, mes):
    assert ad.casa_ce(nome, ano, mes)
    assert not ad.casa_ce(nome, ano, 12 if mes != 12 else 1)


def _zip(arquivos):
    import io, zipfile
    b = io.BytesIO()
    with zipfile.ZipFile(b, "w") as z:
        for n, d in arquivos.items():
            z.writestr(n, d)
    return b.getvalue()


def test_ce_le_pdf_de_dentro_do_zip_e_guarda_hash_do_zip():
    import hashlib
    a = ad.AdaptadorCE()
    a.entidade = "Sinduscon-PB"          # o boletim sintético de teste é rotulado PB
    corpo_pdf = boletim_pb()
    z = _zip({"2026-11-Tabela-CUB-m2.pdf": corpo_pdf, "2026-11-Tabela-CUB-desonerado.pdf": b"x"})
    b = a.interpretar(z, "2026-11", "https://sindusconce.com.br/x.zip")
    assert b.uf == "CE" and b.projetos["R8-N"] == 1945.88
    assert b.sha256 == hashlib.sha256(z).hexdigest()


def test_ce_zip_ambiguo_pede_escolha():
    z = _zip({"a.pdf": b"1", "b.pdf": b"2"})
    with pytest.raises(ValueError, match="escolha manualmente"):
        ad.AdaptadorCE.pdf_do_zip(z)


def test_ce_localiza_zip_pela_pagina():
    pagina = ('<a href="https://sindusconce.com.br/wp-content/uploads/2026/12/2026-11-Tabela-CUB-m2-variacao-'
              'percentualPublicado-1.zip">Nov</a><a href="https://sindusconce.com.br/wp-content/uploads/2026/02/cubjan26.zip">Jan</a>')

    async def go():
        async with httpx.AsyncClient(transport=httpx.MockTransport(lambda r: httpx.Response(200, text=pagina))) as c:
            return await ad.AdaptadorCE().localizar(c, "2026-11")
    assert asyncio.run(go()).endswith("2026-11-Tabela-CUB-m2-variacao-percentualPublicado-1.zip")


# ---- CE: ZIP real de nov/2026 (15/12/2026) tinha duas tabelas; só o CONTEÚDO diz qual é a desonerada ----
def _pdf_ce(regime_linha):
    cab = ("Sinduscon-CE", regime_linha, "CUB 2006 NBR 12.721 Novembro/2026")
    return pdf(tabela({("R-8", "BAIXO"): 2225.49, ("R-8", "NORMAL"): 2490.79, ("R-8", "ALTO"): 2966.57}), cab)


def test_ce_zip_com_duas_tabelas_escolhe_a_sem_desoneracao_pelo_conteudo():
    deson = _pdf_ce("M.Obra com Encargos Sociais Desonerados")
    normal = _pdf_ce("M.Obra com Encargos Sociais")
    # nomes como no ZIP real: o desonerado é o " (1)"; também há .html e relatórios de composição
    z = _zip({"2026-11-Tabela-CUB-m2-variacao-percentual[Publicado] (1).pdf": deson,
              "2026-11-Tabela-CUB-m2-variacao-percentual[Publicado].pdf": normal,
              "CUB_m2.html": b"<!DOCTYPE html>", "2026-11-Relatorio-6-composicao-cub-m2-percentual.pdf": normal})
    assert ad.AdaptadorCE.pdf_do_zip(z) == normal
    # a ordem dos arquivos não decide
    z2 = _zip({"2026-11-Tabela-CUB-m2-variacao-percentual[Publicado].pdf": normal,
               "2026-11-Tabela-CUB-m2-variacao-percentual[Publicado] (1).pdf": deson})
    assert ad.AdaptadorCE.pdf_do_zip(z2) == normal
    # se o nome fosse trocado, o conteúdo ainda vence
    z3 = _zip({"2026-11-Tabela-A.pdf": deson, "2026-11-Tabela-B.pdf": normal})
    assert ad.AdaptadorCE.pdf_do_zip(z3) == normal


def test_ce_zip_so_com_desonerada_ou_duas_normais_nao_adivinha():
    deson = _pdf_ce("M.Obra com Encargos Sociais Desonerados")
    normal = _pdf_ce("M.Obra com Encargos Sociais")
    with pytest.raises(ValueError, match="0 tabelas"):
        ad.AdaptadorCE.pdf_do_zip(_zip({"2026-11-Tabela-A.pdf": deson}))
    with pytest.raises(ValueError, match="2 tabelas"):
        ad.AdaptadorCE.pdf_do_zip(_zip({"2026-11-Tabela-A.pdf": normal, "2026-11-Tabela-B.pdf": normal}))


# ---- SP: Boletim Econômico (PDF sem coordenadas utilizáveis) lido pelo layout do texto ----------------------------
import json as _json
from pathlib import Path as _Path

_SP = _json.loads((_Path(__file__).parent / "fixtures" / "cub" / "SP.json").read_text())


def test_sp_layout_real_le_19_projetos_e_confere_com_a_serie_oficial():
    L = ad.ler_layout_texto(_SP["layout"])
    assert len(L.projetos) == 19 and not L.nao_identificados
    assert [L.projetos["R8-" + k] for k in "BNA"] == [1958.81, 2247.41, 2638.16]       # pdftotext -layout
    assert L.projetos["R8-N"] == _SP["serie_r8n_2026"]["11"]                            # série histórica oficial do Sinduscon-SP
    assert "PP4-A" not in L.projetos and "R16-B" not in L.projetos                       # padrões que não existem
    assert L.projetos["R16-A"] == 2855.87 and L.projetos["PIS"] == 1531.21 and L.projetos["GI"] == 1270.84
    assert L.projetos["R8-A"] == 2638.16     # o R-8 ALTO está na mesma linha do PP-4 NORMAL: só a coluna decide


def test_layout_valor_longe_das_colunas_ou_sem_cabecalho_nao_e_usado():
    sem_cab = "   R-8     1.958,81    0,04\\n".replace("\\n", "\n")
    L = ad.ler_layout_texto([sem_cab])
    assert "R8-B" not in L.projetos and "R8" in L.nao_identificados
    cab = "          Padrão Baixo                    Padrão Normal                    Padrão Alto\n"
    longe = cab + " " * 150 + "R-8   2.000,00\n"
    assert "R8-N" not in ad.ler_layout_texto([longe]).projetos


def test_layout_conflito_retira_o_projeto():
    cab = "          Padrão Baixo                    Padrão Normal                    Padrão Alto\n"
    linha = "   R-8   1.000,00    0,1        R-8   1.200,00   0,2         R-16   9.999,00   0,3\n"
    outra = "   R-8   1.111,00    0,1\n"
    L = ad.ler_layout_texto([cab + linha + outra])
    assert "R8-B" not in L.projetos and L.projetos["R8-N"] == 1200.00     # só o valor em conflito sai
    assert "R8-B" in L.nao_identificados


def test_layout_nao_inventa_padrao_pela_ordem_dos_precos():
    # R-1 só com valor na coluna ALTO: tem de sair como R1-A, não como R1-B (primeira coluna)
    cab = "          Padrão Baixo                    Padrão Normal                    Padrão Alto\n"
    linha = " " * 78 + "R-1   3.270,32   0,13\n"
    L = ad.ler_layout_texto([cab + linha])
    assert L.projetos == {"R1-A": 3270.32}


def test_interpretar_pdf_usa_layout_so_quando_as_coordenadas_nao_resolvem(monkeypatch):
    # PDF com coordenadas boas: o layout nem é consultado
    cham = []
    monkeypatch.setattr(ad, "ler_layout", lambda d, paginas=4: cham.append(1) or ad.Leitura())
    dados = pdf(tabela({("R-8", "BAIXO"): 1945.88, ("R-8", "NORMAL"): 2100.00, ("R-8", "ALTO"): 2500.00}))
    L = ad.interpretar_pdf(dados)
    assert L.projetos["R8-N"] == 2100.00 and not cham


_PAG_SP = ('<a href="https://sindusconsp.com.br/download/boletim-economico-novembro-2026-sem-desoneracao/?wpdmdl=156011&amp;refresh=abc">Baixar</a>'
           '<a href="https://sindusconsp.com.br/download/boletim-economico-novembro-2026-sem-desoneracao/?wpdmdl=156011&amp;ind=1&amp;refresh=def&amp;filename=Boletim_Economico_nov26.pdf">pdf</a>')


def _loc(pagina, status=200, comp="2026-11"):
    async def go():
        async with httpx.AsyncClient(transport=httpx.MockTransport(lambda r: httpx.Response(status, text=pagina))) as c:
            return await ad.AdaptadorSP().localizar(c, comp)
    return asyncio.run(go())


def test_sp_localiza_mesmo_arquivo_em_dois_links_e_prefere_o_com_nome():
    u = _loc(_PAG_SP)
    assert "filename=Boletim_Economico_nov26.pdf" in u and "&amp;" not in u and "sem-desoneracao" in u


def test_sp_arquivos_diferentes_ou_pagina_ausente_nao_adivinha():
    dois = _PAG_SP + '<a href="https://sindusconsp.com.br/download/x/?wpdmdl=999&amp;refresh=z">outro</a>'
    with pytest.raises(ValueError, match="2 arquivos"):
        _loc(dois)
    with pytest.raises(LookupError, match="não encontrado"):
        _loc("", status=404)
    with pytest.raises(ValueError, match="0 arquivos"):
        _loc("<p>sem links</p>")


def test_sp_url_so_do_proprio_dominio():
    externo = '<a href="https://evil.test/download/x/?wpdmdl=1&refresh=a">x</a>'
    with pytest.raises(ValueError, match="0 arquivos"):
        _loc(externo)


def test_sp_auditoria_recusa_desonerado_e_competencia_errada():
    a = ad.AdaptadorSP()
    a.auditar("Boletim Econômico - Novembro de 2026", "2026-11")           # sem marcador: aceito
    with pytest.raises(ValueError, match="desonerado"):
        a.auditar("Boletim Econômico - Novembro de 2026(desonerado)", "2026-11")
    with pytest.raises(ValueError, match="Competência"):
        a.auditar("Boletim Econômico - Outubro de 2026", "2026-11")


def test_registro_sp_e_ce_sao_adaptadores_proprios():
    assert type(ad.REGISTRO["SP"]).__name__ == "AdaptadorSP" and type(ad.REGISTRO["CE"]).__name__ == "AdaptadorCE"


def test_pe_id_sequencial_e_competencia_conferida_no_pdf():
    a = ad.AdaptadorPE()
    assert [a.id_do_mes(c) for c in ("2025-12", "2026-01", "2026-04", "2026-11", "2027-01")] == [90, 91, 94, 101, 103]
    with pytest.raises(LookupError):
        a.id_do_mes("2025-11")
    assert type(ad.REGISTRO["PE"]).__name__ == "AdaptadorPE"
    # id que aponta para o mês errado: o PDF diz outra competência e é recusado
    outro = pdf(tabela({("R-8", "BAIXO"): 1900.0, ("R-8", "NORMAL"): 2100.0, ("R-8", "ALTO"): 2500.0}),
                cabecalho=("Sinduscon-PE", "CUB/m2 NBR 12.721 Outubro/2026 sem desoneração"))
    with pytest.raises(ValueError, match="Competência"):
        a.interpretar(outro, "2026-11")


def test_ba_nomes_reais_de_2026():
    assert ad.casa_ba("CUB-Out-2026-1.pdf", "2026", 10) and ad.casa_ba("CUB-Marco-2026.pdf", "2026", 3)
    assert ad.casa_ba("CUB-Setembro-2026.pdf", "2026", 9) and ad.casa_ba("CUB-Maio-2026-3.pdf", "2026", 5)
    assert not ad.casa_ba("CUB-Out-2026_Desonerado-1.pdf", "2026", 10) and not ad.casa_ba("CUB-Nov-2026.pdf", "2026", 10)


def test_pr_nomes_reais_de_2026():
    assert ad.casa_pr("2026-10-Tabela-CUB.pdf", "2026", 10) and ad.casa_pr("2026-9-Tabela-CUB-m2.pdf", "2026", 9)
    assert ad.casa_pr("f280-abril-2026-sem-desoneracao.pdf", "2026", 4)
    assert not ad.casa_pr("e1ff-abril-2026-desonerado.pdf", "2026", 4) and not ad.casa_pr("f280-abril-2026-sem-desoneracao.pdf", "2026", 5)


_PR_PAG = ('<a href="https://sindusconpr.com.br/wp-content/uploads/2026/12/2026-11-Tabela-CUB-m2.pdf">x</a>'
           '<a href="https://sindusconpr.com.br/wp-content/uploads/2026/12/2026-11-Tabela-CUB-m2-desonerado.pdf">x</a>'
           '<a data-url="https://sindusconpr.com.br/cubpr/17155/?ajax=true">Out</a>'
           '<a data-url="https://sindusconpr.com.br/cubpr/8373/?ajax=true">Abr</a>')
_PR_FRAG = {"17155": '<a href="https://sindusconpr.com.br/wp-content/uploads/2026/11/2026-10-Tabela-CUB.pdf">t</a>'
                     '<a href="https://sindusconpr.com.br/wp-content/uploads/2026/11/2026-10-Tabela-CUB-desonerado.pdf">d</a>',
            "8373": '<a href="https://sindusconpr.com.br/wp-content/uploads/2026/05/f280-abril-2026-sem-desoneracao.pdf">t</a>'
                    '<a href="https://sindusconpr.com.br/wp-content/uploads/2026/05/e1ff-abril-2026-desonerado.pdf">d</a>'}


def _loc_pr(comp):
    vistos = []

    def h(req):
        vistos.append(str(req.url))
        m = re.search(r"/cubpr/(\d+)/", str(req.url))
        return httpx.Response(200, text=_PR_FRAG[m.group(1)] if m else _PR_PAG)

    async def go():
        async with httpx.AsyncClient(transport=httpx.MockTransport(h)) as c:
            return await ad.AdaptadorPR().localizar(c, comp)
    return asyncio.run(go()), vistos


def test_pr_pagina_e_fragmentos_por_mes():
    u, v = _loc_pr("2026-11")
    assert u.endswith("2026-11-Tabela-CUB-m2.pdf") and len(v) == 1          # mês mais recente: só a página
    u, v = _loc_pr("2026-04")
    assert u.endswith("f280-abril-2026-sem-desoneracao.pdf") and len(v) == 3  # do fragmento mais novo ao mais antigo
    with pytest.raises(LookupError):
        _loc_pr("2025-01")


def test_layout_com_letras_espacadas_go_marco_2026():
    """Trecho real do layout (pypdf) do PDF de mar/2026 do Sinduscon-GO: letras espaçadas nos rótulos e cabeçalhos."""
    t = ("                PADRÃO NORMAL                                                                   PADRÃO A  L TO\n"
         "       CA  L - 8                           2.435,84                                   CA  L - 8                            2.614,02\n"
         "       CS  L - 8                           2.111,67                                   CS  L - 8                            2.321,32\n"
         "     CS  L - 16                            2.811,35                                 CS  L - 16                             3.087,78\n")
    L = ad.ler_layout_texto([t])
    assert L.projetos == {"CAL8-N": 2435.84, "CAL8-A": 2614.02, "CSL8-N": 2111.67, "CSL8-A": 2321.32,
                          "CSL16-N": 2811.35, "CSL16-A": 3087.78}
    assert len(ad._junta_letras("CA  L - 8   1,00")) == len("CA  L - 8   1,00")      # colunas não se deslocam
