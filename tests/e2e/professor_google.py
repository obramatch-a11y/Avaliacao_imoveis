"""Servidor local na porta 8835 com o mesmo SESSION_SECRET de teste."""
import os
from playwright.sync_api import sync_playwright
from app import conta

url = "http://127.0.0.1:8835/"
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--no-sandbox"])
    page = browser.new_page(viewport={"width": 320, "height": 850})
    page.set_default_timeout(8000)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))

    def abrir(sub):
        token = conta.criar_sessao(dict(sub=sub, nome="Teste", email="teste@example.org"))
        page.context.add_cookies([dict(name=conta.COOKIE, value=token, url=url)])
        page.goto(url)
        page.wait_for_selector("#pNovo")
        page.get_by_role("link", name="Academia", exact=True).click()
        page.get_by_role("button", name="Professor", exact=True).click()
        page.locator(".study-tools").evaluate("el=>el.open=true")
        page.wait_for_selector(".omprof .switch")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        return page.input_value(".omprof .switch")

    assert abrir("A") == "m01"
    page.locator(".study-tools").evaluate("el=>el.open=true")
    page.select_option(".switch", "m06b")
    page.wait_for_selector(".omprof .lab output:has-text('8.000')")
    assert abrir("B") == "m01"
    assert abrir("A") == "m06b"
    with page.expect_navigation():
        page.click("#bSair")
    page.get_by_role("button", name="Professor", exact=True).click()
    page.wait_for_selector(".omprof [name=student]")
    assert not page.locator(".omprof .switch").count()
    assert not errors, errors
    browser.close()
    print("OK")
