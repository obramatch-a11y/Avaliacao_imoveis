"""Correção no servidor dos dez casos integrais: gabarito conferido, regras de aprovação e ausência de gabarito no navegador."""
import json
import re
import statistics
import subprocess
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import academia_correcao as ac
from app.main import app

RAIZ = Path(__file__).resolve().parent.parent
TEXTO = "x" * 80
# Gabarito recalculado à mão, independente do arquivo de dados.
MANUAL = [[5250, 430500], [4200, 588000], [875, 315000], [8200, 820000], [337500, 393500],
          [336000, 654480], [5, 364000], [4690, 427450], [73920, 924000], [598500, 5]]


def certo(i):
    c = ac.CASOS[i]
    return {"justification": TEXTO, "defense": TEXTO,
            "numbers": [f'{n["esperado"]:.2f}'.replace(".", ",") for n in c["numeros"]],
            "decisions": [d["correta"] for d in c["decisoes"]]}


@pytest.fixture(autouse=True)
def zera_limite():
    ac._usos.clear()
    yield
    ac._usos.clear()


def test_dez_casos_e_gabarito_conferido():
    assert len(ac.CASOS) == 10
    for i, c in enumerate(ac.CASOS):
        for n, esperado in zip(c["numeros"], MANUAL[i]):
            assert abs(n["esperado"] - esperado) < 1e-6, c["titulo"]
        assert len(c["decisoes"]) == 3 and any(d["critica"] for d in c["decisoes"])
        for d in c["decisoes"]:
            assert len(d["opcoes"]) == 3 and 0 <= d["correta"] < 3
        r = ac.corrigir(i, certo(i))
        assert r["points"] == 10 and r["pass"] and r["reference"]


def test_primeiros_casos_recalculados_a_partir_da_base():
    l = {c["titulo"]: c["linhas"] for c in ac.CASOS}
    a = [390000 / 75, 424000 / 80, 442000 / 85, 495000 / 90]
    assert statistics.median(a) == pytest.approx(ac.CASOS[0]["numeros"][0]["esperado"])
    assert 82 * statistics.median(a) == pytest.approx(ac.CASOS[0]["numeros"][1]["esperado"])
    assert l["Terreno urbano"] and statistics.median([255000 / 300, 316800 / 360, 360000 / 400, 287100 / 330]) == 875


def test_erro_critico_reprova_mesmo_com_oito():
    for i, c in enumerate(ac.CASOS):
        a = certo(i)
        k = next(k for k, d in enumerate(c["decisoes"]) if d["critica"])
        a["decisions"][k] = (c["decisoes"][k]["correta"] + 1) % 3
        r = ac.corrigir(i, a)
        assert r["points"] == 8 and r["critical"] and not r["pass"] and "reference" not in r


def test_aprovacao_exige_mais_de_sete_sem_erro_critico():
    a = certo(0); a["numbers"][0] = "1"
    assert ac.corrigir(0, a)["pass"] is True
    a["numbers"][1] = "1"
    assert ac.corrigir(0, a)["pass"] is False
    assert ac.corrigir(0, {**certo(0), "defense": ""})["complete"] is False
    r = ac.corrigir(0, {"justification": TEXTO, "defense": TEXTO})
    assert r["points"] == 0 and len(r["errors"]) == 5


def test_formato_numerico_brasileiro():
    assert ac.numero("R$ 430.500,00") == 430500 and ac.numero("5%") == 5
    for ruim in ["430,500.00", "", None, "abc", "1,2,3"]:
        assert ac.numero(ruim) != ac.numero(ruim)  # NaN


def test_endpoint_e_limites():
    cl = TestClient(app)
    r = cl.post("/api/academia/casos/0/corrigir", json=certo(0))
    assert r.status_code == 200 and r.json()["pass"] is True
    assert cl.post("/api/academia/casos/10/corrigir", json=certo(0)).status_code == 404
    assert cl.post("/api/academia/casos/0/corrigir", json={"numbers": ["1"] * 9}).status_code == 422
    for _ in range(ac._MAXIMO):
        cl.post("/api/academia/casos/0/corrigir", json=certo(0))
    assert cl.post("/api/academia/casos/0/corrigir", json=certo(0)).status_code == 429


def test_gabarito_nao_vai_ao_navegador():
    for f in (RAIZ / "static").rglob("*"):
        if f.suffix in {".js", ".html", ".json", ".css"}:
            t = f.read_text(encoding="utf-8", errors="ignore")
            assert "casos_integrais.json" not in t, f
    publico = (RAIZ / "static" / "casos-integrais-dados.js").read_text(encoding="utf-8")
    for proibido in ["esperado", "correta", "critica", "consequencia"]:
        assert proibido not in publico
    r = TestClient(app).get("/static/casos_integrais.json")
    assert r.status_code == 404
    assert TestClient(app).get("/app/casos_integrais.json").status_code in (404, 405)


def test_arquivo_publico_esta_em_dia_com_a_fonte():
    r = subprocess.run([sys.executable, str(RAIZ / "scripts" / "gerar_casos_publicos.py"), "--verificar"])
    assert r.returncode == 0, "rode: python scripts/gerar_casos_publicos.py"
