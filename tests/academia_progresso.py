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
  mod=p.locator("#jornada .modulos")
  p.locator("#jornada summary").first.tap()
  mod.locator("summary").tap()
  p.wait_for_timeout(220)
  print(w,mod.evaluate('d=>d.open'),mod.locator("li:visible").count(),errors)
  assert mod.locator("li:visible").count()==14
  p.evaluate("document.dispatchEvent(new Event('academia:progresso'))")
  assert mod.evaluate("d=>d.open")
  mod.locator("summary").tap()
  assert not mod.evaluate("d=>d.open")
  for tab in ["aulas","videos","praticar","casos","progresso"]:
   p.locator('[data-aba="'+tab+'"]').tap()
   assert p.locator('[data-painel="'+tab+'"]').is_visible(),tab
  exams=p.locator("#provasFinais details[data-mod]")
  assert exams.count()==14
  for j in range(14):
   exam=exams.nth(j)
   exam.locator("summary").first.tap()
   exam.locator(".ap-box").first.wait_for()
   assert exam.locator(".ap-q").count()==12
  first,second=exams.nth(0),exams.nth(1)
  for exam in [first,second]:
   exam.locator('input[type=radio]').first.check()
  assert first.locator('input[type=radio]').first.is_checked()
  if w==390:
   def answer(box,bank,bad):
    qs=p.evaluate("""b=>AvaliacaoPratica.prova(0,1,b).map(q=>q.tipo==='calc'?String(q.resposta).replace('.',','):q.tipo==='mc'?String(q.opcoes.findIndex(o=>o[1])):q.certo?'V':'F')""",bank)
    for k,v in enumerate(qs):
     field=box.locator(".ap-q").nth(k)
     if field.locator('input[type=radio]').count():
      field.locator('input[value="'+v+'"]').check()
     else:field.locator("input").fill("-999999999" if k<bad else v)
    box.locator(".ap-corrigir").click()
    return box.locator(".ap-nota").inner_text()
   assert "9 de 12" in answer(first,"final:"+first.get_attribute("data-mod"),3)
   first.locator(".ap-nova").click()
   assert "Prova final" in first.locator(".ap-box h3").inner_text()
   p.reload()
   assert "1 de 14" in p.locator(".pf-resumo").inner_text()
   p.locator("#jornada a.jump").click()
   assert "5 de 6" in answer(p.locator("#pg"),"guiado",1)
   assert p.evaluate("JSON.parse(localStorage['obramatch.estudo.urbano.v1']).attempts.at(-1).grade")==8.3
   p.locator("#next").click()
   assert p.locator("#choose").input_value()=="1"
   p.locator("#choose").select_option("5")
   p.locator('[data-aba=progresso]').click()
   p.locator("#jornada a.jump").click()
   assert p.locator("#choose").input_value()=="1"
  assert not errors,errors
  print("OK",w)
  p.close()
