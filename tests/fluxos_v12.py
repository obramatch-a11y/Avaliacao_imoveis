"""Executar na raiz com python tests/fluxos_v12.py e Playwright Chromium."""
import os
from playwright.sync_api import sync_playwright
import pathlib,urllib.parse
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu'])
 for w in [390,320,360,412,720,768,1024,1366]:
  p=b.new_page(locale="pt-BR",viewport={'width':w,'height':844},is_mobile=w<900,has_touch=w<900)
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
  go("base");p.click("#firstSample")
  btn=p.locator("#quickRow button")
  assert btn.is_visible()
  assert p.locator("#toast").bounding_box()["y"]+p.locator("#toast").bounding_box()["height"]<=btn.bounding_box()["y"]
  btn.click()
  d=p.locator("dialog.v12-edit")
  d.locator("select").select_option("oferta")
  d.locator("[name=fonte]").fill("Visita 08")
  d.locator("[name=area_privativa]").fill("-82")
  d.locator("[name=valor_total]").fill("434.600,00")
  d.locator(".pri").click()
  assert d.is_visible() and "positivo" in d.locator("[role=alert]").inner_text()
  d.locator("[name=area_privativa]").fill("82,00")
  assert "5.300,00" in d.locator("output").inner_text()
  assert d.evaluate("el=>el.scrollWidth<=el.clientWidth")
  d.locator(".pri").click()
  assert p.evaluate("IE.P.amostras[0].valor_total===434600 && !IE.P.amostras[0].usar")
  btn.click();d.locator("select").select_option("venda");p.keyboard.press("Escape")
  assert p.evaluate("IE.P.amostras[0].natureza==='oferta'")
  p.reload();btn.click()
  assert d.locator("[name=fonte]").input_value()=="Visita 08"
  d.locator("select").select_option("venda");d.locator(".pri").click()
  p.evaluate("IE.desfazer()")
  assert p.evaluate("IE.P.amostras[0].natureza==='oferta'")
  p.click("#gAdd")
  assert "#2" in btn.inner_text()
  p.locator(".negocio").first.select_option("venda")
  assert "#1" in btn.inner_text()
  btn.click()
  assert d.locator("[name=fonte]").input_value()=="Visita 08"
  d.locator("button").first.click()
  go("painel")
  assert "Registrado" in p.locator(".w9-path li").nth(3).inner_text()
  go("minuta")
  assert p.locator(".v12-section").count()==3
  assert p.evaluate("document.body.scrollWidth<=innerWidth")
  assert not errors,errors
  print("OK",w);p.close()
