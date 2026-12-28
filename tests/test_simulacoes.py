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
    assert ids[0] == "base" and "agrupar" in ids and "sem_Área" in ids and "dep_transf" in ids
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


def test_codigos_alocados_substituem_indicadoras():
    import random
    random.seed(2)
    b = ["B%d" % i for i in range(20)]
    niv = {x: random.uniform(1500, 6000) for x in b}
    regs = []
    for i in range(80):
        x = random.choice(b); a = random.uniform(50, 300)
        regs.append({"id": i + 1, "area": a, "bairro": x, "vu": niv[x] + random.gauss(0, 300)})
    V = [{"nome": "VU", "campo": "vu", "tipo": "continua", "papel": "dependente"}, {"nome": "Área", "campo": "area", "tipo": "continua", "papel": "independente"},
         {"nome": "Bairro", "campo": "bairro", "tipo": "nominal", "papel": "independente"}]
    r = simular(regs, V, None)
    al = [c for c in r["cenarios"] if c["id"].startswith("alocado_Bairro_")]
    assert len(al) == 4 and all(c["k"] == 2 and c["n"] == 80 for c in al)
    assert all(c["aplica_variavel"]["tipo"] == "ordinal" and len(c["aplica_variavel"]["mapa"]) == len({r["bairro"] for r in regs}) for c in al)
    # o código ordena os bairros pelo valor mediano
    assert max(al[-1]["aplica_variavel"]["mapa"].values()) == 6
    # e o modelo com o mapa aplicado roda no motor normal (ordinal exige justificativa)
    from app.modelagem import ajustar_modelo
    av = al[1]["aplica_variavel"]
    V2 = [dict(v, tipo="ordinal", mapa=av["mapa"], justificativa=av["justificativa"]) if v["nome"] == "Bairro" else v for v in V]
    m = ajustar_modelo(regs, V2, None)
    assert m["modelo"]["k"] == 2 and m["modelo"]["r2_ajustado"] > 0.8


def test_proxy_por_categoria_exige_fonte():
    import pytest
    from app.modelagem import EspecificacaoInvalida, ajustar_modelo
    regs = [{"id": i, "area": 50 + i, "bairro": "A" if i % 2 else "B", "vu": 1000 + i} for i in range(20)]
    V = [{"nome": "VU", "campo": "vu", "tipo": "continua", "papel": "dependente"}, {"nome": "Área", "campo": "area", "tipo": "continua", "papel": "independente"},
         {"nome": "Bairro", "campo": "bairro", "tipo": "proxy", "papel": "independente", "mapa": {"A": 3200, "B": 4100}}]
    with pytest.raises(EspecificacaoInvalida):
        ajustar_modelo(regs, V, None)
    V[2]["justificativa"] = "Renda média por bairro — IBGE (exemplo)"
    assert ajustar_modelo(regs, V, None)["modelo"]["k"] == 2


def test_boxcox_detecta_log_e_chauvenet():
    import math
    import random
    from app.diagnosticos_extra import boxcox, chauvenet
    random.seed(5)
    x = [random.uniform(1, 10) for _ in range(120)]
    y = [math.exp(0.3 * a + random.gauss(0, 0.15)) * 1000 for a in x]
    r = boxcox(y, {"x": x})
    assert r and abs(r["lambda"]) <= 0.5 and r["sugerida"] in ("ln", "raiz", "inversa da raiz")
    yl = [3 * a + random.gauss(0, 4) + 50 for a in x]
    assert boxcox(yl, {"x": x})["sugerida"] == "nenhuma"
    assert chauvenet([10, 11, 10, 12, 11, 10, 11, 90], list(range(8))) == [7]
    assert chauvenet([10, 11, 10, 12, 11, 10, 11, 12], list(range(8))) == []
    assert boxcox([1, -2, 3], {"x": [1, 2, 3]}) is None
