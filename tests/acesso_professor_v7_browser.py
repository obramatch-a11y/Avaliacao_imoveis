"""Acesso público e com caderno local, sem tocar em contas reais."""
import os
from shutil import which
from playwright.sync_api import sync_playwright

base = os.getenv("BASE", "http://127.0.0.1:8765")
with sync_playwright() as api:
    browser = api.chromium.launch(executable_path=which('chromium'), args=['--no-sandbox'])
    p = browser.new_page(viewport={"width":360,"height":820})
    errors = []
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.set_default_timeout(60000)
    p.goto(base+'/static/estudo.html#aulas',wait_until='domcontentloaded')
    p.click('.atalhos-professor a[href$="professor.html"]')
    p.wait_for_selector('.om7 .choice')
    assert p.locator('.choice option').count()==20
    p.click('a[href="#experimentos"]')
    p.select_option('.choice','19')
    p.select_option('.guess','diminui')
    p.click('.test')
    assert 'confirmada' in p.inner_text('.result')
    assert not p.is_visible('.record')
    def layout():
        for w in [320,360,390,412,768,1024,1366,1920]:
            p.set_viewport_size({"width":w,"height":820})
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(w,p.url)
        p.set_viewport_size({"width":360,"height":820})
    layout()
    print('Aula livre OK',flush=True)
    p.click('nav a[href="/base#academia"]')
    p.wait_for_selector('.omprof .atalhos-professor')
    layout()
    if os.getenv('SHOT'):p.screenshot(path='/tmp/entrada.png')
    p.fill('[name=student]','simulado')
    p.fill('[name=secret]','teste-local-v7')
    p.click('button[value=new]')
    p.click('.journey .atalhos-professor button:first-of-type')
    p.wait_for_selector('.om7 .step h3')
    p.click('.journey .atalhos-professor button:last-of-type')
    p.wait_for_selector('.om7 .choice')
    layout()
    assert not errors,errors
    print('Professor com e sem caderno OK')
    browser.close()
