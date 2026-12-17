"""Execute com o servidor local em 8835. Usa contexto descartável do Chromium."""
from pathlib import Path
import os
from tempfile import TemporaryDirectory
from app.xlsx_min import gerar_xlsx
from playwright.sync_api import sync_playwright
Path("evidencias/v5").mkdir(parents=True,exist_ok=True)
with TemporaryDirectory() as folder, sync_playwright() as p:
 file=Path(folder)/"ensaio.xlsx"
 file.write_bytes(gerar_xlsx([dict(nome="Serviços",cabecalho=["Descrição","Unidade","Quantidade"],linhas=[["Ensaio","m",2]])]))
 errors=[]
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 t=b.new_page()
 t.on("pageerror",lambda err:(errors.append(err),print(err)))
 t.goto('http://localhost:8835')
 t.wait_for_timeout(300)
 t.evaluate("IE.P=IE.novoProjeto('Ensaio isolado');IE.ir('orca')")
 t.wait_for_timeout(300)
 print(t.locator('body').inner_text()[:470])
 t.set_default_timeout(2500)
 for w,h in zip([320,360,375,390,393,412,430,768,1024,1366,1440,1920],[568,800,812,844,873,915,932,1024,768,768,900,1080]):
  t.set_viewport_size(dict(width=w,height=h))
  for m in ['diagnostico','academia','referencias','orca']:
   t.evaluate("m=>IE.ir(m)",m)
   t.wait_for_function("m=>IE.atual===m",arg=m)
   delta=t.evaluate("Math.max(document.body.scrollWidth-innerWidth,document.querySelector('.oficina').scrollWidth-document.querySelector('.oficina').clientWidth)")
   assert delta<=1,(m,w,delta)
   if w in [390,1366] :t.screenshot(path=f'evidencias/v5/{m}-{w}.png')
 for k,x in dict(uf='PE',month='2026-01',regime='simulado',url='https://www.caixa.gov.br/',items='Descrição;Unidade;Quantidade\nEnsaio;m;2',refs='Código;Descrição;Unidade;Preço\nTESTE;Ensaio;m;10').items():
  t.fill('[name='+k+']',x)
 t.set_input_files("[data-for=items]",str(file))
 t.wait_for_function("document.querySelector(\"[name=items]\").value.includes(String.fromCharCode(9))")
 t.click('.oficina form button')
 t.click('[data-j="0"]')
 print(t.locator('.oficina aside').inner_text())
 t.wait_for_timeout(350)
 with t.expect_download() as event:
  t.click("#excel")
 from zipfile import ZipFile
 with ZipFile(event.value.path()) as z:
  assert b"D2*G2" in z.read("xl/worksheets/sheet1.xml")
 t.reload()
 t.wait_for_timeout(400)
 print(t.locator('body').inner_text()[:310])
 assert "20,00" in t.locator(".oficina aside").inner_text()
 t.fill('[name=area]','2')
 t.fill('[name=scope]','ensaio')
 t.click("#transfer button")
 t.wait_for_function("IE.atual==='custos'")
 assert t.evaluate("IE.P.custos.ref.at(-1).valor") == 10
 t.evaluate("IE.ir('academia')")
 t.get_by_role("button",name="Prática PRESS",exact=True).click()
 t.fill('[name=answer]','16')
 t.select_option('[name=essential]','Sim')
 t.click('.oficina form button')
 assert '7/10' in t.locator('.practice p[role=status]').inner_text()
 t.select_option('[name=essential]','Não')
 t.click('.oficina form button')
 assert '10/10' in t.locator('.practice p[role=status]').inner_text()
 t.get_by_role("button",name="Professor",exact=True).click()
 t.fill("[name=student]","Teste isolado")
 t.fill("[name=secret]","Frase temporária de teste")
 t.click(".omprof [value=new]")
 t.locator(".study-tools").evaluate("el=>el.open=true")
 t.wait_for_selector(".omprof .switch")
 for lesson in ["m06","m10","m14"]:
  t.select_option(".omprof .switch",lesson)
  t.wait_for_function("id=>document.querySelector('.omprof .switch')?.value===id",arg=lesson)
  t.wait_for_timeout(180)
  assert t.locator(".omprof article").inner_text()
 t.click(".omprof [data-action=close]")
 t.get_by_role("button",name="Escritório virtual",exact=True).click()
 assert t.locator(".casos-v5").evaluate("el=>el.open")
 t.click(".study-help summary")
 assert t.locator(".casos-v5 select").first.locator("option").count()==10
 t.select_option(".office-mode select","Aprendiz")
 assert t.locator(".mode-guide").is_visible()
 t.evaluate("IE.ir('referencias')")
 t.click("#boletins summary")
 t.wait_for_selector("#boletins article")
 assert t.input_value(".office-mode select")=="Aprendiz"
 t.select_option(".office-mode select","Profissional")
 t.evaluate("IE.ir('diagnostico')")
 t.fill("[name=date]","2026-01-01")
 for k in ["where","sign","proof","cause","prognosis","specialist","test","next"]:
  t.fill("[name="+k+"]","Ensaio "+k)
 t.set_input_files(".oficina [type=file]","evidencias/v5/diagnostico-390.png")
 t.click(".oficina form button")
 t.wait_for_selector(".oficina figure img")
 assert t.evaluate("IE.P.oficina.reports[0].sha.length") == 64
 t.click(".oficina [data-index]")
 t.wait_for_selector("#unlink")
 assert t.locator("#transfer").count()==0
 assert not errors,errors
 print("PASS")
