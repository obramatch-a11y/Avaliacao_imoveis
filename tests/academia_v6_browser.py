"""Run from repository root. Requires Chromium, Playwright, SciPy."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from scipy.stats import linregress
import numpy as np
import json
from shutil import which
import subprocess
# Ordem canônica das 32 lições (static/curriculo.js), igual à usada pelo Professor.
ORDER=json.loads(subprocess.check_output(['node','-e','const C=require("./static/curriculo.js");const k=[];for(let i=1;i<=16;i++)k.push("m"+String(i).padStart(2,"0"),"m"+String(i).padStart(2,"0")+"b");const ix=id=>C.modulos.findIndex(m=>m.id===C.atividades[id]);process.stdout.write(JSON.stringify(k.map((x,n)=>[x,n]).sort((a,b)=>ix(a[0])-ix(b[0])||a[1]-b[1]).map(x=>x[0])))']))

def run():
 with sync_playwright() as api:
  browser=api.chromium.launch(executable_path=os.getenv('CHROMIUM',which('chromium')),args=['--no-sandbox'])
  for w in [320,360,390,412,768,1366,1920]:
   p=browser.new_page(viewport=dict(width=w,height=860))
   p.set_default_timeout(2500)
   errors=[]
   p.on('pageerror',lambda e:errors.append(e.stack))
   def route(r):
    f=Path(r.request.url.split('?')[0].replace('http://localhost/',''))
    if f.is_file() and f.resolve().is_relative_to(Path('static').resolve()):r.fulfill(path=f)
    else:r.fulfill(status=503,body='{}')
   p.route('**/*',route)
   p.goto('http://localhost/static/estudo.html')
   assert not errors,errors
   def tab(i):
    p.evaluate('n=>Academia.ir(n)',['formacao','norma','grau','intervalos','clinica','escritorio','revisao','portfolio'][i])
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,i,p.evaluate('Array.from(document.querySelectorAll("*")).filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.id||e.className).slice(0,12)'))
   for i in range(8):tab(i)
   tab(1)
   assert p.locator("[data-open]").count()==14
   tab(2)
   for m in range(5):
    p.select_option("#method",str(m))
    assert p.locator(".level").count()==[6,4,3,9,3][m]
   tab(4)
   for i in range(13):
    p.select_option('#metric',str(i))
    assert p.locator('#plot circle').count()==48
   p.locator('#plot circle').nth(9).click()
   assert '#10' in p.inner_text('#inspect')
   if w==390:
    # API contract fixture, independent of the browser calculations.
    def model(route):
     body=route.request.post_data_json
     area=body['avaliando']['Área']
     amount=area*5000+90000
     route.fulfill(json=dict(estimativa=dict(escala_original=dict(estimativa=amount,ic=[amount-10000,amount+10000],ip=[amount-20000,amount+20000])),modelo=dict(n=48,k=3,gl_residuos=44,r2_ajustado=.8,erro_padrao_regressao=12000,coeficientes=[90000,5000,0,0],nomes=['constante','Área','Vagas','Idade'],F_p_valor=.01,p_valores=[.1,.01,.5,.8]),observacoes=[dict(id=1,cook=.1)]))
    p.route('**/api/modelo',model)
    p.evaluate('window.painelGraficos=()=>{}')
    p.evaluate("Academia.ir('simulador')")
    p.click('#inputs details summary')
    p.select_option('#expectArea','1')
    p.fill('#area','90')
    p.click('#practice form button')
    p.wait_for_selector('#compareArea:has-text("confirma")')
    assert '40.000' in p.inner_text('#compareArea')
    p.evaluate("Academia.ir('cub')")
    p.fill('#oficinaCub [name=resposta]','327018')
    p.click('#oficinaCub button')
    assert 'Correto' in p.inner_text('#oficinaCub output')
    result=p.evaluate('AcademiaV6.fit(rows,82)')
    x,y=np.array([(r['area'],r['total']) for r in result['points']]).T
    def fit(x,y,a):
     line=linregress(x,y)
     return line.intercept+line.slope*a
    assert np.isclose(result['value'],fit(x,y,82),rtol=1e-10)
    for i,d in enumerate(result['points']):
     assert np.isclose(d['loo'],y[i]-fit(np.delete(x,i),np.delete(y,i),x[i]),atol=1e-6)
    tab(2)
    if p.input_value('#method')!='0':p.select_option('#method','0')
    p.click('#verify6')
    assert 'insuficientes' in p.inner_text('#trace')
    for j,v in enumerate('333133'):
     p.locator('.level').nth(j).select_option(v)
     p.locator('.proof').nth(j).fill('anexo '+str(j))
    if p.input_value('#method')!='0':p.select_option('#method','0')
    p.click('#verify6')
    assert 'I · 16' in p.inner_text('#trace')
    tab(3)
    assert 'precisão III' in p.inner_text('#ranges')
    p.select_option('#origin',index=1)
    assert 'Predição' in p.inner_text('#ranges')
    tab(5)
    for i in range(10):
     p.select_option('#client',str(i))
     p.locator('#file6 details summary').nth(0).click()
     p.locator('#file6 textarea').first.fill('teste de proposta')
     p.click('#board')
     assert 'teste de proposta' in p.inner_text('#jury')
    tab(7)
    with p.expect_download() as dl:p.click('#download6')
    assert len(json.loads(dl.value.path().read_text())['cases'])==10
    tab(1)
    for v in [14,5000,300,4800,561,30,29,-25,5408]:
     p.fill('#num6',str(v));p.click('#check6')
     assert '10/10' in p.inner_text('#feedback6'),p.inner_text('#feedback6')
     p.click('#feedback6 button')
    p.reload()
    assert p.locator('#work6 details').count()>=9
    for j in range(10):
     r=p.evaluate("""(()=>{const st=JSON.parse(localStorage.getItem('obramatch.estudo.urbano.v1'));const i=st.i;
      return AvaliacaoPratica.prova(i,st.pratica[i].seed,'guiado').map(q=>q.tipo==='calc'?q.resposta.toFixed(4).replace('.',','):q.tipo==='mc'?q.opcoes.findIndex(o=>o[1]):(q.certo?'V':'F'))})()""")
     box=p.locator('#lesson .ap-box')
     assert p.is_disabled('#next')
     for k,v in enumerate(r):
      f=box.locator('fieldset').nth(k)
      if isinstance(v,int):f.locator('input[type=radio]').nth(v).check()
      elif v in('V','F'):f.locator(f'input[value="{v}"]').check()
      else:f.locator('input[inputmode=decimal]').fill(v)
     p.reload()
     box=p.locator('#lesson .ap-box')
     box.get_by_role('button',name='Corrigir e ver minha nota').click()
     assert 'Aprovado' in box.locator('.ap-nota').inner_text()
     if j<9:p.click('#next')
    p.evaluate("Academia.segmento('estat')")
    for j in range(10):
     r=p.evaluate("""(()=>{const st=JSON.parse(localStorage.getItem('obramatch.academia.estatistica.v1'));const i=st.i;
      return AvaliacaoPratica.prova(i,st.pratica[i].seed).map(q=>q.tipo==='calc'?q.resposta.toFixed(4).replace('.',','):q.tipo==='mc'?q.opcoes.findIndex(o=>o[1]):(q.certo?'V':'F'))})()""")
     box=p.locator('#statsLab .ap-box')
     for k,v in enumerate(r):
      f=box.locator('fieldset').nth(k)
      if isinstance(v,int):f.locator('input[type=radio]').nth(v).check()
      elif v in('V','F'):f.locator(f'input[value="{v}"]').check()
      else:f.locator('input[inputmode=decimal]').fill(v)
     box.get_by_role('button',name='Corrigir e ver minha nota').click()
     if j<9:p.locator('#statsLab button',has_text='Continuar').click()
    assert '10 de 10' in p.inner_text('#statsCount')
    p.route('**/isolated-professor',lambda r:r.fulfill(content_type='text/html',body='<body></body>'))
    p.goto('http://localhost/isolated-professor')
    p.evaluate("""()=>{document.body.replaceChildren();window.IE={u:{esc:v=>{const d=document.createElement('div');d.textContent=v;return d.innerHTML}}}}""")
    p.add_script_tag(url='/static/curriculo.js')
    p.add_script_tag(url='/static/professor.js')
    p.evaluate('professor(document.body)')
    def login(new):
     p.fill('[name=student]','simulado')
     p.fill('[name=secret]','apenas-teste-local')
     p.click('button[value=new]' if new else '.omprof form button:first-of-type')
     p.wait_for_selector('.exam',state='attached')
    login(True)
    p.fill('.exam [name=reason]','rascunho simulado')
    p.wait_for_selector('.exam small:has-text("Rascunho cifrado")')
    if not p.locator('.study-tools').evaluate('d=>d.open'):p.click('.study-tools summary')
    p.click('[data-action=close]')
    login(False)
    p.wait_for_selector('.exam small:has-text("recuperado")')
    assert p.input_value('.exam [name=reason]')=='rascunho simulado'
    for j in range(32):
     print('aula',j,flush=True)
     code=ORDER[j]
     p.wait_for_function("c=>document.querySelector('.switch')?.value===c",arg=code)
     for v in ([0,1] if j==0 else [0]):
      result=p.evaluate("""async ([c,v])=>{
        const lesson=c.endsWith('b')?(await import('/static/licoes-v5/aplicacoes.mjs')).aplicacao(Number(c.slice(1,3))):(await import('/static/licoes-v5/'+c+'.mjs')).lesson;
        return lesson.task(v).result;
      }""",[code,v])
      p.fill('.exam [name=result]',str(result))
      p.locator('.exam [name=choice]').nth(0 if j==v==0 else (j+1+v)%3).check()
      p.fill('.exam [name=reason]','Exercício de teste com justificativa simulada.')
      p.click('.exam button')
      p.wait_for_function("s=>document.querySelector('.correction strong')?.textContent.includes(s)",arg='7/10' if j==v==0 else '10/10')
     if j<31:p.click('.onward')
    if not p.locator('.study-tools').evaluate('d=>d.open'):p.click('.study-tools summary')
    p.click('[data-action=close]')
    login(False)
    assert '32/32' in p.inner_text('.correction')
   assert not errors,errors
   print(w,'ok',flush=True)
   p.close()
  browser.close()
if __name__=='__main__':run()
