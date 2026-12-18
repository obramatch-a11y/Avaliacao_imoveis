import io
import json
import subprocess
import pytest
from fastapi.testclient import TestClient
from app.main import app
from app.professor_planilhas import MODELOS, gerar

openpyxl = pytest.importorskip("openpyxl")


def test_modelos_sincronizados():
    atual = subprocess.check_output(["node", "scripts/gerar_planilhas_professor.cjs"], text=True)
    assert json.loads(atual) == MODELOS and len(MODELOS) == 32


@pytest.mark.parametrize("id", MODELOS)
def test_planilhas_inicial_resolvida(id):
    inicial = openpyxl.load_workbook(io.BytesIO(gerar(id, False)))
    resolvida = openpyxl.load_workbook(io.BytesIO(gerar(id, True)))
    for p in MODELOS[id]["passos"]:
        assert inicial.active[p["onde"]].data_type != "f"
        assert resolvida.active[p["onde"]].data_type == "f"
        assert resolvida.active[p["onde"]].value.startswith("=")
    assert inicial.active["A1"].value == resolvida.active["A1"].value
    assert "didático" in resolvida["Orientações"]["B2"].value


def test_download():
    c = TestClient(app)
    r = c.get("/api/academia/professor/m01/planilha?resolvida=true")
    assert r.status_code == 200 and r.content[:2] == b"PK"
    assert "attachment" in r.headers["content-disposition"]
    assert c.get("/api/academia/professor/m99/planilha").status_code == 404


def test_recalculo_independente_dos_arquivos_publicados(tmp_path):
    import shutil
    if not shutil.which("soffice"):
        pytest.skip("LibreOffice ausente")
    # Um workbook reúne as células realmente geradas pelo endpoint; evita
    # inicializar 32 processos de escritório em um ambiente de memória limitada.
    wb = openpyxl.Workbook()
    wb.remove(wb.active)
    for id in MODELOS:
        src = openpyxl.load_workbook(io.BytesIO(gerar(id, True))).active
        out = wb.create_sheet(id)
        for row in src.iter_rows():
            for c in row:
                if c.value is not None:
                    out[c.coordinate] = c.value
    arquivo = tmp_path / "todas.xlsx"
    wb.save(arquivo)
    pasta = tmp_path / "recalculado"
    pasta.mkdir()
    subprocess.run(["soffice", "--headless", "--convert-to", "xlsx", "--outdir", str(pasta), str(arquivo)], check=True, timeout=180, capture_output=True)
    r = openpyxl.load_workbook(pasta / arquivo.name, data_only=True)
    for id, a in MODELOS.items():
        for p in a["passos"]:
            assert r[id][p["onde"]].value == pytest.approx(p["v"], rel=2e-3, abs=2e-6), (id, p)
