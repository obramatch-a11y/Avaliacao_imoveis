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
        for w in [390,1366,320,360,375,393,412,430,768,1024,1440,1920]:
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
                IE.P.amostras.forEach(a=>a.usar=true);
                IE.P.avaliando.area_privativa=75;
                IE.P.variaveis.forEach(v=>v.papel=v.campo==='valor_unitario'?'dependente':v.campo==='area_privativa'?'independente':'ignorar');
                IE.salvar(true);IE.ir('modelo')}""")
            t.wait_for_selector("#moGo")
            t.evaluate("IE.ir('variaveis')")
            t.wait_for_selector("#tVar")
            t.evaluate("IE.ir('modelo')")
            t.wait_for_selector("#moGo")
            previous=t.evaluate("IE.P.historico_projeto.length")
            role=t.locator("#moEsp select[data-f=papel]").last
            role.select_option("independente")
            role.select_option("ignorar")
            assert t.evaluate("IE.P.historico_projeto.length")==previous
            t.click("#moGo")
            try:
                t.wait_for_selector("#graphLab svg")
            except Exception:
                print(errors,t.inner_text("#moRes")[:200],flush=True)
                raise
            t.locator(".diagnosis").evaluate("e=>e.scrollIntoView()")
            snap("diagnosis")
            before=t.evaluate("JSON.stringify(IE.P.amostras)")
            for mode in (8,9,10):
                t.locator(".modes button").nth(mode).click()
                assert t.locator(".plot svg circle").count()==49
                assert t.locator(".plot svg line[stroke-dasharray='5 4']").count()==2
                t.locator(".decisao select").last.select_option(index=4)
                if mode==9:
                    point=t.evaluate("IE.point.id")
                    t.locator(".decisao select").first.select_option(index=0)
                    assert t.evaluate("IE.point.id")==point
                    assert "Intercepto" in t.inner_text(".decisao .insight")
                    assert "DFBETAS" in t.inner_text(".inspector summary")
                t.locator(".decisao .insight").evaluate("e=>e.scrollIntoView()")
                snap("influence-"+str(mode))
            for j in [1,2,3,4,5,6,7]:
                t.locator(".modes button").nth(j).click()
                t.select_option(".decisao select",index=3 if j==1 else 2)
                assert t.locator(".decisao svg").count()==1
                if j==3:
                    assert t.evaluate("""()=>{const l=document.querySelector('.plot line[stroke-dasharray="6 4"]');return +l.getAttribute('x2')-l.getAttribute('x1')===+l.getAttribute('y1')-l.getAttribute('y2')}""")
            t.locator(".plot svg").click(position={"x":3,"y":3})
            assert t.locator(".decisao select").evaluate("s=>s.selectedIndex")==2
            t.locator(".plot svg").scroll_into_view_if_needed()
            snap("plot")
            if w in [390,1366]:
                for ext in ["PNG","SVG"]:
                    with t.expect_download() as download:
                        t.get_by_role("button",name=ext,exact=True).click()
                    assert download.value.path().stat().st_size>100
            t.click(".inspector button")
            try:
                t.wait_for_selector(".inspector table")
            except Exception:
                print(errors,t.inner_text(".inspector output"),flush=True)
                raise
            assert "47" in t.inner_text(".inspector table")
            assert t.locator(".inspector tbody tr").count()>=6
            assert t.evaluate("JSON.stringify(IE.P.amostras)") == before
            snap("sim")
            t.click(".inspector a[href='#base']")
            t.wait_for_selector(".insp.on")
            assert t.evaluate("IE.grid.inspId===3")
            snap("base")
            assert t.evaluate("document.querySelector('.insp.on').getBoundingClientRect().bottom <= document.querySelector('#destinos').getBoundingClientRect().top+1 || innerWidth>900")
            t.click(".insp [data-x]")
            t.click("#gCards")
            assert t.locator("#samples .sample").count()==24
            snap("cards")
            t.click("#samples .pages button:last-child")
            t.click("#samples .sample")
            assert t.evaluate("IE.grid.inspId===25")
            t.click("#bTema")
            snap("dark")
            if w in (390,1366):
                t.evaluate("IE.ir('modelo')")
                t.click("#moGo")
                t.wait_for_selector("#graphLab svg")
                t.on("dialog",lambda dialog:dialog.accept("A"))
                t.click("#moSalva")
                assert "MAE LOO" in t.inner_text("#moCmp")
                assert "Preço unitário" in t.inner_text("#moCmp")
                t.click("#moGo")
                t.wait_for_selector("#graphLab svg")
                t.click("#moSalva")
                assert t.locator("#moCmp tbody tr").count()==2
                assert t.locator("#moCmp .warnbox").count()==0
                t.wait_for_function("IE.estSalvar==='salvo'")
                t.reload()
                t.wait_for_function("window.IE?.P?.amostras.length===48")
                assert t.evaluate("IE.P.modelos.length===2")
                t.goto("http://local/static/estudo.html")
                t.click("#star")
                t.reload()
                assert t.get_attribute("#star","aria-pressed")=="true"
                for i in range(10):
                    t.select_option("#statsLab select",str(i))
                    t.locator("#statsLab button").nth(1-i%2).click()
                    assert "Correto" in t.inner_text("#statsLab p[role]")
                t.locator("#reading button").nth(1).click()
                assert "Correto" in t.inner_text("#reading p[role]")
                t.locator("#reading").scroll_into_view_if_needed()
                t.screenshot(path=f"/tmp/screens/leitura-{w}.png")
                assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
            assert not errors,errors
            print(w,flush=True)
            t.context.close()
run()
