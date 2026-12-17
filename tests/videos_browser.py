"""Local UI test. Never contacts YouTube or an actual account."""
import os,json
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright
from urllib.parse import urlsplit
catalog=json.loads(Path('static/videoaulas.json').read_text())
with sync_playwright() as api:
 b=api.chromium.launch(executable_path=os.environ.get("CHROMIUM",which("chromium")),args=["--no-sandbox"])
 for width in (320,360,390,412,768,1366,1920):
  page=b.new_page(viewport=dict(width=width,height=820))
  page.set_default_timeout(3500)
  errors=[]; external=[]
  page.on("pageerror",lambda e: errors.append(e.stack))
  def serve(route):
   u=urlsplit(route.request.url)
   if u.hostname!="localhost":
    external.append(u.hostname)
    return route.abort()
   path=Path(u.path.lstrip("/"))
   if path.is_file() and path.resolve().is_relative_to(Path("static").resolve()):return route.fulfill(path=path)
   route.fulfill(status=503,body="{}")
  page.route("**/*",serve)
  def fit():
   assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),(width,page.evaluate('Array.from(document.querySelectorAll("*")).filter(e=>e.getBoundingClientRect().right>innerWidth+1).map(e=>e.id||e.className).slice(0,10)'))
  page.goto("http://localhost/static/estudo.html#videos")
  panel=page.locator("#videos")
  panel.locator(".omv-card").wait_for()
  assert not external
  pick=panel.locator("select").nth(3)
  for i in range(len(catalog)):
   pick.select_option(index=i)
   fit()
  def click(t):panel.get_by_role("button",name=t).first.click()
  if width==390:
   page.evaluate("""window.YT={Player:class{constructor(f,opt){this.getCurrentTime=()=>65;opt.events.onError({data:101})}}}""")
  click("Assistir trecho")
  if width==390:
   panel.locator('p:has-text("código 101")').wait_for()
   click("Usar tempo atual")
   assert panel.locator("input").first.input_value()=="1:05"
  assert "autoplay=0" in panel.locator("iframe").get_attribute("src")
  fit()
  click("Fechar player")
  click("Salvar para depois")
  click("Já assisti")
  assert page.locator('#progress').evaluate("e=>e.value")==0
  panel.locator('textarea').first.fill('Nota de teste')
  click("Vincular anotação")
  assert panel.locator('a[href*="&t="]').count()==1
  page.reload()
  panel.locator('select').nth(2).select_option(index=1)
  panel.locator('a[href*="&t="]').wait_for()
  assert 'Nota de teste' in panel.inner_text()
  panel.locator('.omv-numeric').fill('0')
  click("Corrigir exercício")
  assert 'Revise o cálculo' in panel.inner_text()
  if width==390:
   page.goto('http://localhost/static/estudo.html?oficina=4#norma')
   assert page.input_value('#lab6')=='4'
   page.click('#task6 .omv summary')
   page.wait_for_selector('#task6 .omv-card')
   page.fill('#task6 .omv-numeric','546')
   page.locator('#task6 .omv button',has_text='Corrigir exercício').click()
   assert 'Cálculo correto' in page.inner_text('#task6 .omv')
   page.click('#task6 .omv details:has-text("Tentar outro caso") summary')
   page.fill('#task6 .omv details input','532')
   page.click('#task6 .omv button:has-text("Conferir novo caso")')
   assert "Acertou" in page.inner_text('#task6 .omv')
   page.route('**/videoaulas.json',lambda r:r.fulfill(status=503))
   page.reload()
   page.click('#task6 .omv summary')
   page.wait_for_selector('#task6 .omv-body:has-text("indisponível")')
   page.fill('#num6','561')
   page.click('#check6')
   assert '10/10' in page.inner_text('#feedback6')
   page.unroute('**/videoaulas.json')
  page.goto("http://localhost/static/curadoria.html")
  page.wait_for_selector('#metrics:has-text("13 vídeos")')
  fit()
  if width==390:
   page.check('#v-f0')
   page.click('[data-status=trecho]')
   assert 'bloqueada' in page.inner_text('#notice')
   page.click('[data-status=rejeitado]')
   page.reload()
   page.wait_for_selector('#metrics:has-text("12 vídeos")')
   with page.expect_download() as dl:page.click('#export')
   assert len(json.loads(dl.value.path().read_text())['published'])==12
  assert not errors,errors
  page.close()
  print(width,'ok',flush=True)
 b.close()
