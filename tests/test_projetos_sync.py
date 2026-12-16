from fastapi.testclient import TestClient
from app import conta, main, projetos_sync as sync


def test_isolamento(monkeypatch):
    monkeypatch.setenv("SESSION_SECRET", "somente-para-teste-" * 3)
    monkeypatch.setattr(conta,"_conta_servico",lambda:None)
    client = TestClient(main.app)
    url = "/auth/projetos"
    assert client.get(url).status_code == 401
    assert client.post(url+"/acesso").status_code == 401
    client.cookies.set(conta.COOKIE,conta.criar_sessao({"sub":"101","nome":"Teste"}))
    res = client.post(url+"/acesso")
    assert res.status_code == 200 and "no-store" in res.headers["cache-control"]
    assert res.json()["chave"] != conta.acesso_professor("101")["chave"]
    assert client.put(url+"/projeto1",headers={"X-Conta":sync.identidade("202")}).status_code == 403
    client.headers["X-Conta"] = res.json()["conta"]
    assert client.get(url+"/abc").status_code == 422
    assert client.get(url).status_code == 503


def test_commit_atomico():
    nome = "projetos/exemplo"
    dados = "a"*(sync.BLOCO*2+1)
    ops = sync.escritas(nome,"",dados,0)
    assert len(ops)==3 and ops[0]["currentDocument"] == {"exists":False}
    assert "".join(op["update"]["fields"]["bloco"]["stringValue"] for op in ops)==dados
    ops = sync.escritas(nome,"anterior","x"*50,3)
    assert ops[0]["currentDocument"]=={"updateTime":"anterior"}
    assert ops[1:]==[{"delete":nome+"/blocos/1"},{"delete":nome+"/blocos/2"}]
