"""Com servidor local em 8835. Não transmite perguntas ao provedor."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--no-sandbox"])
    for w in (320, 390, 1366):
        page = browser.new_page(viewport=dict(width=w,height=860))
        page.set_default_timeout(6500)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto("http://127.0.0.1:8835/static/estudo.html")
        page.fill("#oficinaCub [name=resposta]", "327018")
        page.click("#oficinaCub button")
        assert "Correto" in page.inner_text("#oficinaCub output")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.goto("http://127.0.0.1:8835/")
        page.wait_for_selector("#pNovo")
        page.evaluate("IE.P=IE.novoProjeto('Teste');IE.ir('academia')")
        page.get_by_role("button", name="Professor", exact=True).click()
        page.fill(".omprof [name=student]", "Teste")
        page.fill(".omprof [name=secret]", "ensaio-sintetico")
        page.click(".omprof button[value=new]")
        page.get_by_text("Perguntar ao Professor IA", exact=True).click()
        page.fill(".tutor textarea", "Como calcular?")
        page.click(".tutor button")
        page.wait_for_function("document.querySelector('.tutor output').textContent.includes('Orientação local')")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert not errors, errors
        print(w, "OK", flush=True)
        page.close()
    browser.close()
