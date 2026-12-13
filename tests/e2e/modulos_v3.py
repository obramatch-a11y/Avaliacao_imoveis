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
        for w in [320,360,375,390,393,412,430,768,1024,1366,1440,1920]:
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
            t.on("pageerror",lambda e: errors.append(str(e)))
            t.goto("http://local/#projetos")
            t.wait_for_selector("#pNovo")
            def snap(name):
                t.screenshot(path=f"/tmp/screens/{os.environ.get('PHASE','before')}-{name}-{w}.png")
            snap("home")
            t.click("#pNovo")
            t.wait_for_function("!!window.IE?.P")
            for k in t.evaluate("IE.modulos.map(x=>x.id)"):
                t.evaluate("k=>IE.ir(k)",k)
                t.wait_for_timeout(70)
                if t.evaluate("document.documentElement.scrollWidth>innerWidth||view.scrollWidth>view.clientWidth+2"): print("wide",w,k,flush=True)
                snap(k)
            t.goto("http://local/static/estudo.html")
            t.wait_for_selector("#print:enabled")
            snap("curso")
            print(w,errors,flush=True)
            t.context.close()
run()
