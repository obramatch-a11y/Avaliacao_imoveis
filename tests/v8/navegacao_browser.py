"""V8 · navegação: abas do projeto, Vistoria, aliases, trilha e paleta. Requer servidor em 127.0.0.1:8765 e Chrome."""
from playwright.sync_api import sync_playwright
erros = []
def ok(c, m):
    print(("OK  " if c else "FALHA ") + m)
    if not c: erros.append(m)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_context(viewport={"width": 1366, "height": 800}).new_page()
    js = []; pg.on("pageerror", lambda e: js.append(str(e)))
    pg.goto("http://127.0.0.1:8765/base#projetos"); pg.wait_for_timeout(1200)
    ok(pg.inner_text("#top .crumb").replace("\n", " ").strip() == "/ Projetos", "sem projeto: trilha mostra apenas Projetos")
    ok(not pg.locator("#projNome").is_visible(), "sem projeto: campo de nome oculto")
    pg.click("#pNovo"); pg.wait_for_timeout(500)
    pg.fill("#projNome", "Apartamento em Piedade"); pg.dispatch_event("#projNome", "change")
    pg.evaluate("location.hash='modelo'"); pg.wait_for_timeout(600)
    abas = pg.locator("#tabs .t1 button").all_inner_texts()
    ok("Academia" not in abas and "Licitações" not in abas, "abas do projeto sem Academia/Licitações: %s" % abas)
    ok("Vistoria" in abas and "Diagnóstico" not in abas, "aba Vistoria presente")
    ok(pg.locator("#crC").inner_text() == "Modelagem", "trilha com projeto termina em Modelagem")
    for h, esperado in [("vistoria", "diagnostico"), ("diagnostico", "diagnostico"), ("configuracoes", "nuvem"), ("nuvem", "nuvem")]:
        pg.evaluate("location.hash='%s'" % h); pg.wait_for_timeout(400)
        ok(pg.evaluate("IE.atual") == esperado, "rota #%s resolve para %s" % (h, esperado))
    pg.evaluate("location.hash='vistoria'"); pg.wait_for_timeout(300)
    ok("Vistoria e diagnóstico construtivo" in pg.inner_text("#view h1"), "título interno da Vistoria")
    pg.keyboard.press("Control+k"); pg.wait_for_timeout(200)
    pg.fill("#palette input", "vistoria"); ok(pg.locator("#palette section a").all_inner_texts() == ["Vistoria"], "paleta encontra Vistoria")
    pg.fill("#palette input", "configuracoes"); ok("Configurações" in pg.locator("#palette section a").all_inner_texts(), "paleta encontra Configurações sem acento")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
    ok(not pg.evaluate("document.querySelector('#palette').open"), "Escape fecha a paleta")
    ok(not js, "sem erros JavaScript: %s" % js)
    b.close()
raise SystemExit(1 if erros else 0)
