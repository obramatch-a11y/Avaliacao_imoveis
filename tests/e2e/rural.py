import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 errors=[]
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 t=b.new_page()
 t.on("pageerror",lambda err:(errors.append(err),print(err)))
 t.goto('http://localhost:8835')
 t.wait_for_timeout(300)
 t.set_default_timeout(3500)
 t.evaluate("IE.P=IE.novoProjeto('Ensaio isolado');IE.ir('custos')")
 for w in (320,390,1366):
  t.set_viewport_size(dict(width=w,height=800))
  t.locator("#rural summary").click()
  t.select_option("#modoRural","vti")
  for k,v in dict(base=1000,vbr=200,vbnr=300,aa=50,pa=80).items():
   t.fill('#rural [name='+k+']',str(v))
  t.click("#rural button")
  t.locator("#rural [role=status]").filter(has_text="1.470,00").wait_for()
  t.select_option("#modoRural","amostra")
  t.fill("#rural [name=n]","8")
  t.fill("#rural [name=k]","3")
  t.click("#rural button")
  t.locator("#rural [role=status]").filter(has_text="Anexo A.2").wait_for()
  assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
  t.locator("#rural summary").click()
 assert not errors
 print("Rural OK")
