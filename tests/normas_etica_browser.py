"""Aulas de normas e ética (AV02) em Chromium, sem servidor. Rodar na raiz com PYTHONPATH=."""
import json, os, subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

L = json.loads(subprocess.check_output(["node", "-e", 'process.stdout.write(JSON.stringify(require("./static/normas-etica.js").lessons))']))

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
        p.evaluate("Academia.ir('aulas')"); p.evaluate("Academia.segmento('norma')")
        root = p.locator("#normasEtica")
        expect(root).to_be_visible()
        assert p.locator("#statsLab").is_hidden() and p.locator(".layout").is_hidden()
        for i, l in enumerate(L):
            p.select_option("#normasEtica select", str(i))
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), (w, i)
            if w != 390: continue
            root.locator("form button.primary").click()
            expect(root.locator(".resultado")).to_contain_text("Escolha uma resposta")
            root.get_by_label(l["options"][(l["right"] + 1) % 3]).check()
            root.locator("form button.primary").click()
            expect(root.locator(".resultado")).to_contain_text("Ainda não")
            root.get_by_label(l["options"][l["right"]]).check()
            root.locator("form button.primary").click()
            expect(root.locator(".resultado")).to_contain_text("Correto")
        if w == 390:
            p.reload(); p.evaluate("Academia.ir('aulas')"); p.evaluate("Academia.segmento('norma')")
            assert "6 de 6 exercícios corretos" in root.inner_text()
            p.evaluate("Academia.ir('progresso')")
            assert "AV02" in p.locator("#jornada").inner_html()
            p.evaluate("Academia.ir('aulas')"); p.evaluate("Academia.segmento('norma')")
            p.screenshot(path="/tmp/normas390.png")
        assert not errors, errors
        print(w, "ok"); p.close()
