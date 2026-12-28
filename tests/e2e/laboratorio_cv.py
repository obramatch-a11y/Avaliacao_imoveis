"""Laboratório: validação cruzada na tela, 4 larguras. Servidor local em 8835. Chrome em /usr/bin/google-chrome."""
import sys, os
from playwright.sync_api import sync_playwright
falhas=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/google-chrome"),headless=True,args=["--no-sandbox"])
    for w in (320,390,768,1366):
        t=b.new_page(viewport={"width":w,"height":900}); erros=[]
        t.on("pageerror",lambda e:erros.append(str(e))); t.set_default_timeout(8000)
        t.goto("http://localhost:8835"); t.wait_for_timeout(400)
        t.evaluate("""()=>{const P=IE.novoProjeto('Lab'); IE.P=P;
          P.variaveis=P.variaveis.filter(v=>['valor_unitario','area_privativa','quartos'].includes(v.campo));
          P.variaveis.forEach(v=>{v.papel=v.campo==='valor_unitario'?'dependente':'independente'});
          P.amostras=Array.from({length:24},(_,i)=>{const a=50+i*3+(i%4),u=5000+i*40+((i*7)%5)*60;return {id:i+1,usar:true,natureza:'oferta',tipo:'Apartamento',area_privativa:a,quartos:1+(i%3),valor_total:u*a,latitude:-8.1+(i%6)*0.004,longitude:-34.9+Math.floor(i/6)*0.004,hist:[],_orig:{}}});
          location.hash='laboratorio';}""")
        try:
            t.wait_for_selector("#lab-run",state="attached"); t.eval_on_selector("#lab-run","e=>{for(let x=e;x;x=x.parentElement)if(x.tagName==='DETAILS')x.open=true}")
            t.select_option("[data-mode='0']","fixed"); t.select_option("[data-mode='1']","fixed")
            t.click("#lab-run"); t.wait_for_selector(".lab-focus .card",timeout=20000)
            t.locator(".lab-focus details summary").first.click()
            t.select_option(".lab-focus details select","100")
            t.click("#lab-bootstrap")
            t.locator(".lab-focus [role=status]").filter(has_text="válidas de 100").wait_for()
            txt=t.inner_text(".lab-focus")
            if "Validação cruzada" not in txt: falhas.append(f"{w}: sem CV: "+txt[:150])
            if "Box-Cox da resposta" not in txt: falhas.append(f"{w}: sem Box-Cox")
            if "I de Moran" not in txt or "indisponível" in txt.split("I de Moran")[1][:20]: falhas.append(f"{w}: sem Moran")
            sobra=t.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
            if sobra>2: falhas.append(f"{w}: rolagem horizontal {sobra}px")
            if w==390: t.screenshot(path="/tmp/lab390.png")
            if w==390: print(txt[:420].replace("\n"," | "))
        except Exception as e: falhas.append(f"{w}: lab {str(e)[:120]}")
        if erros: falhas.append(f"{w}: {erros[:2]}")
        t.close()
print("FALHAS:",falhas)
if falhas: sys.exit(1)
