import os,pathlib,urllib.parse
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"),args=['--no-sandbox','--disable-gpu'])
 for w in [390,320,768,1366]:
  p=b.new_page(viewport={"width":w,"height":820},has_touch=True,is_mobile=w<800)
  errors=[]
  def serve(r):
   f=pathlib.Path(urllib.parse.urlsplit(r.request.url).path.lstrip('/'))
   if f.is_file():
    if f.suffix=='.mjs':r.fulfill(path=f,content_type='text/javascript')
    else:r.fulfill(path=f)
   else:r.fulfill(status=404,body="{}")
  p.route("**/*",serve)
  p.on("pageerror",lambda e:errors.append(str(e)))
  p.set_default_timeout(4000)
  p.goto("http://localhost/static/estudo.html#progresso")
  p.locator('[data-aba=casos]').click()
  p.wait_for_selector("#casoIntegral")
  for i in range(10):
   p.select_option("#casoIntegral",str(i))
   form=p.locator("#casosIntegrais form").filter(has=p.locator("[name=justification]"))
   assert form.locator("fieldset").count()==3
   assert form.locator('input[type=radio]').count()==9
   form.locator('[name=justification]').fill("Minha decisão está vinculada à ficha "+str(i))
   form.locator('[name=defense]').fill("Conferiria o documento antes da conclusão.")
   form.get_by_text("Revisar meu argumento antes de enviar").click()
   assert form.locator('input[type=checkbox]:visible').count()==3
   assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1")
  p.reload()
  assert p.locator("[name=justification]").input_value().endswith("9")
  assert not errors,errors
  print("OK",w)
