"""Caminho principal: da base ao laudo seguindo só o botão da próxima etapa. Requer o servidor sintético em 127.0.0.1:8765."""
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8765"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for w, h in [(1366, 900), (390, 844)]:
        ctx = b.new_context(viewport={"width": w, "height": h})
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
        pg, erros = ctx.new_page(), []
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.goto(URL + "/coleta/teste1/resultado")
        pg.wait_for_function("window.IE && IE.P && IE.P.amostras.length > 0")
        pg.evaluate("Object.assign(IE.P.avaliando,{area_privativa:80}); IE.P.avaliando.extras.bairro='Pina'; IE.salvar(true)")
        segue = "#proximo" if w > 900 else ".phone-nav a"
        pg.click(segue)
        pg.wait_for_function("IE.atual === 'laboratorio'")
        pg.wait_for_selector(".sg-card.melhor", timeout=60000)
        usar = pg.locator(".sg-card.melhor [data-usar]")
        if usar.count():
            usar.click()
        pg.click(segue)
        pg.wait_for_selector("#ckModelo .ck-lista", timeout=30000)  # ajustou sem apertar botão
        rev = pg.evaluate("IE.revision(IE.P)")
        pg.evaluate("IE.render()")
        pg.wait_for_selector("#ckModelo .ck-lista", timeout=30000)
        assert pg.evaluate("IE.revision(IE.P)") == rev, "abrir a Modelagem não altera o projeto"
        assert pg.evaluate("document.querySelector('#view').scrollHeight / innerHeight") < (4 if w > 900 else 7)
        for i in range(pg.locator("#moRes .mo-mais").count()):
            pg.locator("#moRes .mo-mais>summary").nth(i).click()
        assert "Resumo do ajuste" in pg.inner_text("#moRes") and "Triagem quantitativa" in pg.inner_text("#moRes")
        assert pg.evaluate("[...document.querySelectorAll('#graphLab ~ * svg, #moRes .decisao svg')].every(s => !/NaN|undefined/.test(s.outerHTML))")
        pg.click("#moSalva")
        assert pg.evaluate("IE.P.modelos.length") == 1
        pg.click(segue)
        pg.wait_for_function("IE.atual === 'minuta'")
        assert "Modelo 1" in pg.locator("#view select").first.evaluate("e => e.selectedOptions[0].textContent")
        if w > 900:
            assert pg.locator("#mods [data-m=matriz]").is_hidden()
            pg.click("[data-dobra='Mais análises']")
            pg.click("#mods [data-m=matriz]")
            pg.wait_for_function("IE.atual === 'matriz'")
            assert pg.evaluate("IE.atual") == "matriz" and pg.locator("#mods [data-m=matriz]").is_visible()
        # coluna de texto da planilha não se perde
        pg.evaluate("IE.importarCSV('preco;area;bairro;quartos;Estado de conservação;Acabamento;Recuo\\n300000;60;Pina;2;Bom;Fino;3,5\\n320000;64;Pina;2;Regular;Simples;4')")
        assert pg.evaluate("[IE.P.amostras.at(-1).conservacao, IE.P.amostras.at(-1).v_acabamento, IE.P.amostras.at(-1).v_recuo, IE.P.variaveis.find(v=>v.nome==='Acabamento').tipo, IE.P.variaveis.filter(v=>v.campo==='conservacao').length]") == ["Regular", "Simples", 4, "nominal", 1]
        assert pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1") and not erros, erros
        ctx.close()
    b.close()
print("fluxo: ok")
