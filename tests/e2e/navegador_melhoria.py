import json
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox"]); pg=b.new_page(viewport={"width":390,"height":844}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    def alt(route):
        r=route.fetch(); j=r.json(); j["modelo"]["F_p_valor"]=0.111; j["nbr14653_2"]["item6"]=None; j["nbr14653_2"]["item5"]="II"; j["nbr14653_2"]["item2"]="I"
        route.fulfill(response=r, body=json.dumps(j))
    pg.route("**/api/modelo", alt)
    pg.goto("http://127.0.0.1:8765/coleta/teste1/resultado"); pg.wait_for_function("window.IE && IE.P && IE.P.amostras.length>0",timeout=20000)
    pg.evaluate("""() => { IE.P.variaveis.forEach(v=>{v.papel='ignorar'; if(v.campo==='valor_unitario')v.papel='dependente'; if(v.campo==='area_privativa')v.papel='independente'; if(v.campo==='bairro'){v.papel='independente';v.tipo='nominal';}}); IE.salvar(); location.hash='modelo'; }""")
    pg.wait_for_selector("#moGo"); pg.click("#moGo"); pg.wait_for_selector("svg.ch circle.pt",timeout=20000)
    n=pg.locator("summary:has-text('Como melhorar')").count(); t=pg.inner_text("details:has(summary:has-text('Teste F'))")
    falhas=[]
    if n!=3: falhas.append("esperava 3 blocos de melhoria, veio %d"%n)
    if "p = 0,111" not in t or "Meta" not in t: falhas.append("texto do Teste F incompleto")
    if errs: falhas.append(str(errs))
    print("FALHAS:", falhas)
