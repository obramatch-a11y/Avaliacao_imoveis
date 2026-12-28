"""Executar na raiz com python tests/tabela_situacao.py e Playwright Chromium."""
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
  p.locator("#firstSample").click()
  select=p.locator(".negocio").first
  assert select.input_value()==""
  select.select_option("venda")
  p.locator("#gCols").click()
  p.locator('[data-hide="natureza"]').click()
  assert p.locator(".negocio").count()==0
  p.locator('[data-show="natureza"]').click()
  p.locator('[data-close]').click()
  assert select.input_value()=="venda"
  go("variaveis")
  p.locator("#vNova").click()
  p.fill("#nvN","Distância")
  p.click("#nvOk")
  p.locator(".gc.act").wait_for()
  assert p.evaluate("IE.grid.cols[IE.grid.act.c]")== "v_distancia"
  if w<900:p.locator(".gc.act").tap()
  else:p.locator(".gc.act").dblclick()
  p.locator("input.cell").fill("45")
  p.locator("input.cell").press("Enter")
  assert p.evaluate("IE.P.amostras[0].v_distancia")==45
  go("variaveis")
  p.locator('[data-o=mais]').first.click();p.locator('[data-o=toggle]').first.click()
  p.reload()
  p.locator("#vSituacao").click()
  assert select.input_value()=="venda"
  assert p.evaluate("IE.P.amostras[0].v_distancia")==45
  p.evaluate("""IE.importarCSV("Área;Preço;Situação\\n80;350000;Oferta\\n60;320000;Venda","Exemplo")""")
  assert p.evaluate("IE.P.amostras.map(a=>a.natureza)")==["venda","oferta","venda"]
  if w<=720:p.locator(".mobileJob button").click()
  p.locator("#gBusca").fill("inexistente")
  p.locator("#gAdd").click()
  assert p.evaluate("IE.grid.rows[IE.grid.act.r].id===IE.P.amostras.at(-1).id")
  assert p.evaluate("document.body.scrollWidth<=innerWidth+1")
  assert not errors,errors
  print("OK",w)
  p.close()
