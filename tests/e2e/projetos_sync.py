"""Executar localmente com PYTHONPATH=. e CHROMIUM definidos, porta 8835 livre."""
import os
import threading
from unittest.mock import patch
import httpx
import uvicorn
from playwright.sync_api import sync_playwright
from app import conta, main

url = "http://127.0.0.1:8835/"
docs = {}
offline = False
original = httpx.AsyncClient.request


async def fire(self, method, address, **kwargs):
    if not str(address).startswith("https://firestore.googleapis.com/"):
        return await original(self, method, address, **kwargs)
    if offline:
        return httpx.Response(503,request=httpx.Request(method,address))
    name = address.split("/v1/")[1]
    def reply(data, code=200):
        return httpx.Response(code, json=data, request=httpx.Request(method,address))
    if method == "GET":
        if name.endswith("/avaliacoes"):
            return reply({"documents":[v for k,v in docs.items() if k.rsplit("/",1)[0] == name]})
        return reply(docs[name]) if name in docs else reply({},404)
    ops = kwargs["json"]["writes"]
    first = ops[0]
    pid = first["update"]["name"]
    base = docs.get(pid,{}).get("updateTime")
    if first["currentDocument"] != ({"updateTime":base} if base else {"exists":False}):
        return reply({},409)
    stamp = str(int(base or "0")+1)
    for op in ops:
        if "delete" in op:
            docs.pop(op["delete"],None)
        else:
            doc = op["update"]
            docs[doc["name"]] = dict(doc,updateTime=stamp)
    return reply({"writeResults":[{"updateTime":stamp}]})


async def token(*args):
    return "teste"


def login(pg, sub):
    pg.context.clear_cookies()
    pg.context.add_cookies([dict(url=url,name=conta.COOKIE,
        value=conta.criar_sessao(dict(sub=sub,nome="Teste",email="teste@example.org")))])
    pg.goto(url+"#projetos")
    pg.reload()
    pronto(pg)


def pronto(pg):
    pg.wait_for_selector("#syncProjetos output:has-text('concluída')",timeout=12000)


with patch.dict(os.environ, SESSION_SECRET="teste-somente-"*3, GOOGLE_CLIENT_ID="teste"), \
     patch.object(conta,"_conta_servico",return_value={"project_id":"teste"}), \
     patch.object(conta,"_token_acesso",token), patch.object(httpx.AsyncClient,"request",fire), \
     sync_playwright() as pw:
    server = uvicorn.Server(uvicorn.Config(main.app,host="127.0.0.1",port=8835,log_level="error"))
    threading.Thread(target=server.run,daemon=True).start()
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--no-sandbox"])
    a,b = [browser.new_page(viewport={"width":w,"height":840}) for w in (1366,320)]
    errors = []
    for pg in (a,b):
        pg.on("pageerror",lambda e:errors.append(str(e)))
        pg.set_default_timeout(6500)
    a.goto(url+"#projetos")
    a.click("#pNovo")
    login(a,"101")
    assert a.evaluate("IE.indice().length") == 0
    a.click("#pNovo")
    a.evaluate("""() => {
        IE.P.nome="Simulação Recife";
        IE.P.amostras=[IE.amostraDeRegistro({id:1,fonte:'teste',valor_total:430000,alerta:'OK'})];
        IE.salvar(true);
    }""")
    a.wait_for_function("IE.estSalvar==='salvo'")
    pronto(a)
    assert "Simulação Recife" in a.inner_text(".project-list tbody")
    assert a.input_value('[data-k="nome"]') == "Simulação Recife"
    assert docs and "Recife" not in str(docs)
    login(b,"101")
    assert b.evaluate("IE.indice()[0].n") == 1
    assert b.evaluate("document.documentElement.scrollWidth<=innerWidth")
    b.evaluate("IE.abrir(IE.indice()[0].id);IE.render()")
    assert b.evaluate("IE.P.amostras[0].valor_total") == 430000
    offline = True
    b.evaluate("IE.P.nome='Celular';IE.salvar(true)")
    b.wait_for_selector("#syncProjetos [data-erros] p")
    offline = False
    a.evaluate("IE.P.nome='Desktop';IE.salvar(true)")
    a.wait_for_function("IE.estSalvar==='salvo'")
    pronto(a)
    b.evaluate("window.dispatchEvent(new Event('online'))")
    b.on("dialog",lambda dialog:dialog.accept())
    b.get_by_text("Manter as duas versões").click()
    pronto(b)
    assert sorted(b.evaluate("IE.indice().map(x=>x.nome)")) == ["Celular (cópia)","Desktop"]
    login(a,"202")
    assert a.evaluate("IE.indice().length") == 0
    login(a,"101")
    assert a.evaluate("IE.indice().length") == 2
    assert not errors,errors
    print("OK")
    browser.close()
    server.should_exit = True
