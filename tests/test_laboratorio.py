"""Ensaios sintéticos isolados, sem alterar os projetos."""
import math
import shutil
import subprocess
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from app.laboratorio import candidato, router

app = FastAPI()
app.include_router(router)
client = TestClient(app)


def base():
    return {
        "variaveis": [
            dict(nome="Preço", campo="y", tipo="continua", papel="dependente"),
            dict(nome="Área", campo="x", tipo="continua", papel="independente"),
            dict(nome="Idade", campo="z", tipo="continua", papel="independente"),
        ],
        "registros": [dict(id=i, y=50+i*1.7-i%3+((i*7)%5), x=i+20, z=i%3) for i in range(20)],
        "perfil": dict(x=25, z=1),
    }


def test_laboratorio_predicao_e_retiradas():
    np = pytest.importorskip("numpy")
    body = base()
    resp = client.post("/api/laboratorio/candidato", json=body)
    assert resp.status_code == 200, resp.text
    result = resp.json()
    X = np.array([[1, r["x"], r["z"]] for r in body["registros"]])
    y = np.array([r["y"] for r in body["registros"]])
    target = np.array([1, 25, 1])
    loo = []
    for obs in result["observacoes"]:
        i = obs["id"]
        keep = np.arange(len(y)) != i
        b = np.linalg.lstsq(X[keep], y[keep], rcond=None)[0]
        assert obs["sem_linha"] == pytest.approx(target @ b, abs=1e-8)
        loo.append(y[i] - X[i] @ b)
    assert result["loo"]["rmse"] == pytest.approx(np.sqrt(np.mean(np.square(loo))))
    assert result["loo"]["mae"] == pytest.approx(np.mean(np.abs(loo)))
    assert result["loo"]["press"] == pytest.approx(np.sum(np.square(loo)))
    assert result["fora"] == []


def test_laboratorio_transformacao():
    b = base()
    b["variaveis"][1]["transformacao"] = "ln"
    b["perfil"]["x"] = 50
    result = candidato(b)
    intercepto, area, idade = result["coeficientes"]
    assert result["estimativa"] == pytest.approx(intercepto + math.log(50)*area + idade)
    assert result["fora"] == ["Área"]
    b["perfil"] = {}
    result = candidato(b)
    assert result["estimativa"] is None and len(result["falta"]) == 2


@pytest.mark.parametrize("mode", ["singular", "missing", "leakage", "sign", "limit", "duplicate", "domain"])
def test_laboratorio_rejeicao(mode):
    b = base()
    if mode == "singular":
        b["variaveis"][2]["campo"] = "x"
    if mode == "missing":
        b["registros"][0].pop("x")
    if mode == "leakage":
        b["variaveis"][1]["campo"] = "y"
    if mode == "sign":
        b["sinais"] = {"Área": -1}
    if mode == "limit":
        b["maximo"] = 1
    if mode == "duplicate":
        b["registros"][0]["id"] = 1
    if mode == "domain":
        b["variaveis"][2]["transformacao"] = "ln"
    resp = client.post("/api/laboratorio/candidato", json=b)
    assert resp.status_code == 422, resp.text
    assert resp.json()["erro"]


@pytest.mark.skipif(not shutil.which("node"), reason="requer Node")
def test_busca_pareto():
    subprocess.run(["node", "-e", """
const assert=require("node:assert/strict");
const {pareto,combinations}=require("./static/laboratorio.js");
const rows=[[1,2,0.5],[2,1,0.4],[3,1,0.6],[1,2,0.5],[1,3,0.1]].map(([k,rmse,max_cook])=>({k,loo:{rmse},max_cook}));
assert.deepEqual(pareto(rows),[rows[0],rows[1],rows[3],rows[4]]);
const x={variable:{nome:"x"},mode:"fixed",tr:["nenhuma"]},z={variable:{nome:"z"},mode:"try",tr:["nenhuma","ln"]};
const specs=combinations([x,z]);
assert.equal(specs.length,3);
assert.ok(specs.every(s=>s[0].nome==="x"));
assert.throws(()=>combinations(Array(6).fill(z)));
"""], cwd=Path(__file__).resolve().parents[1], check=True)


def test_candidato_traz_validacao_cruzada_conferida_com_numpy():
    np = pytest.importorskip("numpy")
    import random
    body = base()
    r = client.post("/api/laboratorio/candidato", json=body).json()
    cv = r["cv"]
    assert cv["k"] == 5 and cv["repeticoes"] == 3 and cv["semente"] == 0 and cv["n_predicoes"] == 60 and cv["dobras_descartadas"] == 0
    X = np.array([[1, g["x"], g["z"]] for g in body["registros"]], float); y = np.array([g["y"] for g in body["registros"]], float)
    erros = []
    for rep in range(3):
        idx = list(range(20)); random.Random(rep).shuffle(idx)
        for f in range(5):
            teste = idx[f::5]; treino = [i for i in range(20) if i not in teste]
            b = np.linalg.lstsq(X[treino], y[treino], rcond=None)[0]
            erros += list(y[teste] - X[teste] @ b)
    assert cv["rmse"] == pytest.approx(np.sqrt(np.mean(np.square(erros))), rel=1e-9)
    assert cv["mae"] == pytest.approx(np.mean(np.abs(erros)), rel=1e-9)
