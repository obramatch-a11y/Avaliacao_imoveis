"""Percurso dos casos integrais em Chromium, sem servidor. Rodar na raiz."""
import json, os, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright

C = json.loads(subprocess.check_output(["node", "-e", 'process.stdout.write(JSON.stringify(require("./static/casos-integrais.js").cases))']))

def route(r):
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
            for k, n in enumerate(c["numbers"]):
                p.fill(f"#casosIntegrais [name=n{k}]", str(round(n[1], 2)).removesuffix(".0").replace(".", ","))
            for k, d in enumerate(c["decisions"]):
                p.check(f'#casosIntegrais [name=d{k}][value="{(d["right"] + 1) % 3}"]')
            root.locator("form button.primary").click()
            assert "incompleta" in root.locator(".resultado").inner_text()
            p.fill("#casosIntegrais [name=justification]", "j" * 90)
            p.fill("#casosIntegrais [name=defense]", "d" * 90)
            root.locator("form button.primary").click()
            assert "erro crítico" in root.locator(".resultado").inner_text()
            for k, d in enumerate(c["decisions"]):
                p.check(f'#casosIntegrais [name=d{k}][value="{d["right"]}"]')
            root.locator("form button.primary").click()
            assert "Nota 10/10 · aprovado" in root.locator(".resultado").inner_text(), (i, root.locator(".resultado").inner_text())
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
