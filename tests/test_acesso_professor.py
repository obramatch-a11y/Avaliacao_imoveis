from fastapi.testclient import TestClient
from app import conta, main


def test_acesso_professor(monkeypatch):
    monkeypatch.setenv("SESSION_SECRET", "teste-local-" * 4)
    client = TestClient(main.app)
    assert client.post("/auth/professor").status_code == 401

    def abrir(sub, nome):
        token = conta.criar_sessao(dict(sub=sub, nome=nome))
        client.cookies.set(conta.COOKIE, token)
        r = client.post("/auth/professor")
        assert r.status_code == 200 and "no-store" in r.headers["cache-control"]
        return r.json()

    a = abrir("1", "A")
    b = abrir("2", "A")
    assert a["id"] != b["id"] and a["chave"] != b["chave"]
    assert abrir("1", "B") == {**a, "nome": "B"}
