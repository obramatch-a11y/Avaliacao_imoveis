"""Executa no LibreOffice as fórmulas do passo a passo de Excel das 10 aulas de estatística."""
import json, re, shutil, subprocess, tempfile, pathlib
import pytest

openpyxl = pytest.importorskip("openpyxl")
pytestmark = pytest.mark.skipif(not (shutil.which("soffice") and shutil.which("node")), reason="soffice/node ausente")

NOVAS = re.compile(r"\b(STDEV\.S|STDEV\.P|T\.INV\.2T|T\.DIST\.2T|T\.DIST\.RT|CONFIDENCE\.T|F\.DIST\.RT)\(")
xl = lambda f: NOVAS.sub(r"_xlfn.\1(", f)
AULAS = json.loads(subprocess.run(["node", "-e", "console.log(JSON.stringify(require('./static/excel-aulas.js').EXCEL))"], capture_output=True, text=True, check=True).stdout)


def test_dez_aulas_com_passo_a_passo():
    assert len(AULAS) == 10
    for a in AULAS:
        assert a["plan"]["lin"] and a["passos"]
        for p in a["passos"]: assert p["f"].startswith("=") and p["en"].startswith("=") and p["res"] and p["onde"] and p.get("nota")


def test_formulas_calculam_o_que_a_tela_promete():
    d = pathlib.Path(tempfile.mkdtemp()); wb = openpyxl.Workbook(); wb.remove(wb.active); esp = []
    for i, a in enumerate(AULAS):
        ws = wb.create_sheet(f"a{i}")
        for j, c in enumerate(a["plan"]["cab"]): ws.cell(row=1, column=j + 1, value=c)
        for k, l in enumerate(a["plan"]["lin"]):
            for j, v in enumerate(l): ws.cell(row=k + 2, column=j + 1, value=v)
        for p in a["passos"]: ws[p["onde"]] = xl(p["en"]); esp.append((f"a{i}", p["onde"], p["v"], p["f"]))
    src = d / "a.xlsx"; wb.save(src)
    subprocess.run(["soffice", "--headless", "--convert-to", "xlsx:Calc MS Excel 2007 XML", "--outdir", str(d / "o"), str(src)], check=True, capture_output=True, timeout=180)
    r = openpyxl.load_workbook(d / "o" / "a.xlsx", data_only=True)
    for sh, cel, v, f in esp:
        got = r[sh][cel].value
        assert isinstance(got, (int, float)), (sh, cel, f, got)
        assert got == pytest.approx(v, rel=2e-3, abs=2e-6), (sh, cel, f, got, v)
