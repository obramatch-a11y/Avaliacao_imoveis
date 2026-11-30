import random

from fastapi.testclient import TestClient

from app.main import app
from app.simulacoes import simular


def _base():
    random.seed(1)
    regs = []
    for i in range(60):
        b = random.choice("ABCD") if i < 48 else random.choice(["R%d" % j for j in range(12)])
        a = random.uniform(50, 300)
        regs.append({"id": i + 1, "area": a, "bairro": b, "quartos": random.randint(1, 4), "vu": 3000 + 2 * a + (500 if b == "A" else 0) + random.gauss(0, 400)})
    V = [{"nome": "VU", "campo": "vu", "tipo": "continua", "papel": "dependente", "transformacao": "nenhuma"},
         {"nome": "Área", "campo": "area", "tipo": "continua", "papel": "independente", "transformacao": "nenhuma"},
         {"nome": "Bairro", "campo": "bairro", "tipo": "nominal", "papel": "independente", "transformacao": "nenhuma"},
         {"nome": "Quartos", "campo": "quartos", "tipo": "discreta", "papel": "independente", "transformacao": "nenhuma"}]
    return regs, V


def test_cenarios_basicos():
    regs, V = _base()
    r = simular(regs, V, None)
    ids = [c["id"] for c in r["cenarios"]]
    assert ids[0] == "base" and "agrupar" in ids and "sem_Área" in ids and "dep_ln" in ids
    ag = next(c for c in r["cenarios"] if c["id"] == "agrupar")
    base = r["base"]
    assert ag["k"] < base["k"]            # agrupar reduz colunas
    assert ag["n"] == base["n"]
    assert r["aviso"]


def test_remocao_nao_altera_entrada():
    regs, V = _base()
    import copy
    a, b = copy.deepcopy(regs), copy.deepcopy(V)
    simular(regs, V, None)
    assert regs == a and V == b


def test_endpoint():
    regs, V = _base()
    c = TestClient(app)
    r = c.post("/api/simulacoes", json={"registros": regs, "variaveis": V})
    assert r.status_code == 200 and r.json()["cenarios"][0]["id"] == "base"
    assert c.post("/api/simulacoes", json={"registros": regs, "variaveis": []}).status_code in (422, 500)
