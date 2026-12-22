"""Executar na raiz com python tests/fluxos_v11.py e Playwright Chromium."""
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
  def step(i,state):
   assert state in p.locator(".w9-path li").nth(i).inner_text(),(w,i,p.locator(".w9-path li").nth(i).inner_text())
  go("base");p.click("#firstSample")
  if w>=1024:
   for key in ['area_privativa','valor_total']:
    assert p.locator(f'.gh[data-k="{key}"]').first.evaluate("el=>el.firstChild.scrollWidth<=el.firstChild.clientWidth")
  go("painel");step(3,"Pendente")
  y=p.locator("#w9-id").bounding_box()["y"]
  assert 0<=y<700
  assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
  go("minuta")
  p.fill("[name=metodo]","Comparativo por fatores")
  p.click(".v10-memory summary")
  p.fill("[name=fonteCalculo]","Ficha 1")
  p.fill("[name=resultadoCalculo]","350000")
  p.fill("[name=memoria]","a");p.click("[data-confirm]")
  assert "operação" in p.inner_text(".v11-hint")
  go("painel");step(5,"Pendente")
  go("base")
  p.evaluate("()=>{Object.assign(IE.P.amostras[0],{fonte:'Ficha 1',natureza:'oferta',area_privativa:100,valor_total:350000,usar:true});IE.salvar(true)}")
  go("minuta");p.click(".v10-memory summary")
  p.fill("[name=memoria]","100 x 3500 = 350000");p.click("[data-confirm]")
  p.fill("[name=valor]","350000");p.fill("[name=fundamento]","Aplicação da mediana da amostra")
  p.click("[data-value]")
  go("painel")
  for i in (3,5,7):step(i,"Registrado")
  go("base");p.locator("select.negocio").first.select_option("venda")
  go("painel");step(7,"Pendente");step(5,"Pendente")
  go("minuta");p.reload()
  assert p.input_value("[name=valor]")=="350000"
  assert "rascunho" in p.inner_text(".w9-paper")
  assert not errors,errors
  print("OK",w,y)
  p.close()
