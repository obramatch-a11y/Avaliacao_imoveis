"""Aula livre: navegação, prática e retomada sem escrever no caderno."""
import os
from shutil import which
from playwright.sync_api import sync_playwright

base=os.getenv("BASE","http://127.0.0.1:8765")
with sync_playwright() as api:
    browser=api.chromium.launch(executable_path=which("chromium"),args=["--no-sandbox"])
    p=browser.new_page(viewport={"width":320,"height":850})
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.goto(base+"/static/professor.html")
    p.wait_for_selector("#aula-livre option[value=m16b]",state="attached")
    ids=p.locator("#aula-livre option").evaluate_all("(options)=>options.map(o=>o.value)")
    assert len(ids)==33
    for k in ids[1:]:
        p.select_option("#aula-livre",k)
        assert p.is_visible("#conteudo-livre h2"),k
        assert p.locator("#conteudo-livre form [role=status]").inner_text(),k
        p.get_by_text("Recalcular cenário",exact=True).click()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),k
    p.select_option("#aula-livre","m01b")
    p.locator("#conteudo-livre section input").fill("6,45")
    p.get_by_text("Verificar cálculo",exact=True).click()
    assert "Resultado" in p.locator("#conteudo-livre section [role=status]").first.inner_text()
    p.get_by_text("Pedir dica",exact=True).click()
    p.get_by_text("Nova tentativa com outros dados",exact=True).click()
    assert p.locator("#conteudo-livre section input").input_value()==""
    p.reload()
    p.wait_for_selector("#conteudo-livre h2")
    assert p.input_value("#aula-livre")=="m01b"
    for w in [320,360,390,412,768,1024,1366,1920]:
        p.set_viewport_size({"width":w,"height":850})
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),w
    assert not errors,errors
    browser.close()
    print("32 aulas livres e 8 larguras OK")
