import io, shutil, subprocess, tempfile, zipfile
from pathlib import Path
import numpy as np, pytest
from fastapi.testclient import TestClient
from app.main import app

C = TestClient(app)
RNG = np.random.default_rng(7)
N = 18
A = RNG.uniform(45, 140, N).round(1); V = RNG.integers(0, 3, N).astype(float); ID = RNG.uniform(0, 30, N).round(0)
Y = (1500 + 5200 * A + 9000 * V - 1800 * ID + RNG.normal(0, 14000, N)).round(0)
CORPO = {"y": Y.tolist(), "nome_y": "Preço", "colunas": {"Área": A.tolist(), "Vagas": V.tolist(), "Idade": ID.tolist()}}


def test_confere_com_statsmodels():
    sm = pytest.importorskip("statsmodels.api")
    r = C.post("/api/academia/lab/regressao", json=CORPO).json()
    m = sm.OLS(Y, sm.add_constant(np.column_stack([A, V, ID]))).fit()
    assert r["r2"] == pytest.approx(m.rsquared, rel=1e-9) and r["r2_ajustado"] == pytest.approx(m.rsquared_adj, rel=1e-9)
    assert r["F"] == pytest.approx(m.fvalue, rel=1e-8) and r["F_p"] == pytest.approx(m.f_pvalue, rel=1e-6)
    for c, b, p in zip(r["coeficientes"], m.params, m.pvalues):
        assert c["valor"] == pytest.approx(b, rel=1e-8) and c["p"] == pytest.approx(p, rel=1e-6)
    assert r["erro_padrao"] == pytest.approx(m.mse_resid ** 0.5, rel=1e-9)


@pytest.mark.parametrize("mut,msg", [
    (lambda c: c["colunas"].update({"Área": c["colunas"]["Área"][:-1]}), "valores"),
    (lambda c: c.update(y=[1.0] * N), "não varia"),
    (lambda c: c["colunas"].update({"Vagas": [2.0] * N}), "não varia"),
    (lambda c: c.update(colunas={}), "variáveis explicativas"),
    (lambda c: c.update(colunas={f"x{k}": A.tolist() for k in range(5)}), "variáveis explicativas"),
])
def test_validacoes(mut, msg):
    c = {**CORPO, "colunas": dict(CORPO["colunas"])}; mut(c)
    r = C.post("/api/academia/lab/regressao", json=c)
    assert r.status_code == 422 and msg in r.text


def test_poucos_dados_e_colinearidade():
    c = {"y": [1, 2, 3, 4, 5, 7.0], "colunas": {"a": [1, 2, 3, 4, 5, 6.0], "b": [2, 3, 5, 4, 6, 8.0], "c": [1, 0, 1, 0, 1, 1.0]}}
    assert C.post("/api/academia/lab/regressao", json=c).status_code == 422
    c = {**CORPO, "colunas": {"a": A.tolist(), "b": (A * 2).tolist()}}
    assert C.post("/api/academia/lab/regressao", json=c).status_code == 422


def test_json_invalido_nao_vaza_erro_interno():
    r = C.post("/api/academia/lab/regressao", json={**CORPO, "y": [None] * N})
    assert r.status_code == 422 and "Traceback" not in r.text


@pytest.mark.skipif(not shutil.which("soffice"), reason="LibreOffice ausente")
def test_planilha_recalculada_confere_com_o_app(tmp_path):
    openpyxl = pytest.importorskip("openpyxl")
    r = C.post("/api/academia/lab/planilha", json=CORPO)
    assert r.status_code == 200
    (tmp_path / "e.xlsx").write_bytes(r.content)
    subprocess.run(["soffice", "--headless", "--convert-to", "xlsx:Calc MS Excel 2007 XML", "--outdir", str(tmp_path / "o"), str(tmp_path / "e.xlsx")],
                   check=True, capture_output=True, timeout=120)
    ws = openpyxl.load_workbook(tmp_path / "o" / "e.xlsx", data_only=True)["Conferência"]
    app_r = C.post("/api/academia/lab/regressao", json=CORPO).json()
    assert ws["B2"].value == pytest.approx(app_r["r2"], rel=1e-9) and ws["B3"].value == pytest.approx(app_r["r2_ajustado"], rel=1e-9)
    assert ws["B5"].value == pytest.approx(app_r["F"], rel=1e-8) and ws["B7"].value == pytest.approx(app_r["F_p"], rel=1e-6)
    for k, c in enumerate(app_r["coeficientes"]):
        lin = 12 + k
        assert ws[f"A{lin}"].value == c["nome"]
        assert ws[f"B{lin}"].value == pytest.approx(c["valor"], rel=1e-8), c["nome"]
        assert ws[f"E{lin}"].value == pytest.approx(c["p"], rel=1e-5), c["nome"]


def test_sem_dependencia_de_openpyxl_em_producao():
    assert "openpyxl" not in Path("app/academia_lab.py").read_text(encoding="utf-8")
