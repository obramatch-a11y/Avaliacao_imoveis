"""Servidor local com uvicorn app.main:app --port 8765."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv('BASE','http://127.0.0.1:8765')
with sync_playwright() as api:
    b = api.chromium.launch(args=['--no-sandbox'])
    p = b.new_page()
    p.set_default_timeout(12000)
    errors = []
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('**/isolated-professor',lambda r:r.fulfill(content_type='text/html',body='<meta charset="utf-8"><body></body>'))
    p.goto(base+'/isolated-professor')
    p.evaluate('window.IE={u:{esc:v=>{const d=document.createElement("div");d.textContent=v;return d.innerHTML}}}')
    for name in ['professor','percurso','avaliacao-pratica','excel-passos','professor-v7']:
        p.add_style_tag(url='/static/'+name+'.css')
    for name in ['curriculo','avaliacao-pratica','excel-passos','excel-professor','avaliacao-professor','motor-v6','oficina-v7','professor-v7','professor']:
        p.add_script_tag(url='/static/'+name+'.js')
    p.evaluate('professor(document.body)')
    p.fill('[name=student]','simulado')
    p.fill('[name=secret]','teste-local-v7')
    p.click('button[value=new]')
    p.click('.om7 .focus>summary')
    p.click('.om7 .next')
    p.wait_for_selector('.step h3:text("2 de 6")')
    p.click('.om7 .r2>summary')
    for v,word in [('15','residual'),('0,85','Multiplique'),('85%','probabilidade')]:
        p.fill('.pct',v)
        p.click('.check')
        assert word in p.inner_text('.why')
    for i in range(20):
        p.select_option('.choice',str(i))
        p.select_option('.guess','igual')
        p.click('.om7 .test')
        assert p.locator('.result tr').count()>=6
        assert 'indefinido' not in p.inner_text('.result')
    p.fill('.lab7 textarea','Comparar RMSE na mesma amostra simulada.')
    p.click('.lab7 .record')
    p.wait_for_selector('.lab7 [role=status]:text("salvo")')
    for w in [320,360,390,412,768,1024,1366,1920]:
        p.set_viewport_size({'width':w,'height':900})
        assert p.eval_on_selector('.om7','e=>e.scrollWidth<=e.clientWidth+1 && e.getBoundingClientRect().right<=innerWidth+1'),w
        if os.getenv('EVIDENCIA'):
            p.locator('.lab7').screenshot(path=str(Path(os.environ['EVIDENCIA'])/f'lab-{w}.png'))
        print(w,'ok',flush=True)
    p.locator('.open').evaluate('e=>e.parentElement.open=true')
    p.click('.om7 .open')
    lab=p.frame_locator('.om7 iframe')
    lab.locator('.ll-resumo').wait_for()
    assert '0,974' in lab.locator('.ll-resumo').inner_text() or '0,975' in lab.locator('.ll-resumo').inner_text()
    lab.locator('tbody input, td input').first.fill('300')
    p.wait_for_timeout(600)
    assert not p.evaluate('localStorage.getItem("obramatch.academia.lablivre.v1")')
    p.click('.om7 .open')
    p.click('.study-tools>summary')
    p.select_option('.switch','m07')
    p.wait_for_selector('.om7 .focus>summary:text("M07")')
    p.select_option('.switch','m01')
    p.wait_for_selector('.om7 .focus>summary:text("M01")')
    p.click('.om7 .focus>summary')
    p.wait_for_selector('.step h3:text("2 de 6")')
    p.click('.r2>summary')
    assert 'RMSE' in p.input_value('.lab7 textarea')
    assert not errors,errors
    b.close()
