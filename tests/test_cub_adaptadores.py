"""P02 · leitor por coluna (coordenadas do PDF), HTML, XLSX, interface de adaptador e registro das 27 UFs.
Os PDFs são sintéticos (reportlab, só em requirements-dev.txt): reproduzem o layout "PADRÃO BAIXO | NORMAL | ALTO"
visto em boletins de Sinduscons, mas não são documentos oficiais."""
import asyncio
import io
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
    assert {l["uf"] for l in st if l["adaptador"]} == set(ad.REGISTRO) == cub.CBIC_UFS
    assert all(not l["testado"] for l in st)            # ninguém é "testado" sem fixture real
    with pytest.raises(ValueError):
        ad.registrar(ad.AdaptadorPorModelo("XX", "x", "", ""))


def test_validacao_cub_lista_as_27_ufs():
    from pathlib import Path
    md = (Path(__file__).resolve().parent.parent / "VALIDACAO_CUB.md").read_text(encoding="utf-8")
    for uf in ad.UFS:
        assert f"|{uf}|" in md, uf
