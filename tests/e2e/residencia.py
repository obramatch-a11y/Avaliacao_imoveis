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
            t.click("a[href='/static/residencia.html']")
            t.wait_for_selector("#questions fieldset")
            assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
            t.screenshot(path=f"/tmp/screens/res-{w}.png")
            assert t.locator("#choose option").nth(1).is_disabled()
            def submit(answers):
                for j,a in enumerate(answers):
                    if isinstance(a,str):
                        t.fill(f'input[name=q{j}]',a)
                    else:
                        t.check(f'input[name=q{j}][value="{a}"]')
                t.fill("#draft","Minha decisão e sua justificativa.")
                t.click("#exam button")
                assert t.locator(".review").count()==5
                assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
            submit([0,"1",1,"1",2])
            assert "6 de 10" in t.inner_text("#result")
            t.click("#advance")
            t.fill("input[name=q1]","6.300")
            t.reload()
            assert t.input_value("input[name=q1]")=="6.300"
            submit([0,"6.300",1,"2",2])
            assert "10 de 10" in t.inner_text("#result")
            if w in (390,1366):
                for answers in [["24","446800","38000",1,0],["180000","36",0,"16",1],[1,2,"12","6000",0]]:
                    t.click("#advance")
                    submit(answers)
                    assert "Aprovado" in t.text_content("#result"), (answers,t.locator(".review").all_inner_texts())
                assert t.inner_text("#count")=="4 de 4"
                t.screenshot(path=f"/tmp/screens/final-{w}.png")
                with t.expect_download() as dl:
                    t.click("#advance")
                txt=dl.value.path().read_text()
                assert "6/10" in txt and "8/10" in txt and "Auditoria do laudo" in txt
            print(w,flush=True)
            t.context.close()
if __name__ == "__main__":
    run()
