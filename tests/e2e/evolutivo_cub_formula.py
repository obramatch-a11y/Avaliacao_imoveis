"""Evolutivo · custo a partir do CUB (NBR 14653-2, 8.3.1.1.3) levado à benfeitoria, em 320, 390 e 1366 px. Servidor 8835."""
from playwright.sync_api import sync_playwright
falhas = []
ESPERADO = (2000 + (100000 + 50000 + 80000 - 30000) / 1000) * 1.05 * 1.02 * 1.10   # = 2.591,82
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    for w in (320, 390, 1366):
        t = b.new_page(viewport={"width": w, "height": 900}); erros = []
        t.on("pageerror", lambda e: erros.append(str(e))); t.set_default_timeout(8000)
        t.goto("http://localhost:8835"); t.wait_for_timeout(400)
        t.evaluate("""IE.P=IE.novoProjeto('Ensaio fórmula');IE.P.custos={evo:{terreno:{valor:100000,justificativa:'x'},comercializacao:{valor:1,justificativa:'x'},benfeitorias:[{descricao:'Prédio',area:100,idade:10,estado:'a',vida_util:50,residual_pct:0,justificativa:'CUB PE nov/2026 R8-N'}]},inv:{},ref:[]};IE.ir('custos')""")
        t.eval_on_selector_all("details", "els=>els.forEach(e=>e.open=true)")
        t.fill("#cfC", "2000"); t.fill("#cfS", "1000")
        with t.expect_response("**/api/nbr12721/custo-unitario"): t.click("#cfGo")
        t.wait_for_timeout(200)
        if "continuam faltando" not in t.inner_text("#cfRes"): falhas.append(f"{w}: sem alerta de CUB puro")
        for i, val in (("cfE", "100000"), ("cfI", "50000"), ("cfFe", "80000"), ("cfFd", "30000"), ("cfA", "5"), ("cfF", "2"), ("cfL", "10")):
            t.fill("#" + i, val)
        with t.expect_response("**/api/nbr12721/custo-unitario"): t.click("#cfGo")
        t.wait_for_timeout(200)
        if f"{ESPERADO:,.2f}".replace(",", "X").replace(".", ",").replace("X", ".") not in t.inner_text("#cfRes"): falhas.append(f"{w}: resultado {t.inner_text('#cfRes')[:80]}")
        t.click("#cfUse")
        if t.input_value("#bc0") != f"{ESPERADO:,.2f}".replace(",", "X").replace(".", ",").replace("X", "."): falhas.append(f"{w}: custo não foi levado ({t.input_value('#bc0')})")
        if not t.is_checked("#bp0") or t.input_value("#bb0") != "cub": falhas.append(f"{w}: base/parcelas não marcadas")
        if "8.3.1.1.3" not in t.input_value("#bj0"): falhas.append(f"{w}: memória não foi para a justificativa")
        with t.expect_response("**/api/custos/evolutivo") as r: t.click("#eGo")
        t.wait_for_timeout(300); txt = t.inner_text("#eRes")
        if r.value.status != 200 or "8.3.5" in txt: falhas.append(f"{w}: evolutivo {r.value.status} / aviso indevido")
        j = r.value.json()
        if abs(j["benfeitorias"][0]["custo_unitario"] - round(ESPERADO, 2)) > 0.01: falhas.append(f"{w}: custo no cálculo {j['benfeitorias'][0]['custo_unitario']}")
        sobra = t.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
        if sobra > 2: falhas.append(f"{w}: rolagem horizontal {sobra}px")
        if erros: falhas.append(f"{w}: {erros[:2]}")
        t.close()
print("FALHAS:", falhas)
