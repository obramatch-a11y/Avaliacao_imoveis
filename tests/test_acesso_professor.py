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


def test_sincronizacao_privada(monkeypatch):
    import httpx
    import json
    monkeypatch.setenv("SESSION_SECRET", "teste-local-" * 4)
    monkeypatch.setattr(conta, "cofre_disponivel", lambda: True)
    client = TestClient(main.app)
    url = "/auth/professor/caderno"
    assert client.get(url).status_code == 401
    client.cookies.set(conta.COOKIE, conta.criar_sessao(dict(sub="11", nome="A")))
    assert client.get(url, headers={"X-Caderno":conta.acesso_professor("22")["id"]}).status_code == 403
    client.headers["X-Caderno"] = conta.acesso_professor("11")["id"]
    docs = {}

    async def chamar(method, sub, corpo=None, params=None, *, professor):
        assert sub == "11" and professor
        if method == "GET":
            return httpx.Response(200,json=docs) if docs else httpx.Response(404)
        assert method == "PATCH"
        if not docs:
            assert params == {"currentDocument.exists":"false"}
        elif params != {"currentDocument.updateTime":docs["updateTime"]}:
            return httpx.Response(400,json={"error":{"status":"FAILED_PRECONDITION"}})
        docs.update(corpo, updateTime=str(int(docs.get("updateTime", "0"))+1))
        return httpx.Response(200,json=docs)

    monkeypatch.setattr(conta, "_chamar", chamar)
    assert client.get(url).json() == {"registro":None,"versao":""}
    payload = {"registro":"texto sem cifra","versao":""}
    assert client.put(url,json=payload).status_code == 422
    assert client.put(url,content=b"x"*950001).status_code == 413
    payload["registro"] = json.dumps(dict(v=1,salt="0,"*15+"1",iv="0,"*11+"2",cipher="1,"*30+"2"))
    assert client.put(url,json=payload).status_code == 200
    assert client.put(url,json=payload).status_code == 409
    payload["versao"] = "1"
    r = client.get(url)
    assert "no-store" in r.headers["cache-control"] and r.json() == payload
    assert client.put(url,json=payload).json()["versao"] == "2"
    assert client.put(url,json=payload).status_code == 409
