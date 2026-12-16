"""Histórico do CUB no navegador (IndexedDB). Servidor local em 8835.
PYTHONPATH=. CHROMIUM=/usr/bin/google-chrome python tests/e2e/cub_historico.py"""
import json, os
from playwright.sync_api import sync_playwright
falhas = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/google-chrome"), headless=True, args=["--no-sandbox"])
    for w in (320, 390, 768, 1366):
        ctx = b.new_context(viewport={"width": w, "height": 900}, accept_downloads=True); t = ctx.new_page(); erros = []
        t.on("pageerror", lambda e: erros.append(str(e))); t.set_default_timeout(8000)
        t.on("dialog", lambda d: d.accept())
        t.goto("http://localhost:8835"); t.wait_for_timeout(400)
        t.evaluate("""IE.P=IE.novoProjeto('Ensaio CUB');IE.P.custos={evo:{terreno:{valor:1,justificativa:'x'},comercializacao:{valor:1,justificativa:'x'},benfeitorias:[]},inv:{},ref:[]};IE.ir('referencias')""")
        if t.locator("#boletins").count() == 0: falhas.append(f"{w}: sem painel de boletins (rota custos não monta?)"); t.close(); continue
        t.locator("#boletins summary").first.click(); t.wait_for_selector("#boletins article")
        arts = t.locator("#boletins article")
        n = arts.count()
        for i in range(n):                                    # guarda todos os boletins de PE exibidos do projeto escolhido
            t.locator("#boletins article .hist").nth(i).click(); t.wait_for_timeout(150)
        t.wait_for_timeout(300)
        txt = t.inner_text(".historico-cub")
        if "mês(es)" not in txt: falhas.append(f"{w}: série não apareceu: {txt[:120]}")
        t.locator("#boletins article .hist").first.click(); t.wait_for_timeout(200)
        if "Já estava guardado" not in t.locator("#boletins article .hist-msg").first.inner_text(): falhas.append(f"{w}: repetição não foi idempotente")
        # persistência: recarrega e o histórico continua
        t.reload(); t.wait_for_timeout(400)
        t.evaluate("""IE.P=IE.novoProjeto('Ensaio CUB 2');IE.P.custos={evo:{terreno:{valor:1,justificativa:'x'},comercializacao:{valor:1,justificativa:'x'},benfeitorias:[]},inv:{},ref:[]};IE.ir('referencias')""")
        t.locator("#boletins summary").first.click(); t.wait_for_selector(".historico-cub details"); t.wait_for_timeout(300)
        if "mês(es)" not in t.inner_text(".historico-cub"): falhas.append(f"{w}: histórico não persistiu")
        # exportar e conferir o conteúdo
        with t.expect_download() as dl: t.click(".historico-cub .exp")
        j = json.load(open(dl.value.path()))
        if j.get("tipo") != "om-cub-historico" or not j["registros"] or any(r["conferido"] for r in j["registros"]): falhas.append(f"{w}: exportação")
        if any(not r["url"].startswith("https://") for r in j["registros"]): falhas.append(f"{w}: url sem https")
        sobra = t.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
        if sobra > 2: falhas.append(f"{w}: rolagem horizontal {sobra}px")
        if erros: falhas.append(f"{w}: {erros[:2]}")
        ctx.close()
print("FALHAS:", falhas)
raise SystemExit(1 if falhas else 0)
