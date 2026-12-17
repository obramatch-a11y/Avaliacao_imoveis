"""Percurso dos casos integrais em Chromium, sem servidor. Rodar na raiz."""
import json, os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

from app import academia_correcao as servidor

C = servidor.CASOS  # gabarito só existe no servidor; o navegador recebe apenas o público
OFFLINE = False


def route(r):
    u = r.request.url
    if "/api/academia/casos/" in u:
        if OFFLINE: return r.abort()
        i = int(u.split("/api/academia/casos/")[1].split("/")[0])
        return r.fulfill(status=200, content_type="application/json", body=json.dumps(servidor.corrigir(i, json.loads(r.request.post_data))))
    f = Path(r.request.url.split("?")[0].replace("http://localhost/", ""))
    if f.is_file() and f.resolve().is_relative_to(Path("static").resolve()): r.fulfill(path=f)
    else: r.fulfill(status=503, body="{}")

with sync_playwright() as api:
    browser = api.chromium.launch(executable_path=os.getenv("CHROMIUM") or None, args=["--no-sandbox"])
    for w in [320, 360, 390, 768, 1024, 1366, 1920]:
        p = browser.new_page(viewport=dict(width=w, height=860)); errors = []
        p.on("pageerror", lambda e: errors.append(e.message))
        p.route("**/*", route); p.goto("http://localhost/static/estudo.html")
        root = p.locator("#casosIntegrais")
        p.evaluate("Academia.ir('casos')")
        for i, c in enumerate(C):
            p.select_option("#casoIntegral", str(i))
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), (w, i)
            if w != 390: continue
            for k, n in enumerate(c["numeros"]):
                p.fill(f"#casosIntegrais [name=n{k}]", str(round(n["esperado"], 2)).removesuffix(".0").replace(".", ","))
            for k, d in enumerate(c["decisoes"]):
                p.check(f'#casosIntegrais [name=d{k}][value="{(d["correta"] + 1) % 3}"]')
            root.locator("form button.primary").click()
            expect(root.locator(".resultado")).to_contain_text("incompleta")
            p.fill("#casosIntegrais [name=justification]", "j" * 90)
            p.fill("#casosIntegrais [name=defense]", "d" * 90)
            root.locator("form button.primary").click()
            expect(root.locator(".resultado")).to_contain_text("erro crítico")
            if i == 0:
                OFFLINE = True
                root.locator("form button.primary").click()
                expect(root.locator(".resultado")).to_contain_text("precisa de internet")
                assert root.locator("[name=justification]").input_value() == "j" * 90  # rascunho preservado
                OFFLINE = False
                assert not any("gabarito" in (x or "") for x in [p.content()])
            for k, d in enumerate(c["decisoes"]):
                p.check(f'#casosIntegrais [name=d{k}][value="{d["correta"]}"]')
            root.locator("form button.primary").click()
            expect(root.locator(".resultado")).to_contain_text("Nota 10/10 · aprovado")
            with p.expect_download() as dl: root.get_by_text("Baixar base").click()
            assert dl.value.suggested_filename.endswith(".csv")
        if w == 390:
            p.reload(); p.evaluate("Academia.ir('casos')")
            assert "10 de 10 casos aprovados" in root.inner_text()
            assert "Demonstrado em prática" in p.locator("#jornada").inner_html()
            p.evaluate("Academia.ir('progresso')")
            p.screenshot(path="/tmp/jornada390.png")
        assert not errors, errors
        print(w, "ok"); p.close()
