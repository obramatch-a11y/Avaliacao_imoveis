"""Executa no LibreOffice as fórmulas (em inglês) do passo a passo de Excel do dicionário e compara com o resultado anunciado."""
import json, re, shutil, subprocess, tempfile, pathlib
import pytest

openpyxl = pytest.importorskip("openpyxl")
pytestmark = pytest.mark.skipif(not (shutil.which("soffice") and shutil.which("node")), reason="soffice/node ausente")
from openpyxl.formula.translate import Translator

js = "const G=require('./static/glossario-estatistica.js');console.log(JSON.stringify(G.T.map(t=>({id:t.id,excel:t.excel}))))"
TERMOS = json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)
NOVAS = re.compile(r"\b(STDEV\.S|STDEV\.P|T\.INV\.2T|T\.DIST\.2T|T\.DIST\.RT|CONFIDENCE\.T|F\.DIST\.RT)\(")
xl = lambda f: NOVAS.sub(r"_xlfn.\1(", f)
PLAN = {"amostra": [[5200], [5600], [5800], [6000], [6300], [6900]],
        "reg": [[50, 300], [60, 345], [65, 370], [70, 390], [80, 445], [95, 520]]}


def test_todas_as_formulas():
    d = pathlib.Path(tempfile.mkdtemp()); wb = openpyxl.Workbook(); ws0 = wb.active; wb.remove(ws0)
    esperados = []
    for t in TERMOS:
        x = t["excel"]; ws = wb.create_sheet(t["id"])
        if x["plan"]:
            for k, l in enumerate(PLAN[x["plan"]]):
                for j, v in enumerate(l): ws.cell(row=k + 2, column=j + 1, value=v)
        for p in x["passos"]:
            assert p["f"].startswith("=") and p["en"].startswith("=") and p["res"] and p["onde"]
            ws[p["onde"]] = xl(p["en"])
            if p.get("ate"):
                col, row0, row1 = p["onde"][0], int(p["onde"][1:]), int(p["ate"][1:])
                for r in range(row0 + 1, row1 + 1): ws[f"{col}{r}"] = Translator(xl(p["en"]), origin=p["onde"]).translate_formula(f"{col}{r}")
            esperados.append((t["id"], p["onde"], p["v"], p["f"]))
    src = d / "f.xlsx"; wb.save(src)
    subprocess.run(["soffice", "--headless", "--convert-to", "xlsx:Calc MS Excel 2007 XML", "--outdir", str(d / "o"), str(src)], check=True, capture_output=True, timeout=180)
    res = openpyxl.load_workbook(d / "o" / "f.xlsx", data_only=True)
    for id_, cel, v, f in esperados:
        got = res[id_][cel].value
        assert isinstance(got, (int, float)), (id_, cel, f, got)
        assert got == pytest.approx(v, rel=2e-3, abs=2e-7), (id_, cel, f, got, v)
    # linhas arrastadas do resíduo somam zero
    assert sum(res["residuo"][f"D{r}"].value for r in range(2, 8)) == pytest.approx(0, abs=1e-9)
