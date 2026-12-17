"""Dois contextos independentes. Apenas o armazenamento remoto é simulado."""
import os
from playwright.sync_api import sync_playwright
from app import conta

url = "http://127.0.0.1:8835/"
cloud = {"versao":"", "registro":None}
offline = False

def responder(route):
    req = route.request
    if offline:
        return route.fulfill(status=503, json={})
    if req.method == "PUT":
        data = req.post_data_json
        assert "m06b" not in data["registro"]
        if cloud["versao"] != data["versao"]:
            return route.fulfill(status=409, json={})
        cloud.update(versao="2026-12-16T15:00:%02dZ" % (int(cloud["versao"][-3:-1] or 0)+1),
                     registro=data["registro"])
    route.fulfill(json=cloud)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--no-sandbox"])
    errors = []

    def abrir(w):
        page = browser.new_page(viewport={"width":w, "height":850})
        page.on("pageerror",lambda err: errors.append(str(err)))
        page.set_default_timeout(8000)
        token = conta.criar_sessao(dict(sub="123", nome="Teste", email="teste@example.org"))
        page.context.add_cookies([dict(name=conta.COOKIE,value=token,url=url)])
        page.route("**/auth/professor/caderno",responder)
        page.goto(url)
        page.wait_for_selector("#pNovo")
        page.evaluate("IE.P=IE.novoProjeto('Teste');IE.ir('academia')")
        page.get_by_role("button",name="Professor",exact=True).click()
        page.wait_for_selector("[data-sync]:has-text('Sincronizado')")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        return page

    a = abrir(1366)
    a.locator(".study-tools").evaluate("el=>el.open=true")
    a.select_option(".switch","m06b")
    a.wait_for_selector(".lab output:has-text('8.000')")
    a.wait_for_selector("[data-sync]:has-text('Sincronizado')")
    b = abrir(320)
    assert b.input_value(".switch") == "m06b"
    offline = True
    b.locator(".study-tools").evaluate("el=>el.open=true")
    b.select_option(".switch","m02")
    b.wait_for_selector("[data-sync]:has-text('apenas neste navegador')")
    offline = False
    b.evaluate("window.dispatchEvent(new Event('online'))")
    b.wait_for_selector("[data-sync]:has-text('Sincronizado')")
    a.locator(".study-tools").evaluate("el=>el.open=true")
    a.select_option(".switch","m03")
    a.wait_for_selector("[data-sync]:has-text('Outro dispositivo')")
    a.click("[data-refresh]")
    a.wait_for_selector("[data-local]:visible")
    assert a.input_value(".switch") == "m03"
    a.on("dialog",lambda d:d.accept())
    a.click("[data-refresh]")
    a.wait_for_function("document.querySelector('.switch').value==='m02'")
    assert not errors, errors
    browser.close()
    print("OK")
