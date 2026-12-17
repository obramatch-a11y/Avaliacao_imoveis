"""Executa no LibreOffice as fórmulas do passo a passo de Excel das 32 lições do Professor (16 principais + 16 aplicações)."""
import json, re, shutil, subprocess, tempfile, pathlib
import pytest

openpyxl = pytest.importorskip("openpyxl")
pytestmark = pytest.mark.skipif(not (shutil.which("soffice") and shutil.which("node")), reason="soffice/node ausente")

NOVAS = re.compile(r"\b(STDEV\.S|STDEV\.P|QUARTILE\.INC|T\.INV\.2T|T\.DIST\.2T|T\.DIST\.RT|CONFIDENCE\.T|F\.DIST\.RT)\(")
xl = lambda f: NOVAS.sub(r"_xlfn.\1(", f).replace(";", ",")
JS = """const {EXCEL}=require('./static/excel-professor.js');const out={...EXCEL};
import('./static/licoes-v5/aplicacoes.mjs').then(m=>{for(let i=1;i<=16;i++){const a=m.aplicacao(i);out['m'+String(i).padStart(2,'0')+'b']=a.excelPassos}
console.log(JSON.stringify(out))})"""
AULAS = json.loads(subprocess.run(["node", "-e", JS], capture_output=True, text=True, check=True).stdout)


def test_trinta_e_duas_licoes_com_passo_a_passo():
    assert len(AULAS) == 32
    for k, a in AULAS.items():
        assert a["plan"]["cab"] and a["plan"]["lin"] and a["passos"], k
        for p in a["passos"]:
            assert p["f"].startswith("=") and p["en"].startswith("=") and p["res"] and p["onde"] and p.get("nota"), (k, p)
        assert "INV.T.2C" not in json.dumps(a)


def test_formulas_calculam_o_que_a_tela_promete():
    d = pathlib.Path(tempfile.mkdtemp()); wb = openpyxl.Workbook(); wb.remove(wb.active); esp = []
    for k, a in AULAS.items():
        ws = wb.create_sheet(k)
        for j, c in enumerate(a["plan"]["cab"]): ws.cell(row=1, column=j + 1, value=c)
        for i, l in enumerate(a["plan"]["lin"]):
            for j, v in enumerate(l):
                if v != "": ws.cell(row=i + 2, column=j + 1, value=v)
        for p in a["passos"]:
            ws[p["onde"]] = xl(p["en"]); esp.append((k, p["onde"], p["v"], p["f"]))
            if p.get("ate"):  # arrastar a fórmula para baixo
                col, r0, r1 = p["onde"][0], int(p["onde"][1:]), int(p["ate"][1:])
                for n in range(r0 + 1, r1 + 1): ws[f"{col}{n}"] = re.sub(rf"([A-Z]){r0}\b", rf"\g<1>{n}", xl(p["en"]))
    src = d / "a.xlsx"; wb.save(src)
    subprocess.run(["soffice", "--headless", "--convert-to", "xlsx:Calc MS Excel 2007 XML", "--outdir", str(d / "o"), str(src)], check=True, capture_output=True, timeout=240)
    r = openpyxl.load_workbook(d / "o" / "a.xlsx", data_only=True)
    for sh, cel, v, f in esp:
        got = r[sh][cel].value
        assert isinstance(got, (int, float)), (sh, cel, f, got)
        assert got == pytest.approx(v, rel=2e-3, abs=2e-6), (sh, cel, f, got, v)
