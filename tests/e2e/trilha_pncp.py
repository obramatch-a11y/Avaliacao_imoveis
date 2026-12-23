"""Servidor local 8836. Caderno descartável e amostra pública do endpoint."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--no-sandbox"])
    for w in [390,320,360,430,768,1366]:
        p=b.new_page(viewport={"width":w,"height":880})
        errors=[]
        p.on("pageerror",lambda err:errors.append(str(err)))
        p.set_default_timeout(12000)
        p.goto("http://127.0.0.1:8836/")
        p.locator(".start-paths a").first.click()
        p.fill("[name=student]","Teste")
        p.fill("[name=secret]","ensaio-sintetico")
        p.click(".omprof button[value=new]")
        p.wait_for_selector(".study-banner progress")
        if w==390:p.screenshot(path="/tmp/trilha.png")
        p.click(".study-map summary")
        assert p.locator(".study-map button").count()==32
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.click(".study-banner button")
        p.wait_for_function("document.querySelector('.switch')?.value==='m01'")
        p.fill(".exam [name=result]","412000")
        p.locator(".exam label",has_text="A variação do índice").click()
        p.fill(".exam textarea","Atualizar o índice não confirma o mercado.")
        p.click(".exam button")
        p.wait_for_selector('progress[value="1"]')
        p.click(".onward")
        p.wait_for_function("document.querySelector('.switch')?.value==='m01b'")
        p.goto("http://127.0.0.1:8836/#licitacoes")
        p.wait_for_selector(".pn-body article")
        p.get_by_role("button",name="De onde vieram").click()
        if w==390:p.screenshot(path="/tmp/licitacoes.png")
        first=p.locator(".pn-body article div").first.inner_text().split()[1]
        p.fill(".pn-body input",first)
        assert first in p.locator(".pn-body article").first.inner_text()
        p.get_by_role("button",name="Serviços SINAPI").click()
        code=p.locator(".pn-body article strong").first.inner_text().split()[0]
        p.fill(".pn-body input",code)
        assert code in p.locator(".pn-body article strong").first.inner_text()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors,errors
        print(w,"OK",flush=True)
        p.close()
    b.close()
