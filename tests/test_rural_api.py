from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_parcelas_e_inversa():
    p = dict(modo="vti", base=1000, vbr=200, vbnr=300, aa=50, pa=80)
    url = "/api/custos/rural"
    assert client.post(url, json=p).json()["valor"] == 1470
    assert client.post(url, json=dict(p, modo="vtn", base=1470)).json()["valor"] == 1000
    del p["pa"]
    assert client.post(url, json=p).status_code == 422


def test_conflito_visivel():
    for n in [True, 1.5, -1, None, 8]:
        res = client.post("/api/custos/rural", json=dict(modo="amostra", n=n, k=3))
        if n == 8:
            assert res.json()["grau_item"] == "I" and res.json()["avisos"]
        else:
            assert res.status_code == 422
