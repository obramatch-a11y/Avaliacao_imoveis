"""Laboratório: sugere, aplica, desfaz, simula e aponta anúncio errado. Requer o servidor sintético em 127.0.0.1:8765."""
import os
from playwright.sync_api import sync_playwright

URL, SAIDA = "http://127.0.0.1:8765", os.environ.get("IE_CAPTURAS", "/tmp")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for w, h in [(1366, 900), (390, 844)]:
        ctx = b.new_context(viewport={"width": w, "height": h})
        ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort())
        pg, erros = ctx.new_page(), []
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.goto(URL + "/coleta/teste1/resultado")
        pg.wait_for_function("window.IE && IE.P && IE.P.amostras.length > 0")
        pg.evaluate("""() => { IE.P.variaveis.forEach(v => { v.papel = ({valor_unitario:'dependente',area_privativa:'independente',banheiros:'independente'})[v.campo]||'ignorar' });
          IE.P.amostras.forEach((a, i) => { a.banheiros = 1 + i % 3 });
          [7, 8, 9].forEach(i => { IE.porId(i).bairro = null }); IE.porId(5).valor_total *= 10;
          Object.assign(IE.P.avaliando, {area_privativa: 80, banheiros: 2}); IE.P.avaliando.extras.bairro = 'Pina'; IE.salvar(true); location.hash = 'laboratorio'; }""")
        pg.wait_for_selector(".sg-card", timeout=60000)
        txt = pg.inner_text("[data-lb]")
        assert "Bairro em" in pg.inner_text(".sg-card.melhor h3") and "Recomendado" in pg.inner_text(".sg-card.melhor")
        assert "3 imóveis ficaram fora" in txt and "#5" in pg.locator(".sg-sus").inner_text() and "Seu modelo hoje" in txt
        assert pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        pg.locator("#view").evaluate("e => e.scrollTop = 0")
        pg.screenshot(path=f"{SAIDA}/lab-{w}.png")
        pg.locator(".sg-sim").scroll_into_view_if_needed()
        # o simulador reproduz a estimativa do motor e reage às mudanças, sem tocar no projeto
        central = pg.locator(".sg-card.melhor .sg-num dd").nth(3).inner_text()
        assert pg.locator(".sg-res b").first.inner_text().startswith(central), (central, pg.inner_text(".sg-res"))
        antes = pg.evaluate("JSON.stringify([IE.P.avaliando, IE.revision(IE.P)])")
        pg.locator(".sg-sim [data-k=bairro]").select_option("Boa Viagem")
        assert not pg.locator(".sg-res b").first.inner_text().startswith(central)
        assert pg.evaluate("JSON.stringify([IE.P.avaliando, IE.revision(IE.P)])") == antes
        pg.screenshot(path=f"{SAIDA}/lab-sim-{w}.png")
        # aplicar e desfazer
        pg.locator(".sg-card.melhor [data-usar]").click()
        bairro = "IE.P.variaveis.find(v => v.campo === 'bairro')"
        assert pg.evaluate(bairro + ".tipo + " + bairro + ".papel") == "ordinalindependente"
        assert "É o modelo que você já usa" in pg.inner_text(".sg-card.melhor")
        pg.click("[data-desfaz]")
        assert pg.evaluate(bairro + ".tipo + " + bairro + ".papel") == "nominalignorar"
        pg.wait_for_selector(".sg-card", timeout=60000)
        # regra do usuário
        pg.click(".sg-regras summary")
        pg.locator("[data-regra=Bairro]").select_option("nunca")
        pg.click(".sg-regras [data-buscar]")
        pg.wait_for_selector(".sg-fase", state="detached", timeout=60000)
        assert "Bairro" not in pg.inner_text(".sg-cards" if pg.locator(".sg-cards").count() else ".warnbox")
        pg.evaluate("delete IE.P.labRegras; IE.salvar()")
        # suspeito abre direto na ficha do checklist
        pg.evaluate("IE.ir('painel')")
        pg.evaluate("IE.ir('laboratorio')")
        pg.click(".sg-regras summary")
        pg.locator("[data-regra=Bairro]").select_option("")
        pg.click(".sg-regras [data-buscar]")
        pg.wait_for_selector("[data-ficha='5']", timeout=60000)
        pg.click("[data-ficha='5']")
        pg.wait_for_selector(".bc-ficha", timeout=30000)
        assert pg.evaluate("IE.atual") == "checklist" and "Imóvel #5" in pg.inner_text(".bc-ficha")
        # pesquisa manual segue funcionando com dado faltando
        pg.evaluate("IE.P.variaveis.find(v=>v.campo==='bairro').papel='independente'; IE.P.variaveis.find(v=>v.campo==='bairro').indicadorasEscolhidas=true; IE.salvar(); IE.ir('laboratorio')")
        pg.locator(".sg-av2>summary").click()
        pg.click("#lab-run")
        pg.wait_for_selector(".lab-focus .card", timeout=30000)
        assert "3 imóvel(is) fora por falta de dado" in pg.inner_text(".lab-v5 [role=status] >> nth=0")
        assert not erros, erros
        ctx.close()
    b.close()
print("laboratório: ok")
