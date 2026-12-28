"""Bairro no modelo entra como código alocado (uma coluna). Requer o servidor sintético em 127.0.0.1:8765."""
import os
from playwright.sync_api import sync_playwright

URL, SAIDA = "http://127.0.0.1:8765", os.environ.get("IE_CAPTURAS", "/tmp")
BAIRRO = "IE.P.variaveis.find(v => v.campo === 'bairro')"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for w, h in [(1366, 900), (390, 844)]:
        ctx = b.new_context(viewport={"width": w, "height": h})
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
        pg, erros = ctx.new_page(), []
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.goto(URL + "/coleta/teste1/resultado")
        pg.wait_for_function("window.IE && IE.P && IE.P.amostras.length > 0")
        n_cat = pg.evaluate("new Set(IE.P.amostras.filter(a => a.usar).map(a => a.bairro)).size")
        pg.evaluate("IE.P.avaliando.area_privativa = 80; IE.P.avaliando.extras.bairro = 'Pina'; IE.ir('variaveis')")
        linha = pg.locator("#tVar tbody tr").filter(has=pg.locator("code", has_text="bairro"))
        linha.wait_for()
        assert linha.locator("[data-f=tipo] optgroup").count() == 2
        # cancelar não altera a variável
        linha.locator("[data-f=papel]").select_option("independente")
        pg.locator("dialog.escala").wait_for()
        assert pg.locator(".esc-linha").count() == n_cat
        pg.click("#escX")
        assert pg.evaluate(BAIRRO + ".papel") == "ignorar"
        # sem códigos não salva; com sugestão conferida, salva
        linha.locator("[data-f=papel]").select_option("independente")
        pg.click("dialog.escala .btn.pri")
        assert "Falta o código" in pg.inner_text(".esc-erro")
        pg.click("#escSug")
        pg.wait_for_timeout(200)
        pg.screenshot(path=f"{SAIDA}/escala-{w}.png")
        assert pg.evaluate("document.querySelector('dialog.escala').scrollWidth <= document.querySelector('dialog.escala').clientWidth")
        pg.click("dialog.escala .btn.pri")
        assert pg.evaluate(BAIRRO + ".tipo") == "ordinal" and pg.evaluate(BAIRRO + ".papel") == "independente"
        linha.scroll_into_view_if_needed()
        pg.screenshot(path=f"{SAIDA}/variaveis-{w}.png")
        pg.evaluate("IE.ir('modelo')")
        pg.click("#moGo")
        pg.wait_for_function("IE.ultimoModelo || document.querySelector('#coefTable')", timeout=20000)
        assert pg.locator("#moEsp").text_content().count("códigos") >= 1
        r = pg.evaluate("""async () => { const r = await fetch('/api/matriz', {method:'POST', headers:{'Content-Type':'application/json'},
            body: JSON.stringify({registros: IE.registrosAnalise(false), variaveis: IE.P.variaveis, ids_usados: IE.P.amostras.filter(a => a.usar).map(a => a.id)})}); return r.json(); }""")
        assert [c["nome"] for c in r["colunas"]] == ["Área privativa", "Bairro"], r
        assert "Estimativa indisponível" not in pg.inner_text("#view")
        # proxy: índices digitados com vírgula, uma coluna, avaliando lido pela escala
        pg.evaluate("IE.ir('variaveis')")
        linha.wait_for()
        linha.locator("[data-f=tipo]").select_option("proxy")
        campos = pg.locator(".esc-linha input")
        for i in range(campos.count()):
            campos.nth(i).fill(f"{i + 1},5")
        pg.fill("#escJ", "Censo 2022")
        pg.click("dialog.escala .btn.pri")
        assert 1.5 in pg.evaluate("Object.values(" + BAIRRO + ".mapa)")
        pg.evaluate("IE.ir('modelo')")
        pg.click("#moGo")
        pg.locator("#ckModelo .ck-lista").wait_for(timeout=20000)
        assert "Estimativa indisponível" not in pg.inner_text("#view")
        # indicadoras só por escolha explícita, com a quantidade avisada
        pg.evaluate("IE.ir('variaveis')")
        linha.wait_for()
        linha.locator("[data-f=tipo]").select_option("nominal")
        assert f"Gera {n_cat - 1} variáveis" in linha.inner_text()
        linha.locator("[data-o=mapa]").click()
        pg.click("#escI")
        assert pg.evaluate(BAIRRO + ".tipo") == "nominal"
        assert not erros, erros
        ctx.close()
    b.close()
print("códigos alocados: ok")
