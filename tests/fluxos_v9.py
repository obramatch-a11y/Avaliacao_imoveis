"""Executar na raiz com python tests/fluxos_v9.py e Playwright Chromium."""
import os
from playwright.sync_api import sync_playwright
import pathlib,urllib.parse
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu'])
 for w in [390,320,360,412,720,768,1024,1366]:
  p=b.new_page(viewport={'width':w,'height':844},is_mobile=w<900,has_touch=w<900)
  def serve(r):
   f=pathlib.Path(urllib.parse.urlsplit(r.request.url).path.lstrip("/") or "index.html")
   if f == pathlib.Path("index.html"): return r.fulfill(content_type="text/html",body=pathlib.Path("templates/base.html").read_text().replace("{{ boot|tojson }}","{}"))
   if f.is_file():r.fulfill(path=f)
   else:r.fulfill(status=404,body="{}")
  p.route('**/*',serve)
  p.set_default_timeout(3000)
  p.goto('http://localhost/#projetos')
  p.locator('#pNovo').click()
  errors=[]
  p.on('pageerror',lambda ex:errors.append(str(ex)[:120]))
  def go(n):
   p.goto('http://localhost/#'+n);p.wait_for_timeout(90)
  def snap(n):
   p.wait_for_timeout(80)
   bad=p.evaluate("""()=>Array.from(document.querySelectorAll('body,main,.page,.w9-grid,.w9,.w9-actions,.phone-nav,.project-tools,.project-list,.w9-path,.w9-paper,#bar')).filter(x=>x.clientWidth&&x.scrollWidth>x.clientWidth+1).map(x=>[x.className,x.scrollWidth,x.clientWidth])""")
   assert not bad,(w,n,bad)
  go('projetos');snap('home')
  p.locator('.next-step a[href="#painel"]').first.click()
  snap("start")
  p.locator('#w9-id input[name=nome]').fill("Boa Viagem")
  p.locator('#w9-id input[name=contratante]').fill("Exemplo")
  p.locator('#w9-id input[name=finalidade_trabalho]').fill("Venda")
  p.locator('#w9-id button').click();snap('painel')
  go('diagnostico')
  p.locator('input[name=where]').fill('Sala')
  go('painel');go('diagnostico')
  assert p.locator('input[name=where]').input_value()=='Sala'
  p.locator('input[name=date]').fill('2026-12-21')
  for k in ['sign','proof','cause','prognosis','specialist','test','next']:p.locator('input[name='+k+']').fill('Teste '+k)
  p.get_by_text('Registrar ocorrência',exact=True).click()
  p.locator('[data-done]').wait_for()
  p.locator('.w9-sketch summary').click()
  p.get_by_text('Ativar desenho',exact=True).click()
  frame=p.locator('.w9-frame');frame.scroll_into_view_if_needed();box=frame.bounding_box()
  p.mouse.move(box['x']+10,box['y']+15);p.mouse.down();p.mouse.move(box['x']+85,box['y']+45,steps=5);p.mouse.up()
  assert p.evaluate('IE.P.oficina.reports[0].tracos.length===1')
  snap('diagnostico')
  p.evaluate("""()=>{const p=IE.P;p.avaliando.latitude=-8.12;p.avaliando.longitude=-34.9;p.amostras=[1,2,3].map(i=>({id:i,latitude:-8.12+i*.005,longitude:-34.9+i*.002,bairro:'Zona '+i,fonte:'Teste',area_privativa:80,valor_total:550000,usar:true,hist:[],_orig:{}}));IE.salvar(true)}""")
  go('geografia');p.locator('.leaflet-container').wait_for()
  assert p.locator('.w9-results button').count()==3
  snap("map")
  p.locator('.radius').fill('1')
  assert p.locator('.w9-results button').count()==1
  p.locator('.w9-results button').first.click()
  p.locator('.w9-evidence input').fill('Fonte A')
  p.locator('.w9-evidence textarea').fill('Teste de verificação')
  p.locator('.w9-evidence button').click()
  p.locator('.clear').click()
  p.locator('.draw').click()
  for x,y in [(65,85),(194,90),(110,180)]:p.locator('.w9-map').click(position={'x':x,'y':y})
  p.locator('.draw').click()
  assert p.locator('.draw').inner_text()=='Traçar área'
  p.locator('.clear').click()
  assert p.locator('.w9-results button').count()==3
  snap('geo')
  go('minuta');p.locator('input[name=valor]').fill('450000,00');p.locator('textarea[name=fundamento]').fill('Exemplo de justificativa')
  assert '450.000,00' in p.locator('.w9-paper').inner_text()
  assert p.locator('.w9-paper polyline').count()==2
  snap('minuta')
  go('painel');p.reload();p.click('.v11-id summary');p.locator('#w9-id').wait_for()
  assert p.evaluate('IE.P.amostras[0].evidenciasV9.length===1 && IE.P.cadernoV9.valor==="450000,00"')
  for n in ['projetos','base','pesquisa','laboratorio','modelo','exportar','academia','orca','avaliando']:
   go(n);snap(n)
  go('laboratorio')
  p.evaluate("""()=>IE.compararV9(document.querySelector('.lab-out'),[1,2].map(i=>({label:'Modelo '+i,result:{k:i,loo:{rmse:i,mae:i},r2_ajustado:0.9,max_cook:0.3,estimativa:2000}})),()=>{},'R$/m²')""")
  assert p.locator('.w9-metrics tr').count()==7
  snap('comparar')
  assert not errors, errors
  print('DONE' ,w,errors)
  p.close()
