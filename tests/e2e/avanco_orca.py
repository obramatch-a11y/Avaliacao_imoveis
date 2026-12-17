"""Servidor em 8836, respostas públicas preservadas em PNCP_JSON e CAIXA_JSON."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--no-sandbox"])
    for width in [390,320,360,430,768,1366]:
        p=b.new_page(viewport={"width":width,"height":850})
        errors=[]
        p.on("pageerror",lambda e:errors.append(str(e)))
        p.set_default_timeout(7000)
        p.route("**/api/pncp/painel",lambda r:r.fulfill(path=os.environ["PNCP_JSON"],content_type="application/json"))
        p.route("**/api/custos/caixa/referencias?*",lambda r:r.fulfill(path=os.environ["CAIXA_JSON"],content_type="application/json"))
        p.goto("http://127.0.0.1:8836/#academia")
        def login(action):
            p.fill("[name=student]","Teste")
            p.fill("[name=secret]","ensaio-sintetico")
            p.click(".omprof button[value=new]" if action=="new" else ".omprof form button:first-of-type")
            p.wait_for_selector(".journey")
        login("new")
        def submit(value,choice,command=False):
            p.fill(".exam [name=result]",value)
            p.locator(".exam label",has_text=choice).click()
            p.fill(".exam textarea","Minha memória de cálculo para este exercício.")
            if command:
                p.fill(".ask input","/corrigir")
                p.click(".ask button")
            else:p.click(".exam button")
        submit("412000","O preço mínimo",True)
        p.wait_for_selector(".correction strong:has-text('7/10')")
        assert p.locator("progress").get_attribute("value")=="0"
        p.click(".onward")
        submit("416000","A variação do índice",True)
        p.wait_for_selector('progress[value="1"]')
        p.fill(".ask input","/continuar")
        p.click(".ask button")
        p.wait_for_function("document.querySelector('.switch')?.value==='m01b'")
        submit("6,45","A variação de uma revenda")
        p.wait_for_selector('progress[value="2"]')
        p.click(".onward")
        p.wait_for_function("document.querySelector('.switch')?.value==='m02'")
        p.reload()
        login("old")
        assert p.input_value(".switch")=="m02"
        assert p.locator("progress").get_attribute("value")=="2"
        print(width,"progress OK",flush=True)
        p.goto("http://127.0.0.1:8836/#licitacoes")
        p.get_by_role("button",name="Serviços SINAPI").click()
        p.fill(".pn-filters input[type=search]","100269")
        p.get_by_text("Orçar este serviço",exact=True).first.click()
        p.locator(".pn-body article input[inputmode=decimal]").first.fill("3")
        p.locator(".quote").first.click()
        p.locator(".send").first.wait_for()
        assert "6,18" in p.locator(".pn-body article").first.inner_text()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.locator(".send").first.click()
        p.wait_for_selector("[data-i='0'][data-j='0']")
        p.click("[data-i='0'][data-j='0']")
        assert p.evaluate("IE.P.oficina.budget.lines[0].accepted")=="100269"
        p.goto("http://127.0.0.1:8836/#licitacoes")
        p.get_by_role("button",name="Serviços SINAPI").click()
        p.fill(".pn-filters input[type=search]","88489")
        p.get_by_text("Orçar este serviço",exact=True).first.click()
        p.locator(".pn-body article input[inputmode=decimal]").first.fill("10")
        p.locator(".quote").first.click()
        p.locator(".send").first.wait_for()
        assert "140,50" in p.locator(".pn-body article").first.inner_text()
        p.locator(".send").first.click()
        p.wait_for_selector("[data-i='1'][data-j='0']")
        assert p.evaluate("IE.P.oficina.budget.lines.map(x=>x.accepted||null)")==["100269",None]
        assert p.evaluate("IE.P.oficina.versions.at(-1).lines.length")==1
        p.click("[data-i='1'][data-j='0']")
        assert "146,68" in p.locator(".oficina aside").first.inner_text()
        assert not errors,errors
        print(width,"budget OK",flush=True)
        p.close()
    b.close()
