"""Execute com Python, Playwright, Chromium e dependências do servidor em ambiente isolado."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from fastapi.testclient import TestClient
from app.main import app

def run():
    Path("/tmp/screens").mkdir(exist_ok=True)
    client = TestClient(app)
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get("CHROME"),args=["--no-sandbox"])
        for w in [390,1366]:
            t = b.new_page(viewport={"width":w,"height":800}, is_mobile=w<768, has_touch=w<768)
            t.set_default_timeout(3500)
            def serve(route):
                req = route.request
                path = req.url.split("http://local")[-1]
                if not path.startswith("/"):
                    route.abort()
                    return
                r = client.request(req.method,path,content=req.post_data,headers={"content-type":"application/json"})
                route.fulfill(status=r.status_code,content_type=r.headers.get("content-type","text/plain"),body=r.content)
            t.route("**/*",serve)
            errors=[]
            t.on("pageerror",lambda e:errors.append(str(e)))
            t.goto("http://local/#projetos")
            def snap(name):
                t.screenshot(path=f"/tmp/screens/v3-{name}-{w}.png")
                assert t.evaluate("document.documentElement.scrollWidth<=innerWidth&&view.scrollWidth<=view.clientWidth+2"),name
            t.wait_for_selector("#pNovo")
            snap("home")
            t.keyboard.press("Control+k")
            t.fill("#palette input","análise")
            t.keyboard.press("Escape")
            t.click("#pNovo")
            t.wait_for_function("!!window.IE?.P")
            t.evaluate(r"""()=>{IE.importarCSV('area;valor;vagas\n'+Array.from({length:48},(_,i)=>(50+i)+';'+((50+i)*(7000-i*20+(i%7)*43))+';1').join('\n'),'teste');
                IE.P.amostras.forEach((a,i)=>{a.usar=true;a.latitude=-8+i*.001;a.longitude=-34.9+(i%6)*.002;a.vagas=i%3});IE.P.avaliando.vagas=1;
                IE.P.avaliando.area_privativa=75;
                IE.P.variaveis.forEach(v=>v.papel=v.campo==='valor_unitario'?'dependente':['vagas','area_privativa'].includes(v.campo)?'independente':'ignorar');
                IE.salvar(true);IE.ir('modelo')}""")
            t.wait_for_selector("#moGo")
            t.click("#moGo")
            t.wait_for_selector("#graphLab svg", timeout=15000)
            original=t.evaluate("JSON.stringify(IE.P.avaliando)")
            t.click("#whatIf summary")
            t.wait_for_selector("#whatIf output strong")
            base=float(t.get_attribute("#whatIf output","data-center"))
            t.fill("#whatIf [data-field=area_privativa]","130")
            t.fill("#whatIf [data-field=vagas]","2")
            assert "Extrapolação" in t.inner_text("#whatIf output")
            assert t.locator("#whatIf output svg circle").count()==2
            assert "Total estimado" in t.inner_text("#whatIf output")
            expected=t.evaluate("""async()=>{const r=await fetch('/api/modelo',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({registros:IE.registrosAnalise(false),variaveis:IE.P.variaveis,avaliando:{'Área privativa':130,'Vagas':2},nivel_confianca:0.8})});return (await r.json()).estimativa.escala_original}""")
            assert abs(float(t.get_attribute("#whatIf output","data-center"))-expected["estimativa"])<1e-6
            for x in expected["ic"]+expected["ip"]:
                assert t.evaluate("x=>IE.u.nf2.format(x)",x) in t.inner_text("#whatIf output")
            t.locator("#whatIf").evaluate("e=>e.scrollIntoView()")
            snap("cenario")
            t.fill("#whatIf [data-field=vagas]","-1")
            assert not t.locator("#whatIf output strong").count()
            t.click("#whatIf button")
            assert float(t.get_attribute("#whatIf output","data-center"))==base
            assert original==t.evaluate("JSON.stringify(IE.P.avaliando)")
            for width in ([390,320,360,375,393,412,430,768] if w==390 else [1366,1024,1440,1920]):
                t.set_viewport_size({"width":width,"height":800})
                t.wait_for_timeout(120)
                for j in [11,12,13]:
                    t.locator(".modes button").nth(j).click()
                    t.locator(".decisao select").last.select_option(index=2)
                    assert t.locator(".plot circle").count()==49
                    if j==12: assert "impacto total de R$" in t.inner_text(".decisao .insight")
                    assert t.evaluate("document.documentElement.scrollWidth<=innerWidth&&view.scrollWidth<=view.clientWidth+2")
                    if width==w:
                        t.locator(".decisao .insight").evaluate("e=>e.scrollIntoView()")
                        snap("modo"+str(j))
                print(width,flush=True)
            assert not errors,errors
            t.context.close()
run()
