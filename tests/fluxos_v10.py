"""Executar na raiz com python tests/fluxos_v10.py e Playwright Chromium."""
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
  go("base")
  p.click("#firstSample")
  f=p.locator('.gh[data-k="natureza"] .fl')
  bb=f.bounding_box()
  assert min(bb["height"],bb["width"])>=24
  assert p.locator("#toast").bounding_box()["y"]+p.locator("#toast").bounding_box()["height"]<p.locator("#destinos").bounding_box()["y"] if w<=900 else True
  f.focus()
  p.keyboard.press("Enter")
  p.locator("#ftxt").wait_for()
  p.keyboard.press("Escape")
  assert p.locator("#ftxt").count()==0
  go("laboratorio")
  assert p.locator("#lab-run").is_disabled()
  assert p.locator(".v10-empty").is_visible()
  assert "marcada" not in p.locator("#bar").inner_text()
  go("minuta")
  p.fill('[name=metodo]',"Em estudo")
  go("painel")
  assert "Pendente" in p.locator(".w9-path li").nth(5).inner_text()
  p.evaluate("""()=>{let p=IE.P; p.amostras=[1,2].map(id=>({id,usar:true,area_privativa:100,valor_total:350000*id,fonte:"Fictício",bairro:"Centro",hist:[],_orig:{}}));IE.salvar(true);const m={data:"2026-12-22",nome:"Modelo demonstrativo",n:2,versaoBase:p.revisaoTecnica,assinatura:"m1",r2aj:0.88};p.modelos=[m];IE.associarModelo(p,m);IE.salvar(true,true)}""")
  go("minuta")
  assert "Modelo demonstrativo" in p.locator(".w9-paper").inner_text()
  go("painel")
  assert "Registrado" in p.locator(".w9-path li").nth(5).inner_text()
  go("geografia")
  p.click(".v10-pair summary")
  assert "3.500" in p.locator(".v10-pair-result").inner_text()
  p.evaluate("IE.salvar(true)")
  go("painel")
  assert "Pendente" in p.locator(".w9-path li").nth(5).inner_text()
  go("minuta")
  p.select_option(".v10-model select","")
  p.click(".v10-memory summary")
  p.fill("[name=metodo]","Comparativo por fatores")
  p.fill("[name=fonteCalculo]","Fichas 1 e 2")
  p.fill("[name=resultadoCalculo]","350000")
  p.fill("[name=memoria]","Dados fictícios. 100 x 3500 = 350000")
  p.click("[data-confirm]")
  go("painel")
  assert "Registrado" in p.locator(".w9-path li").nth(5).inner_text()
  assert not errors,errors
  print("OK",w)
  p.close()
