"""Uso local com arquivo de 11/2026 conferido. Não altera o servidor publicado."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import hashlib, sys, os, threading, time
import uvicorn
from app import sinapi_caixa as ca
from app.main import app
import json
from datetime import datetime,timezone

raw=Path(sys.argv[1]).read_bytes()
reference=json.loads(Path('evidencias/sinapi-2026-11.json').read_text())
assert hashlib.sha256(raw).hexdigest()==reference["sha256"]
ca._cache["2026-11"]=(time.monotonic(),raw,datetime.fromtimestamp(Path(sys.argv[1]).stat().st_mtime,tz=timezone.utc).isoformat())
server=uvicorn.Server(uvicorn.Config(app,port=8842,log_level='warning'))
threading.Thread(target=server.run,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 t=b.new_page(viewport={"width":1366,"height":768})
 t.set_default_timeout(20000)
 t.on('pageerror',lambda e:print(e))
 t.goto('http://localhost:8842')
 t.wait_for_timeout(350)
 t.evaluate("IE.P=IE.novoProjeto('Conferência local · novembro/2026');IE.ir('orca')")
 t.fill('[name=items]','Código;Descrição;Unidade;Quantidade\n104658;PISO PODOTÁTIL DE ALERTA OU DIRECIONAL, DE CONCRETO, ASSENTADO SOBRE ARGAMASSA. AF_03/2024;M2;2')
 t.click('#caixa-v5 summary')
 t.fill('#caixa-mes','2026-11')
 t.click('#caixa-buscar')
 t.wait_for_selector('#caixa-out input')
 print(t.inner_text('#caixa-msg'))
 t.fill('#caixa-out input','104658')
 t.locator("#caixa-msg").scroll_into_view_if_needed()
 t.screenshot(path='evidencias/v5/sinapi-1366.png')
 t.set_viewport_size(dict(width=390,height=844))
 t.wait_for_timeout(200)
 t.locator("#caixa-msg").evaluate("el=>el.scrollIntoView({block: \"center\"})")
 t.screenshot(path='evidencias/v5/sinapi-390.png')
 assert t.evaluate('document.body.scrollWidth<=innerWidth')
 t.click('#caixa-local')
 t.wait_for_selector('#caixa-preencher')
 assert 'Cópia local' in t.inner_text('#caixa-msg')
 t.click('#caixa-preencher')
 t.click('[data-j="0"]')
 assert t.evaluate('IE.P.oficina.budget.caixa.hash')==reference['sha256']
 assert '339,06' in t.inner_text('.oficina aside')
 t.get_by_text('Composições e insumos',exact=True).click()
 t.get_by_text('Trazer coeficientes e insumos da CAIXA').click()
 t.wait_for_function("document.querySelector('#cost-graph textarea').value.includes('88316')")
 t.click('#cost-graph button')
 print(t.locator('#recipe-report').inner_text()[:320])
 assert t.locator('#recipe-report').inner_text().strip()
 from zipfile import ZipFile
 with t.expect_download() as event:
  t.click("#excel")
 with ZipFile(event.value.path()) as z:
  wb=z.read('xl/workbook.xml').decode()
  for tab in ['ABC de serviços','ABC de insumos','Abertura','Conferência','Aceites']:
   assert tab in wb,wb
 assert "169,53" in t.locator("#cost-graph").locator("..").inner_text()
 print('PASS')
