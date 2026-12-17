"""Avaliação prática e Excel passo a passo no Professor. Rodar da raiz do repositório (Chromium + Playwright).
BASE opcional (ex.: https://avaliacao-imoveis-j39l.onrender.com) testa a produção; sem BASE usa os arquivos locais."""
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
BASE=os.getenv('BASE')
LICOES=['m01','m04','m05','m06','m10','m14','m16','m01b','m06b','m16b']
def run():
 with sync_playwright() as api:
  browser=api.chromium.launch(executable_path=os.getenv('CHROMIUM',which('chromium')),args=['--no-sandbox'])
  for w in [320,390,768,1366]:
   p=browser.new_page(viewport=dict(width=w,height=860))
   p.set_default_timeout(6000)
   errors=[]
   p.on('pageerror',lambda e:errors.append(e.stack))
   host=BASE or 'http://localhost'
   if not BASE:
    def route(r):
     f=Path(r.request.url.split('?')[0].replace('http://localhost/',''))
     if f.is_file() and f.resolve().is_relative_to(Path('static').resolve()):r.fulfill(path=f)
     else:r.fulfill(status=503,body='{}')
    p.route('**/*',route)
   p.route('**/isolated-professor',lambda r:r.fulfill(content_type='text/html',body='<body></body>'))
   p.goto(host+'/isolated-professor')
   p.evaluate("""()=>{document.body.replaceChildren();window.IE={u:{esc:v=>{const d=document.createElement('div');d.textContent=v;return d.innerHTML}}}}""")
   for u in ['avaliacao-pratica.css','excel-passos.css']:p.add_style_tag(url='/static/'+u)
   for u in ['curriculo.js','avaliacao-pratica.js','excel-passos.js','excel-professor.js','avaliacao-professor.js','professor.js']:p.add_script_tag(url='/static/'+u)
   p.evaluate('professor(document.body)')
   p.fill('[name=student]','simulado');p.fill('[name=secret]','apenas-teste-local');p.click('button[value=new]')
   p.wait_for_selector('.exam',state='attached')
   for c in LICOES:
    p.evaluate("c=>{const s=document.querySelector('.switch');s.value=c;s.dispatchEvent(new Event('change',{bubbles:true}))}",c)
    p.wait_for_function("c=>document.querySelector('.switch')?.value===c&&!document.querySelector('.switch').closest('[inert]')&&AvaliacaoPratica.bancos['prof:'+c]&&document.querySelector('.ap-box')",arg=c)
    assert p.locator('.gl-excel').count()>=1,(c,'sem bloco Excel')
    txt=p.inner_text('article')
    assert 'Resultado esperado' in txt,(c,)
    assert 'INV.T.2C' not in p.inner_text('body')
    box=p.locator('.ap-box')
    assert box.locator('fieldset').count()==6,(c,box.locator('fieldset').count())
    r=p.evaluate("""c=>AvaliacaoPratica.prova(0,1,'prof:'+c).map(q=>q.tipo==='calc'?q.resposta.toFixed(4).replace('.',','):q.tipo==='mc'?q.opcoes.findIndex(o=>o[1]):(q.certo?'V':'F'))""",c)
    for k,v in enumerate(r):
     f=box.locator('fieldset').nth(k)
     if isinstance(v,int):f.locator('input[type=radio]').nth(v).check()
     elif v in('V','F'):f.locator(f'input[value="{v}"]').check()
     else:f.locator('input[inputmode=decimal]').fill(v)
    box.get_by_role('button',name='Corrigir e ver minha nota').click()
    assert 'Aprovado' in box.locator('.ap-nota').inner_text(),(c,box.locator('.ap-nota').inner_text())
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,c)
   assert not errors,errors
   print(w,'ok',flush=True)
   p.close()
  browser.close()
if __name__=='__main__':run()
