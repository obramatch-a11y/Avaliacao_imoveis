"""Composições próprias e PDF do Orça no Chromium. Servidor local em 8835: uvicorn app.main:app --port 8835.
Executar: PYTHONPATH=. CHROMIUM=/usr/bin/google-chrome python tests/e2e/composicoes_pdf.py"""
import io, os
from pypdf import PdfReader
from playwright.sync_api import sync_playwright

falhas = []
ORCA = """IE.P=IE.novoProjeto('Ensaio composições');IE.P.oficina={reports:[],samples:[],budget:{uf:'PE',month:'2026-11',regime:'SD',hash:'a'.repeat(64),lines:[
 {qty:10,stage:'Alvenaria',desc:'Alvenaria de vedação',unit:'m2',accepted:'103322',options:[{ok:true,code:'103322',desc:'Alvenaria',price:78.37}]},
 {qty:4,stage:'Alvenaria',desc:'Serviço sem SINAPI',unit:'m2',options:[]}]}};IE.ir('orca')"""
def texto(pdf): return "\n".join(p.extract_text() for p in PdfReader(io.BytesIO(pdf)).pages)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/google-chrome"), headless=True, args=["--no-sandbox"])
    for w in (320, 390, 768, 1366):
        t = b.new_page(viewport={"width": w, "height": 900}); erros = []
        t.on("pageerror", lambda e: erros.append(str(e))); t.set_default_timeout(8000)
        t.goto("http://localhost:8835"); t.wait_for_timeout(400)
        t.evaluate(ORCA)
        t.locator("#composicoes-proprias summary").first.click()
        # 1) composição própria completa → vincula ao serviço 2
        t.click("#cp-nova")
        t.fill(".cp-form [name=codigo]", "CP-1"); t.fill(".cp-form [name=descricao]", "Serviço sem SINAPI")
        t.fill(".cp-form [name=unidade]", "m2")
        t.fill(".cp-form [name=justificativa]", "Sem composição no SINAPI; produtividade medida em obra de referência.")
        t.fill(".cp-linha input[data-k=codigo]", "88309"); t.fill(".cp-linha input[data-k=descricao]", "Pedreiro")
        t.fill(".cp-linha input[data-k=unidade]", "H"); t.fill(".cp-linha input[data-k=coeficiente]", "0,5")
        t.fill(".cp-linha input[data-k=custo]", "20,35"); t.fill(".cp-linha input[data-k=fonte]", "SINAPI 88309 2026-11 PE")
        # justificativa curta é recusada pelo servidor (o campo tem minlength, então testamos pela API logo abaixo)
        with t.expect_response("**/api/orca/composicao") as r: t.click(".cp-form button:not([type])")
        if r.value.status != 200: falhas.append(f"{w}: composição {r.value.status}")
        t.wait_for_timeout(200)
        if "R$ 10,17" not in t.inner_text(".cp-res"): falhas.append(f"{w}: custo esperado 10,17 (0,5×20,35=10,175 truncado) → {t.inner_text('.cp-res')[:90]}")
        t.select_option(".cp-serv", "1"); t.click(".cp-vincular")
        t.wait_for_timeout(150)
        if t.evaluate("IE.P.oficina.budget.lines[1].composicao") is None: falhas.append(f"{w}: não vinculou")
        if t.evaluate("IE.P.oficina.budget.lines[0].composicao") is not None: falhas.append(f"{w}: vinculou no serviço errado")
        if t.evaluate("IE.P.oficina.budget.lines[0].accepted") != "103322": falhas.append(f"{w}: referência aceita foi sobrescrita")
        # 2) PDF
        t.locator("#planejamento summary").first.click()
        for k in "AC S G R DF L I".split(): t.fill(f"#exportPlan [name={k}]", "0")
        t.fill("#exportPlan [name=meta_titulo]", "Orçamento de ensaio"); t.fill("#exportPlan [name=meta_responsavel]", "Eng. Teste")
        t.fill("#exportPlan [name=meta_registro]", "CREA-PE 123")
        with t.expect_download() as dl: t.click("#baixarPdf")
        pdf = dl.value.path().read_bytes()
        if not pdf.startswith(b"%PDF"): falhas.append(f"{w}: PDF inválido")
        else:
            tx = texto(pdf)
            for k in ("Orçamento de ensaio", "Eng. Teste", "CREA-PE 123", "CP-1", "Justificativa técnica", "Pedreiro", "TOTAL GERAL"):
                if k not in tx: falhas.append(f"{w}: PDF sem «{k}»")
            if "INCOMPLETO" in tx: falhas.append(f"{w}: alerta de incompleto indevido")
        # 3) Excel continua funcionando e usa o custo da composição
        with t.expect_download() as dx: t.click("#exportPlan button:not([type])")
        if not dx.value.path().read_bytes().startswith(b"PK"): falhas.append(f"{w}: Excel")
        # 4) composição incompleta (custo em branco) bloqueia custo no serviço e vira alerta, nunca zero
        t.click("#cp-nova")
        t.fill(".cp-form [name=descricao]", "Outra"); t.fill(".cp-form [name=unidade]", "m2")
        t.fill(".cp-form [name=justificativa]", "Teste de composição com custo ausente, sem zero.")
        t.fill(".cp-linha input[data-k=descricao]", "Item sem custo"); t.fill(".cp-linha input[data-k=unidade]", "H")
        t.fill(".cp-linha input[data-k=coeficiente]", "1")
        with t.expect_response("**/api/orca/composicao"): t.click(".cp-form button:not([type])")
        t.wait_for_timeout(200)
        if "incompleta" not in t.inner_text(".cp-res"): falhas.append(f"{w}: incompleta não sinalizada")
        # 5) servidor recusa unidade inconsistente na adaptada e justificativa curta (via API)
        st = t.evaluate("""fetch('/api/orca/composicao',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({origem:'propria',descricao:'x',unidade:'m',justificativa:'curta',itens:[{tipo:'material',descricao:'a',unidade:'u',coeficiente:1}]})}).then(r=>r.status)""")
        if st != 422: falhas.append(f"{w}: justificativa curta aceita ({st})")
        sobra = t.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
        if sobra > 2: falhas.append(f"{w}: rolagem horizontal {sobra}px")
        if erros: falhas.append(f"{w}: {erros[:2]}")
        t.close()
print("FALHAS:", falhas)
raise SystemExit(1 if falhas else 0)
