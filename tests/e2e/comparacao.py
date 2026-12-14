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
            t.on("dialog",lambda d:d.accept(d.default_value))
            def fit_save():
                t.click("#moGo")
                t.wait_for_selector("#graphLab svg")
                t.click("#moSalva")
                t.wait_for_function("IE.estSalvar==='salvo'")
                assert t.evaluate("!!IE.ultimoModelo")
            fit_save()
            t.click("#whatIf summary")
            t.wait_for_selector("#whatIf output strong")
            t.locator("#moEsp tr").filter(has_text="Vagas").locator("[data-f=papel]").select_option("ignorar")
            assert t.evaluate("!IE.ultimoModelo")
            fit_save()
            assert t.locator(".compare-delta").count()==1,(errors,t.inner_text("#moCmp")[:350])
            assert t.evaluate("IE.P.modelos.map(x=>x.k)")==[2,1]
            t.locator(".compare-panel").evaluate("e=>e.scrollIntoView()")
            snap("comparacao")
            t.locator(".diagnosis").evaluate("e=>e.scrollIntoView()")
            snap("prioridades")
            t.locator(".diagnosis button").filter(has_text="Investigar #").click()
            assert t.locator(".modes button").nth(12).get_attribute("aria-pressed")=="true"
            assert t.evaluate("IE.point.id===IE.P.modelos[1].analysis.peak.id")
            t.select_option("#moNc","0.95")
            fit_save()
            assert "Níveis de confiança" in t.inner_text(".compare-panel")
            assert not t.locator(".compare-delta").count()
            t.locator(".compare-picks select").first.select_option("0")
            t.locator(".compare-picks select").last.select_option("1")
            assert t.locator(".compare-delta").count()==1,(errors,t.inner_text("#moCmp")[:350])
            for width in ([320,360,375,390,393,412,430,768] if w==390 else [1024,1366,1440,1920]):
                t.set_viewport_size({"width":width,"height":800})
                assert t.evaluate("document.documentElement.scrollWidth<=innerWidth && view.scrollWidth<=view.clientWidth+2 && document.querySelector('.compare-panel').scrollWidth<=document.querySelector('.compare-panel').clientWidth+1")
                print(width,flush=True)
            assert t.evaluate("""() => {
                const [a,b]=IE.P.modelos, check=window.comparacao.reasons
                return !check(a,b).length && check(a,{...b,population:"[]"}).length>0 &&
                  check(a,{...b,analysis:null}).length>0 && ["field","date","profile","unit","response"].every(k=>
                    check(a,{...b,analysis:{...b.analysis,[k]:"changed"}}).length>0)
            }""")
            t.reload()
            t.wait_for_selector(".compare-panel")
            assert t.evaluate("IE.P.modelos.length===3")
            assert "Níveis de confiança" in t.inner_text(".compare-panel")
            assert not errors,errors
            t.context.close()
run()
