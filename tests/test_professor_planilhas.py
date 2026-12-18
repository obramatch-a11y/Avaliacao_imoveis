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
