"""Provas finais por módulo. Raiz do repositório; BASE opcional para produção."""
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
BASE=os.getenv('BASE')
def resp(p,mid):
 return p.evaluate("""m=>{const st=JSON.parse(localStorage.getItem('obramatch.academia.provasfinais.v1'));const s=st[m].pratica.seed;
  return AvaliacaoPratica.prova(0,s,'final:'+m).map(q=>q.tipo==='calc'?q.resposta.toFixed(4).replace('.',','):q.tipo==='mc'?q.opcoes.findIndex(o=>o[1]):(q.certo?'V':'F'))}""",mid)
def preencher(box,r):
 for k,v in enumerate(r):
  f=box.locator('fieldset').nth(k)
  if isinstance(v,int):f.locator('input[type=radio]').nth(v).check()
  elif v in('V','F'):f.locator(f'input[value="{v}"]').check()
  else:f.locator('input[inputmode=decimal]').fill(v)
def run():
 with sync_playwright() as api:
  browser=api.chromium.launch(executable_path=os.getenv('CHROMIUM',which('chromium')),args=['--no-sandbox'])
  for w in [320,390,768,1366]:
   p=browser.new_page(viewport=dict(width=w,height=860));p.set_default_timeout(6000)
   errors=[];p.on('pageerror',lambda e:errors.append(e.stack))
   if BASE:p.goto(BASE+'/static/estudo.html')
   else:
    def route(r):
     f=Path(r.request.url.split('?')[0].replace('http://localhost/',''))
     if f.is_file() and f.resolve().is_relative_to(Path('static').resolve()):r.fulfill(path=f)
     else:r.fulfill(status=503,body='{}')
    p.route('**/*',route);p.goto('http://localhost/static/estudo.html')
   assert p.locator('#provasFinais details').count()==14
   assert '0 de 14' in p.inner_text('#provasFinais .pf-resumo')
   for mid in ['AV01','AV02','AV05','AV14']:
    d=p.locator(f'#provasFinais details[data-mod={mid}]');d.locator('summary').click()
    box=d.locator('.ap-box');box.wait_for()
    assert box.locator('fieldset').count()==12,(mid,box.locator('fieldset').count())
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'),(w,mid)
    r=resp(p,mid)
    preencher(box,r)
    p.reload()
    d=p.locator(f'#provasFinais details[data-mod={mid}]');d.locator('summary').click()
    box=d.locator('.ap-box');box.wait_for()
    assert box.locator('input[inputmode=decimal]').first.input_value()!='' ,'respostas persistem'
    box.get_by_role('button',name='Corrigir e ver minha nota').click()
    assert 'Aprovado' in box.locator('.ap-nota').inner_text(),(mid,box.locator('.ap-nota').inner_text())
   p.reload()
   assert '4 de 14' in p.inner_text('#provasFinais .pf-resumo')
   assert not errors,errors
   print(w,'ok',flush=True);p.close()
  browser.close()
if __name__=='__main__':run()
