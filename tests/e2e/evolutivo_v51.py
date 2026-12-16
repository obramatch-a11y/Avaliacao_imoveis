"""Evolutivo: aviso de origem, bloqueio de dupla depreciação e sensibilidade, 4 larguras. Servidor local em 8835."""
from playwright.sync_api import sync_playwright
falhas=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",headless=True,args=["--no-sandbox"])
    for w in (320,390,768,1366):
        t=b.new_page(viewport={"width":w,"height":900}); erros=[]
        t.on("pageerror",lambda e:erros.append(str(e))); t.set_default_timeout(8000)
        t.goto("http://localhost:8835"); t.wait_for_timeout(400)
        t.evaluate("""IE.P=IE.novoProjeto('Ensaio isolado');IE.P.custos={evo:{terreno:{valor:100000,justificativa:'Ensaio isolado'},comercializacao:{valor:1,justificativa:'Ensaio isolado'},benfeitorias:[{descricao:'Ensaio',area:100,custo_unitario:1000,idade:10,estado:'a',vida_util:50,residual_pct:0,justificativa:'Ensaio isolado'}]},inv:{},ref:[]};IE.ir('custos')""")
        t.eval_on_selector("#bo0","el=>{for(;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true}")
        for opt,esperado in (("",200),("ja_depreciado",422),("novo",200)):
            t.select_option("#bo0",opt)
            with t.expect_response("**/api/custos/evolutivo") as r: t.click("#eGo")
            if r.value.status!=esperado: falhas.append(f"{w}/{opt}: status {r.value.status}")
            t.wait_for_timeout(300); txt=t.inner_text("#eRes")
            if opt=="" and "origem do custo unitário não foi declarada" not in txt: falhas.append(f"{w}: sem aviso")
            if opt=="ja_depreciado" and "dupla depreciação bloqueada" not in txt: falhas.append(f"{w}: sem bloqueio visível")
            if opt=="novo":
                if "Quais premissas mais movem o valor" not in txt or "Valor do terreno" not in txt: falhas.append(f"{w}: sem sensibilidade")
                if "não foi declarada" in txt: falhas.append(f"{w}: aviso persistiu")
        sobra=t.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
        if sobra>2: falhas.append(f"{w}: rolagem horizontal {sobra}px")
        if erros: falhas.append(f"{w}: {erros[:2]}")
        t.close()
print("FALHAS:",falhas)
