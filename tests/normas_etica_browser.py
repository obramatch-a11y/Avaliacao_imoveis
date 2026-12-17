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
            box = root.locator(".ap-box"); expect(box).to_be_visible(); assert box.locator("fieldset").count() == 6
            box.get_by_role("button", name="Corrigir e ver minha nota").click()
            expect(box.locator(".ap-nota")).to_contain_text("Responda a questão 1")
            r = p.evaluate("""(()=>{const st=JSON.parse(localStorage.getItem('obramatch.academia.normas.v1'));const i=st.i;
              return AvaliacaoPratica.prova(i,st.pratica[i].seed,'normas').map(q=>q.tipo==='calc'?q.resposta.toFixed(4).replace('.',','):q.tipo==='mc'?q.opcoes.findIndex(o=>o[1]):(q.certo?'V':'F'))})()""")
            for k, v in enumerate(r):
                f = box.locator("fieldset").nth(k)
                if isinstance(v, int): f.locator("input[type=radio]").nth((v + 1) % 4).check()
                elif v in ("V", "F"): f.locator(f'input[value="{"F" if v == "V" else "V"}"]').check()
                else: f.locator("input[inputmode=decimal]").fill("1")
            box.get_by_role("button", name="Corrigir e ver minha nota").click()
            expect(box.locator(".ap-nota")).to_contain_text("0 de 6")
            box.get_by_role("button", name="Refazer com outros números").click()
            box = root.locator(".ap-box")
            r = p.evaluate("""(()=>{const st=JSON.parse(localStorage.getItem('obramatch.academia.normas.v1'));const i=st.i;
              return AvaliacaoPratica.prova(i,st.pratica[i].seed,'normas').map(q=>q.tipo==='calc'?q.resposta.toFixed(4).replace('.',','):q.tipo==='mc'?q.opcoes.findIndex(o=>o[1]):(q.certo?'V':'F'))})()""")
            for k, v in enumerate(r):
                f = box.locator("fieldset").nth(k)
                if isinstance(v, int): f.locator("input[type=radio]").nth(v).check()
                elif v in ("V", "F"): f.locator(f'input[value="{v}"]').check()
                else: f.locator("input[inputmode=decimal]").fill(v)
            box.get_by_role("button", name="Corrigir e ver minha nota").click()
            expect(box.locator(".ap-nota")).to_contain_text("Aprovado")
        if w == 390:
            p.reload(); p.evaluate("Academia.ir('aulas')"); p.evaluate("Academia.segmento('norma')")
            assert "6 de 6 exercícios corretos" in root.inner_text()
            p.evaluate("Academia.ir('progresso')")
            assert "AV02" in p.locator("#jornada").inner_html()
            p.evaluate("Academia.ir('aulas')"); p.evaluate("Academia.segmento('norma')")
            p.screenshot(path="/tmp/normas390.png")
        assert not errors, errors
        print(w, "ok"); p.close()
