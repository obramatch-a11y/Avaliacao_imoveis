from playwright.sync_api import sync_playwright
erros=[]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    for nome,w,h in (("celular",412,900),("desktop",1280,800)):
        pg=b.new_context(viewport={"width":w,"height":h}).new_page(); pg.on("pageerror",lambda e:erros.append(str(e)))
        pg.goto("http://127.0.0.1:8765/coleta/teste1/resultado"); pg.wait_for_selector(".grow")
        cab=pg.locator(".ghead .gh").all_inner_texts()
        vis=pg.evaluate("(()=>{const sc=document.querySelector('.gscroll').getBoundingClientRect();return [...document.querySelectorAll('.ghead .gh')].filter(e=>{const r=e.getBoundingClientRect();return r.right<=sc.right+1&&r.left>=sc.left-1}).map(e=>e.innerText.trim())})()")
        print(nome,"colunas totais:",len(cab),"visíveis sem rolar:",vis,"altura linha:",pg.evaluate("document.querySelector('.grow').offsetHeight"))
        if nome=="celular": pg.screenshot(path="/tmp/celular.png")
        pg.close()
    b.close()
print("ERROS:",erros)
