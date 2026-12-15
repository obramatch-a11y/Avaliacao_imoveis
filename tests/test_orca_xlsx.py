"""P04 · planilha Orça com fórmulas vivas. Recalcula no LibreOffice quando disponível e confere com cálculo independente."""
import io, shutil, subprocess, tempfile, zipfile, re, os
import pytest
from fastapi.testclient import TestClient
from app.main import app

cli = TestClient(app)
BDI = dict(AC=2, S=0.5, G=0.5, R=1, DF=1, L=5, I=10)
FATOR = 1.04 * 1.01 * 1.05 / 0.9 - 1


def corpo(**kw):
    c = dict(bdi=dict(BDI), servicos=[
        dict(etapa="Fundação", codigo="1", descricao="Escavação", unidade="m3", quantidade=10, custo_unitario=50),
        dict(etapa="Fundação", codigo="2", descricao="Concreto", unidade="m3", quantidade=2, custo_unitario=400),
        dict(etapa="Alvenaria", codigo="3", descricao="Bloco", unidade="m2", quantidade=100, custo_unitario=None),
        dict(etapa="Alvenaria", codigo="4", descricao="Reboco", unidade="m2", quantidade=100, custo_unitario=20)],
        cronograma=dict(periodos=3, etapas=[dict(etapa="Fundação", percentuais=[50, 50, 0]),
                                            dict(etapa="Alvenaria", percentuais=[0, 40, 60])]))
    c.update(kw)
    return c


def post(c):
    return cli.post("/api/orca/xlsx", json=c)


def xml_das_abas(data):
    z = zipfile.ZipFile(io.BytesIO(data))
    return {n: z.read(n).decode() for n in z.namelist() if n.startswith("xl/worksheets/")}


def test_gera_xlsx_com_quatro_abas_e_formulas():
    r = post(corpo())
    assert r.status_code == 200 and r.content[:2] == b"PK"
    abas = xml_das_abas(r.content)
    assert len(abas) == 4
    todas = "".join(abas.values())
    assert "<f>" in todas and "SUMPRODUCT" in todas and "BDI!$B$10" in todas


def test_custo_ausente_fica_em_branco_nao_zero():
    x = xml_das_abas(post(corpo()).content)["xl/worksheets/sheet2.xml"]
    assert 'r="F4"' not in x                              # custo do serviço 3 não vira célula numérica
    assert "Sem custo: não entra no total" in x and "COUNTBLANK" in x


def test_texto_do_cliente_nunca_vira_formula():
    c = corpo()
    c["servicos"][0]["descricao"] = '=HYPERLINK("http://x","clique")'
    c["servicos"][0]["etapa"] = "Fundação"
    data = post(c).content
    x = xml_das_abas(data)["xl/worksheets/sheet2.xml"]
    assert "<f>HYPERLINK" not in x and "HYPERLINK" in x   # aparece como texto, não como fórmula
    for f in re.findall(r"<f>(.*?)</f>", "".join(xml_das_abas(data).values())):
        assert "HYPERLINK" not in f


@pytest.mark.parametrize("mut,trecho", [
    (lambda c: c["bdi"].pop("L"), "Lucro|L"),
    (lambda c: c["bdi"].update(I=100), "menor que"),
    (lambda c: c["bdi"].update(AC=-1), "menor que"),
    (lambda c: c["bdi"].update(AC="2"), "inválido"),
    (lambda c: c.update(servicos=[]), "serviços"),
    (lambda c: c["servicos"][0].update(quantidade=0), "zero"),
    (lambda c: c["servicos"][0].update(descricao=""), "descrição"),
    (lambda c: c["cronograma"]["etapas"][0].update(percentuais=[50, 40, 0]), "somando 100"),
    (lambda c: c["cronograma"]["etapas"].pop(), "faltam"),
    (lambda c: c["cronograma"]["etapas"][0].update(etapa="Inexistente"), "não existe"),
    (lambda c: c["cronograma"].update(periodos=0), "períodos"),
])
def test_validacoes(mut, trecho):
    c = corpo(); mut(c)
    r = post(c)
    assert r.status_code == 422 and re.search(trecho, r.json()["erro"])


def test_sem_cronograma_gera_duas_abas():
    c = corpo(); c.pop("cronograma")
    assert len(xml_das_abas(post(c).content)) == 2


@pytest.mark.skipif(not shutil.which("soffice"), reason="LibreOffice ausente")
def test_recalculo_independente_no_libreoffice():
    openpyxl = pytest.importorskip("openpyxl")
    with tempfile.TemporaryDirectory() as d:
        open(d + "/o.xlsx", "wb").write(post(corpo()).content)
        subprocess.run(["soffice", "--headless", "--convert-to", "xlsx:Calc MS Excel 2007 XML", "--outdir", d + "/r", d + "/o.xlsx"],
                       capture_output=True, timeout=120, env={**os.environ, "HOME": d})
        wb = openpyxl.load_workbook(d + "/r/o.xlsx", data_only=True)
    assert wb["BDI"]["B10"].value == pytest.approx(FATOR, rel=1e-12)
    o = wb["Orçamento"]
    custo = 10 * 50 + 2 * 400 + 100 * 20
    assert o["G6"].value == pytest.approx(custo) and o["I6"].value == pytest.approx(custo * (1 + FATOR))
    assert o["G4"].value in (None, "") and o["I4"].value in (None, "")
    s = wb["Curva S"]
    assert s["B2"].value == pytest.approx(650 * (1 + FATOR)) and s["B3"].value == pytest.approx((650 + 800) * (1 + FATOR))
    assert s["C4"].value == pytest.approx(custo * (1 + FATOR)) and s["D4"].value == pytest.approx(1)


def test_nao_somar_mesma_etapa_duas_vezes():
    c = corpo()
    etapas = c["cronograma"]["etapas"]
    etapas.append(etapas[0])
    assert post(c).status_code == 422
