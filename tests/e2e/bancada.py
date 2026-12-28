"""Ajuste sem sair do checklist: corrigir, retirar, desfazer, variáveis e avaliando. Requer o servidor sintético em 127.0.0.1:8765."""
import os
from playwright.sync_api import sync_playwright

URL, SAIDA = "http://127.0.0.1:8765", os.environ.get("IE_CAPTURAS", "/tmp")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for w, h in [(1366, 900), (390, 844)]:
        for tela in ("modelo", "checklist"):
            ctx = b.new_context(viewport={"width": w, "height": h})
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
            pg, erros = ctx.new_page(), []
            pg.on("pageerror", lambda e: erros.append(str(e)))
            pg.goto(URL + "/coleta/teste1/resultado")
            pg.wait_for_function("window.IE && IE.P && IE.P.amostras.length > 0")
            pg.evaluate("""() => { IE.P.variaveis.forEach(v => { v.papel = ({valor_unitario:'dependente',area_privativa:'independente',vagas:'independente'})[v.campo]||'ignorar' });
              Object.assign(IE.P.avaliando,{area_privativa:80,vagas:1}); IE.porId(5).valor_total *= 10; IE.salvar(true); location.hash='""" + tela + "'; }")
            if tela == "modelo":
                pg.click("#moGo")
            pg.wait_for_selector("[data-item=relativos] .ck-lin", timeout=20000)
            pronto = lambda: pg.wait_for_function("!document.querySelector('.bc-rodando') && document.querySelector('.bc-linha')", timeout=20000)
            n = lambda: int(pg.inner_text("[data-bc-st]").split()[0])
            total = n()

            # toca no ponto e corrige ali mesmo; a tela não sai do lugar
            pg.click("[data-item=relativos] .ck-lin")
            pg.locator("[data-item=relativos] circle[data-ck='5']").click(force=True)
            ficha = pg.locator(".bc-ficha")
            assert "Imóvel #5" in ficha.inner_text()
            pg.screenshot(path=f"{SAIDA}/bancada-ficha-{tela}-{w}.png")
            topo = "document.querySelector('[data-item=relativos]').getBoundingClientRect().top"
            certo = pg.evaluate("Math.round(IE.porId(5).valor_total/10)")
            ficha.locator("[data-k=valor_total]").fill(str(certo))
            ficha.locator("button.pri").scroll_into_view_if_needed()
            y = pg.evaluate(topo)
            ficha.locator("button.pri").click()
            pg.wait_for_selector(".bc-res")
            pronto()
            assert pg.evaluate("IE.porId(5).valor_total") == certo
            assert abs(pg.evaluate(topo) - y) <= 3, (y, pg.evaluate(topo))
            assert pg.locator("[data-item=relativos] .ck-corpo:visible").count() == 1 and "Imóvel #5" in ficha.inner_text()
            assert pg.evaluate("IE.atual") == tela and "maior erro" in pg.inner_text(".bc-res")
            pg.screenshot(path=f"{SAIDA}/bancada-depois-{tela}-{w}.png")

            # próximo desvio, retirar com motivo, devolver pelo desfazer
            ficha.get_by_role("button", name="Próximo").click()
            alvo = pg.evaluate("+document.querySelector('.bc-cab b').textContent.match(/#(\\d+)/)[1]")
            ficha.locator("[data-tirar]").click()
            assert pg.evaluate(f"IE.porId({alvo}).usar")
            ficha.locator("[data-mot]").first.click()
            pg.wait_for_function(f"document.querySelector('[data-bc-st]').textContent.startsWith('{total - 1} ')", timeout=20000)
            pronto()
            assert pg.evaluate(f"IE.porId({alvo}).usar") is False and pg.evaluate(f"IE.porId({alvo}).hist.at(-1).nota") == "Área ou preço errado no anúncio"
            pg.click("[data-p=fora]")
            assert f"#{alvo}" in pg.inner_text(".bc-painel")
            pg.click("[data-p=fora]")
            pg.click("[data-desfaz]")
            pg.wait_for_function(f"document.querySelector('[data-bc-st]').textContent.startsWith('{total} ')", timeout=20000)
            pronto()
            assert pg.evaluate(f"IE.porId({alvo}).usar") is True

            # variáveis: forma e inclusão com códigos alocados
            pg.click("[data-p=vars]")
            pg.locator(".bc-vars li", has_text="Área privativa").locator("select").select_option("ln")
            pg.wait_for_function("document.querySelector('.bc-res')?.textContent.includes('Área privativa em ln')", timeout=20000)
            pronto()
            pg.screenshot(path=f"{SAIDA}/bancada-vars-{tela}-{w}.png")
            pg.locator("[data-inclui]").select_option(label="Bairro")
            pg.click("#escSug")
            pg.click("dialog.escala .btn.pri")
            pg.wait_for_function("document.querySelector('.bc-res')?.textContent.includes('Bairro incluída')", timeout=20000)
            pronto()
            assert pg.evaluate("IE.P.variaveis.find(v=>v.campo==='bairro').tipo") == "ordinal"
            # o avaliando ainda não tem bairro: completa sem trocar de tela
            assert "falta dado" in pg.inner_text(".bc-linha")
            pg.click("[data-p=av]")
            pg.locator(".bc-painel [data-k=bairro]").select_option("Pina")
            pg.click(".bc-painel button.pri")
            pg.wait_for_function("!document.querySelector('.bc-linha').textContent.includes('falta dado')", timeout=20000)
            pronto()
            for _ in range(3):
                pg.click("[data-desfaz]")
                pg.wait_for_timeout(100)
                pronto()
            assert pg.evaluate("IE.P.variaveis.find(v=>v.campo==='bairro').tipo+IE.P.variaveis.find(v=>v.campo==='bairro').papel") == "nominalignorar"
            assert pg.evaluate("IE.P.variaveis.find(v=>v.campo==='area_privativa').transformacao") == "nenhuma"

            # mudança que quebra o modelo: avisa, preserva os gráficos e deixa desfazer
            pg.click("[data-p=vars]") if not pg.locator(".bc-vars").count() else None
            for _ in range(2):
                pg.locator("[data-fora]").first.click()
                pg.wait_for_timeout(100)
                pronto()
            assert "não fechou" in pg.inner_text(".bc-res") and pg.locator(".ck-lista>li").count() == 16
            pg.click("[data-desfaz]")
            pg.wait_for_function("!document.querySelector('.bc-res')", timeout=20000)
            pronto()
            assert pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")

            if tela == "modelo":  # o quadro do alto também refaz sozinho
                pg.evaluate("IE.ultimoModelo = null")
                pg.click("#moVars>summary")
                pg.locator("#moEsp tr", has_text="Área privativa").locator("[data-f=papel]").select_option("independente")
                pg.wait_for_function("IE.ultimoModelo && IE.ultimoModelo.R.modelo.k === 2", timeout=20000)
            assert not erros, erros
            ctx.close()
    b.close()
print("bancada: ok")
