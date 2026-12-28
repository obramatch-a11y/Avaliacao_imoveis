"""V8 · ficha do imóvel avaliando. Requer servidor em 127.0.0.1:8765 e Chrome."""
from playwright.sync_api import sync_playwright
erros = []
def ok(c, m):
    print(("OK  " if c else "FALHA ") + m)
    if not c: erros.append(m)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for w, h in [(1366, 800), (390, 844)]:
        pg = b.new_context(viewport={"width": w, "height": h}).new_page()
        js = []; pg.on("pageerror", lambda e: js.append(str(e)))
        pg.goto("http://127.0.0.1:8765/base#projetos"); pg.wait_for_timeout(1200)
        pg.click("#pNovo"); pg.wait_for_timeout(400)
        # projeto "legado": valores antigos em texto livre
        pg.evaluate("""()=>{const A=IE.P.avaliando;Object.assign(A,{tipologia:'APARTAMENTO',padrao:'medio',conservacao:'regular',elevador:'1',piscina:'Nao',varanda:'',vista_mar:'talvez',area_territorial:'120'});delete A.ficha_v;IE.salvar(true)}""")
        pg.evaluate("location.hash='avaliando'"); pg.wait_for_timeout(500)
        ok(pg.evaluate("IE.P.avaliando.ficha_v") == 2, "[%d] migração marcou a ficha como v2" % w)
        ok(pg.evaluate("IE.P.avaliando.padrao") == "medio" and pg.evaluate("IE.P.avaliando.conservacao") == "regular", "[%d] padrão e conservação antigos preservados" % w)
        ok(pg.evaluate("IE.P.avaliando.elevador") == 1 and pg.evaluate("IE.P.avaliando.piscina") == 0 and pg.evaluate("IE.P.avaliando.varanda") is None, "[%d] binárias normalizadas (1/0/null)" % w)
        ok(pg.evaluate("IE.P.avaliando.vista_mar") == "talvez", "[%d] valor desconhecido preservado" % w)
        ok("vista mar" in pg.inner_text(".warnbox"), "[%d] valor desconhecido sinalizado para revisão" % w)
        ok(pg.locator("label:has-text('Área do terreno (m²)')").count() == 1 and pg.locator("text=Área territorial").count() == 0, "[%d] rótulo Área do terreno" % w)
        ok(pg.input_value("[data-k=area_territorial]") == "120", "[%d] identificador antigo area_territorial preservado" % w)
        # três estados
        pg.evaluate("document.querySelectorAll('details.ficha').forEach(d=>d.open=true)"); pg.check("fieldset[data-tri=piscina] input[value='1']"); ok(pg.evaluate("IE.P.avaliando.piscina") == 1, "[%d] Sim grava 1" % w)
        pg.check("fieldset[data-tri=piscina] input[value=vazio]"); ok(pg.evaluate("IE.P.avaliando.piscina") is None, "[%d] Não informado grava null (não zero)" % w)
        pg.check("fieldset[data-tri=piscina] input[value='0']"); ok(pg.evaluate("IE.P.avaliando.piscina") == 0, "[%d] Não grava 0" % w)
        # datas
        pg.fill("[data-data=data_vistoria]", "31/04/2026"); pg.dispatch_event("[data-data=data_vistoria]", "change")
        ok(pg.locator("[data-data=data_vistoria] ~ .erro").is_visible(), "[%d] data inválida rejeitada" % w)
        pg.fill("[data-data=data_vistoria]", "17/12/2026"); pg.dispatch_event("[data-data=data_vistoria]", "change")
        ok(pg.evaluate("IE.P.avaliando.data_vistoria") == "2026-12-17", "[%d] data guardada em ISO" % w)
        # tipologia: terreno oculta campos sem apagar valores
        pg.fill("[data-k=quartos]", "3"); pg.dispatch_event("[data-k=quartos]", "change")
        pg.select_option("[data-tip]", "terreno_urbano")
        ok(not pg.locator("[data-campo=quartos]").is_visible() and pg.evaluate("IE.P.avaliando.quartos") == "3", "[%d] terreno oculta Quartos sem apagar valor" % w)
        pg.select_option("[data-tip]", "apartamento"); ok(pg.locator("[data-campo=quartos]").is_visible(), "[%d] apartamento volta a exibir Quartos" % w)
        # número inválido
        pg.fill("[data-k=area_privativa]", "abc"); pg.dispatch_event("[data-k=area_privativa]", "change")
        ok(pg.locator("[data-k=area_privativa] ~ .erro").is_visible(), "[%d] número inválido rejeitado" % w)
        # conservação A-I
        pg.select_option("[data-cons]", "E"); ok(pg.evaluate("IE.P.avaliando.conservacao_cod") == "E", "[%d] conservação E gravada" % w)
        ok(pg.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1"), "[%d] sem rolagem horizontal da página" % w)
        pg.screenshot(path="/tmp/shots/ficha_%d.png" % w, full_page=False)
        ok(not js, "[%d] sem erros JavaScript %s" % (w, js))
    b.close()
raise SystemExit(1 if erros else 0)
