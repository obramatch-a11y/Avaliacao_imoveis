"""Evolutivo · NBR 12721: aviso do CUB sem parcelas (8.3.5), caixa de parcelas, faixa 5.7.3 e assistente de
projeto-padrão, em 320, 390 e 1366 px. Servidor local em 8835."""
from playwright.sync_api import sync_playwright
falhas = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    for w in (320, 390, 1366):
        t = b.new_page(viewport={"width": w, "height": 900}); erros = []
        t.on("pageerror", lambda e: erros.append(str(e))); t.set_default_timeout(8000)
        t.goto("http://localhost:8835"); t.wait_for_timeout(400)
        t.evaluate("""IE.P=IE.novoProjeto('Ensaio 12721');IE.P.custos={evo:{terreno:{valor:100000,justificativa:'x'},comercializacao:{valor:1,justificativa:'x'},benfeitorias:[{descricao:'Ensaio',area:100,custo_unitario:2000,idade:10,estado:'a',vida_util:50,residual_pct:0,justificativa:'CUB PE R8-N',origem_custo:'novo'}]},inv:{},ref:[]};IE.ir('custos')""")
        t.eval_on_selector_all("details", "els=>els.forEach(e=>e.open=true)")
        t.select_option("#bb0", "cub")
        with t.expect_response("**/api/custos/evolutivo"): t.click("#eGo")
        t.wait_for_timeout(300)
        if "8.3.5" not in t.inner_text("#eRes"): falhas.append(f"{w}: sem aviso 8.3.5")
        t.check("#bp0"); t.fill("#bq0", "0.3"); t.select_option("#bt0", "garagem_subsolo")
        with t.expect_response("**/api/custos/evolutivo"): t.click("#eGo")
        t.wait_for_timeout(300); txt = t.inner_text("#eRes")
        if "8.3.5" in txt: falhas.append(f"{w}: aviso 8.3.5 persistiu com a caixa marcada")
        if "5.7.3" not in txt: falhas.append(f"{w}: sem aviso 5.7.3")
        t.select_option("#pqT", "multifamiliar"); t.fill("#pqP", "8"); t.fill("#pqD", "3")
        with t.expect_response("**/api/nbr12721/projetos**"): t.click("#pqGo")
        t.wait_for_timeout(300)
        if "R8-N" not in t.inner_text("#pqRes"): falhas.append(f"{w}: assistente sem R8-N")
        sobra = t.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
        if sobra > 2: falhas.append(f"{w}: rolagem horizontal {sobra}px")
        if erros: falhas.append(f"{w}: {erros[:2]}")
        t.close()
print("FALHAS:", falhas)
