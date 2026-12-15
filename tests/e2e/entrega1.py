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
 t.set_default_timeout(3500)
 t.evaluate("""IE.P=IE.novoProjeto('Ensaio isolado');IE.P.custos={evo:{terreno:{valor:100000,justificativa:'Ensaio isolado'},comercializacao:{valor:1,justificativa:'Ensaio isolado'},benfeitorias:[{descricao:'Ensaio',area:100,custo_unitario:1000,idade:10,estado:'a',vida_util:50,residual_pct:0,justificativa:'Ensaio isolado'}]},inv:{},ref:[]};IE.ir('custos')""")
 t.eval_on_selector("#bo0","el=>{for(;el;el=el.parentElement)if(el.tagName==='DETAILS')el.open=true}")
 for opt in ['', 'ja_depreciado','novo']:
  t.select_option('#bo0',opt)
  with t.expect_response('**/api/custos/evolutivo') as result:
   t.click('#eGo')
  if not opt: assert "origem do custo unitário não foi declarada" in t.inner_text("#eRes")
  print(opt,result.value.status,t.inner_text('#eRes')[:160])
  if opt=='ja_depreciado':assert 'dupla depreciação' in t.inner_text('#eRes')
  else:t.wait_for_selector('.tornado svg')
 t.locator(".tornado summary").first.click()
 assert t.locator(".tornado").first.locator("p").count()==5
 t.evaluate("""IE.P.oficina={reports:[],samples:[],budget:{lines:[{qty:2,stage:'Teste',desc:'Ensaio',unit:'m',accepted:'teste',options:[{ok:true,code:'teste',desc:'Ensaio',price:10}]}]}};IE.ir('orca')""")
 t.locator('#planejamento summary').first.click()
 for k in 'AC S G R DF L I'.split(): t.fill('#exportPlan [name='+k+']','0')
 t.fill('#etapas input','30;60')
 assert '100%' in t.inner_text('#exportPlan [role=alert]')
 t.fill('#etapas input','30;70')
 with t.expect_download() as dl:t.click('#exportPlan button:not([type])')
 assert dl.value.path().read_bytes().startswith(b'PK')
 t.locator('#planejamento summary').last.click()
 for k,v in dict(fornecedor='Teste',preco='20',data='2025-01-01',observacao='Ensaio').items():t.fill('#quote [name='+k+']',v)
 t.click('#quote button')
 assert 'Mediana R$ 20' in t.inner_text('#lista')
 for w in [320,390,768,1366]:
  t.set_viewport_size(dict(width=w,height=800))
  assert t.evaluate("document.documentElement.scrollWidth<=innerWidth"),w
 assert not errors
 print('OK')
