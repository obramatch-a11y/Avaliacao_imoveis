from playwright.sync_api import sync_playwright
falhas = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1000, "height": 1800}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto("http://127.0.0.1:8765/coleta/teste1/resultado"); pg.wait_for_function("window.IE && IE.P && IE.P.amostras.length>0", timeout=20000)
    pg.evaluate("()=>{location.hash='custos'}"); pg.wait_for_selector("#passos", timeout=10000); pg.evaluate("()=>document.querySelectorAll('details').forEach(d=>d.open=true)")
    pg.select_option("#rProj", "R8-N"); pg.fill("#rV", "2300"); pg.fill("#rF", "SindusCon teste"); pg.fill("#rU", "PE"); pg.fill("#rM", "2026-10"); pg.click("#rAdd")
    pg.fill("#tA", "300"); pg.fill("#tU", "1000"); pg.fill("#tJ", "comparativo teste")
    pg.select_option("#bs0", "0"); pg.fill("#ba0", "120"); pg.fill("#br0", "20"); pg.fill("#bi0", "20"); pg.fill("#bv0", "60"); pg.select_option("#be0", "c")
    pg.fill("#tFi", "2"); pg.fill("#bk0", "20"); pg.fill("#bq0", "0,5")
    if "Parte do terreno da sua unidade" not in pg.inner_text("#tFiMsg") or "Área equivalente considerada" not in pg.inner_text("#bAr0"): falhas.append("área relativa sem mensagem ao vivo")
    pg.fill("#cF", "1"); pg.fill("#cJ", "sem diferença"); pg.click("#eGo"); pg.wait_for_selector("#eRes table", timeout=10000)
    t = pg.inner_text("#eRes")
    if "Valor pelo método evolutivo" not in t: falhas.append("evolutivo sem resultado")
    for k, v in dict(iJ="edifício teste", iAv="2000", iP="8000", iAc="2600", iC="3000", iO="10", iD="8", iL="15", iPo="24", iPr="30", iTx="1", iAq="4").items(): pg.fill("#" + k, v)
    pg.click("#iGo"); pg.wait_for_selector("#iRes table", timeout=10000)
    if "Valor residual do terreno" not in pg.inner_text("#iRes"): falhas.append("involutivo sem resultado")
    if pg.locator("#cmp svg.g").count() < 1: falhas.append("comparação sem gráfico")
    pg.route("**/api/ia/texto", lambda r: r.fulfill(status=200, content_type="application/json", body='{"texto":"O valor reflete o terreno e a construção.","numeros_fora":[],"modelo":"x","provedor":"t"}'))
    pg.click("#iaRel"); pg.wait_for_selector("#iaAn h3", timeout=10000); tr = pg.inner_text("#iaRes")
    if "Método evolutivo (terreno + construção): R$" not in tr or "150000" in tr or "Análise técnica" not in tr: falhas.append("relatório final mal formatado: " + tr[:300])
    pg.screenshot(path="/tmp/custos.png", full_page=True)
    if errs: falhas.append(str(errs))
print("FALHAS:", falhas)

# IA (simulada): ajuda e relatório
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 412, "height": 900}); errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.route("**/api/ia/texto", lambda r: r.fulfill(status=200, content_type="application/json", body='{"texto":"Onde você está\\nFalta justificar o lucro.","numeros_fora":[],"modelo":"x","provedor":"t"}'))
    pg.goto("http://127.0.0.1:8765/coleta/teste1/resultado"); pg.wait_for_function("window.IE && IE.P && IE.P.amostras.length>0", timeout=20000)
    pg.evaluate("()=>{location.hash='custos'}"); pg.wait_for_selector("#iaAj", timeout=10000); pg.click("#iaAj"); pg.wait_for_selector("#iaRes .iatxt", timeout=10000)
    if "Falta justificar" not in pg.inner_text("#iaRes"): falhas2 = ["IA ajuda sem texto"]
    else: falhas2 = []
    if errs: falhas2.append(str(errs))
    print("FALHAS IA:", falhas2)
