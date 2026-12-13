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
        for w in [320,360,375,390,412,430,768,1024,1366,1920]:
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
            t.goto("http://local/#base")
            t.click("a[href='/static/estudo.html']")
            t.wait_for_selector("#print:enabled")
            assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
            t.screenshot(path=f"/tmp/screens/curso-{w}.png")
            t.click(".answers button:nth-child(1)")
            assert "Revise" in t.inner_text("#feedback")
            t.click(".answers button:nth-child(2)")
            t.click("#write")
            t.fill("#notes","Objetivo e finalidade")
            t.click("#next")
            t.reload()
            assert "48 anúncios" in t.inner_text("#lesson h2")
            t.click("#prev")
            assert t.input_value("#notes")=="Objetivo e finalidade"
            assert t.inner_text("#count")=="1 de 10"
            if w in (390,1366):
                for i,j in enumerate([1,0,2,1,2,0,1,0,2,1]):
                    t.locator(".answers button").nth(j).click()
                    assert "Correto" in t.inner_text("#feedback")
                    if i in (5,6,7):
                        t.click("#try")
                        t.wait_for_selector("#print:enabled")
                        assert ["47 ofertas","Extrapolação","48 ofertas"][i-5] in t.inner_text("#result")
                        assert "amplitude" in t.inner_text("#memory")
                    t.click("#next")
                assert t.inner_text("#count")=="10 de 10"
                with t.expect_download() as downloaded:
                    t.click("#exportNotes")
                assert "Objetivo e finalidade" in downloaded.value.path().read_text()
            assert t.locator("#rows tbody tr").count() == 48
            t.wait_for_selector("#laboratorio svg")
            if w in (390,1366):
                t.locator("#laboratorio").screenshot(path=f"/tmp/screens/estudo-{w}.png")
            t.select_option("#laboratorio .opts select:last-of-type >> nth=1","1")
            t.click("#laboratorio .modes button:nth-child(2)")
            if w==390:
                t.locator("#laboratorio").screenshot(path="/tmp/screens/influencia.png")
            assert "Cook" in t.inner_text("#laboratorio .read")
            t.click("#laboratorio .modes button:nth-child(3)")
            if w==390:
                t.locator("#laboratorio").screenshot(path="/tmp/screens/previsao.png")
            assert "MAE" in t.inner_text("#laboratorio .insight")
            t.fill("#area","130")
            assert t.is_disabled("#print")
            t.select_option("#omit","10")
            t.click("form button")
            t.wait_for_selector("#print:enabled")
            assert "Extrapolação" in t.inner_text("#result")
            assert "47 ofertas" in t.inner_text("#result")
            t.goto("http://local/#base")
            t.click("#pNovo")
            t.click("#firstSample")
            t.wait_for_selector("#gAdd")
            t.evaluate("""()=>{IE.P.amostras=Array.from({length:48},(_,i)=>IE.amostraDeRegistro({
             id:i+1,fonte:'Sintética',alerta:'OK',cidade:'Jaboatão dos Guararapes',uf:'PE',
             area_privativa:50+i,valor_total:(50+i)*(7000-15*i+90*Math.sin(i)+(i===9?900:0))}));
             IE.recalc(); IE.P.avaliando.area_privativa=130; IE.ir('exploratoria')}""")
            assert "130 m²" in t.inner_text("#copiloto")
            assert t.evaluate("""()=>{let a=IE.P.amostras[0];IE.definirEstado([a.id],'Excluído da análise','conferência');IE.desfazer();return a.usar && !a.justificativa && !a.estado_manual}""")
            t.evaluate("IE.ir('modelo')")
            t.click("#moGo")
            t.wait_for_selector("#graphLab svg")
            t.locator("#graphLab").evaluate("e=>e.scrollIntoView()")
            t.screenshot(path=f"/tmp/screens/graph-{w}.png")
            t.click("#graphLab .modes button:nth-child(2)")
            t.select_option("#graphLab select","1")
            t.click("#graphLab .modes button:nth-child(3)")
            assert "MAE" in t.inner_text("#graphLab .insight")
            t.wait_for_selector(".audit-ols:not(#normas)")
            t.click(".audit-ols:not(#normas) summary")
            t.locator(".audit-ols:not(#normas)").evaluate("e=>e.scrollIntoView()")
            assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
            t.screenshot(path=f"/tmp/screens/{w}.png")
            t.select_option("#u1","3")
            t.select_option("#u3","3")
            t.fill("#evid","Exemplo com área acima do máximo")
            assert "item 4 pendente" in t.inner_text("#score")
            t.click("#record")
            assert t.evaluate("IE.P.revisoesUrbanas.at(-1).items[3]===null")
            t.locator("#normas").evaluate("e=>e.scrollIntoView()")
            t.screenshot(path=f"/tmp/screens/normas-{w}.png")
            t.select_option("#moNc","0.99")
            assert not t.locator(".audit-ols:not(#normas)").count()
            assert t.evaluate("""async()=>{let a=IE.P,b=IE.novoProjeto('B');await IEDB.setProj(b.id,JSON.stringify(b));
              a.nome='Alterado';IE.salvar();IE.salvar();IE.abrir(b.id);
              await new Promise(r=>setTimeout(r,150));
              return JSON.parse(IEDB.proj(a.id)).nome==='Alterado' && !IE.ultimoModelo && IE.estSalvar!=='salvando'}""")
            print(w,flush=True)
            t.context.close()
if __name__ == "__main__":
    run()
