"""Com servidor local em 8835. Não transmite perguntas ao provedor."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--no-sandbox"])
    for w in (320, 360, 390, 430, 768, 1366):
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
        page.locator(".study-tools").evaluate("el=>el.open=true")
        page.select_option(".switch", "m06b")
        page.wait_for_selector(".omprof .lab output:has-text('8.000')")
        page.get_by_text("Tempo de estudo desta aula", exact=True).click()
        page.get_by_text("Iniciar bloco", exact=True).click()
        page.wait_for_timeout(1700)
        page.get_by_text("Parar e salvar", exact=True).click()
        page.wait_for_selector(".omprof details output:has-text('salvo no caderno')")
        assert "0 min 0 s" not in page.locator(".omprof details output").first.inner_text()
        page.get_by_text("Perguntar ao Professor IA", exact=True).click()
        page.fill(".tutor textarea", "Como calcular?")
        page.click(".tutor button")
        page.wait_for_function("document.querySelector('.tutor output').textContent.includes('Orientação local')")
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        page.get_by_role("button",name="Escritório virtual",exact=True).click()
        page.locator(".casos-v5").evaluate("node=>node.open=true")
        for i in range(1,11):
            page.locator(".casos-v5 select").first.select_option(str(i))
            page.locator(".dossie").evaluate("node=>node.open=true")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (w,i)
        assert not errors, errors
        print(w, "OK", flush=True)
        page.close()
    browser.close()
