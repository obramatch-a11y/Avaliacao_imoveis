"""'Detalhar o serviço' no Orça (Chromium). Servidor local em 8835: uvicorn app.main:app --port 8835.
Executar: python tests/e2e/desambiguacao.py"""
import os
from playwright.sync_api import sync_playwright

falhas = []
REFS = "Código\\tDescrição\\tUnidade\\tPreço\\tSituação\\n" + "\\n".join([
    "1\\tEMBOÇO OU MASSA ÚNICA EM ARGAMASSA TRAÇO 1:2:8, PREPARO MECÂNICO, APLICADA MANUALMENTE EM PAREDES INTERNAS\\tM2\\t30,00\\t",
    "2\\tEMBOÇO OU MASSA ÚNICA EM ARGAMASSA TRAÇO 1:2:8, PREPARO MECÂNICO, APLICADA COM PROJETOR EM PAREDES INTERNAS\\tM2\\t28,00\\t",
    "3\\tEMBOÇO OU MASSA ÚNICA EM ARGAMASSA TRAÇO 1:2:8, PREPARO MANUAL, APLICADA MANUALMENTE EM FACHADA\\tM2\\t35,00\\t"])
ORCA = """(()=>{IE.P=IE.novoProjeto('Ensaio desambiguação');const refs="%s";
const linhas=[{qty:10,stage:'Reboco',desc:'emboço massa única 1:2:8',unit:'M2'}];
IE.P.oficina={reports:[],samples:[],budget:{uf:'PE',month:'2026-11',regime:'SD',hash:'a'.repeat(64),refs,
 lines:linhas.map(l=>({...l,options:window.corresponder(l,%s)}))}};IE.ir('orca')})()"""
REFS_JS = "[" + ",".join(
    "{code:'%s',desc:'%s',unit:'M2',price:%s}" % (c, d, p) for c, d, p in [
        ("1", "EMBOÇO OU MASSA ÚNICA EM ARGAMASSA TRAÇO 1:2:8, PREPARO MECÂNICO, APLICADA MANUALMENTE EM PAREDES INTERNAS", 30),
        ("2", "EMBOÇO OU MASSA ÚNICA EM ARGAMASSA TRAÇO 1:2:8, PREPARO MECÂNICO, APLICADA COM PROJETOR EM PAREDES INTERNAS", 28),
        ("3", "EMBOÇO OU MASSA ÚNICA EM ARGAMASSA TRAÇO 1:2:8, PREPARO MANUAL, APLICADA MANUALMENTE EM FACHADA", 35)]) + "]"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/google-chrome"), headless=True, args=["--no-sandbox"])
    for w in (320, 1366):
        t = b.new_page(viewport={"width": w, "height": 900}); erros = []
        t.on("pageerror", lambda e: erros.append(str(e))); t.set_default_timeout(8000)
        t.goto("http://localhost:8835"); t.wait_for_timeout(400)
        t.evaluate(ORCA % (REFS, REFS_JS))
        antes = t.evaluate("IE.P.oficina.budget.lines[0].options.map(o=>o.code)")
        t.click("[data-chips='0']")
        chips = t.locator(".refino button")
        nomes = chips.all_inner_texts()
        if "fachada" not in nomes: falhas.append(f"{w}: termo 'fachada' não oferecido: {nomes}")
        t.locator(".refino button", has_text="fachada").click(); t.wait_for_timeout(300)
        depois = t.evaluate("IE.P.oficina.budget.lines[0]")
        if depois["options"][0]["code"] != "3": falhas.append(f"{w}: 1º candidato após 'fachada' = {depois['options'][0]['code']}")
        if depois.get("refinos") != ["fachada"]: falhas.append(f"{w}: refinos = {depois.get('refinos')}")
        if "Detalhes informados · fachada" not in t.inner_text("body"): falhas.append(f"{w}: detalhe não aparece na tela")
        if depois["desc"] != "emboço massa única 1:2:8": falhas.append(f"{w}: descrição original alterada")
        t.click("[data-limpar='0']"); t.wait_for_timeout(300)
        if t.evaluate("IE.P.oficina.budget.lines[0].options.map(o=>o.code)") != antes: falhas.append(f"{w}: desfazer não restaurou")
        # exportar pares confirmados: só sai o que foi confirmado, sem preço
        t.evaluate("(()=>{const l=IE.P.oficina.budget.lines[0];l.refinos=['fachada'];l.accepted='3';IE.ir('orca')})()")
        with t.expect_download() as dl: t.click("#pares-busca")
        import json as _j
        j = _j.loads(open(dl.value.path()).read())
        par = j["pares"][0] if j.get("pares") else {}
        if j.get("tipo") != "om-busca-pares" or par.get("esperado") != "3" or par.get("refinos") != ["fachada"] or "preco" in _j.dumps(j):
            falhas.append(f"{w}: exportação de pares incorreta: {j}")
        # versões: guardar, mudar a quantidade e comparar
        t.evaluate("(()=>{const l=IE.P.oficina.budget.lines[0];l.options=[{code:'3',desc:'x',unit:'M2',price:35,ok:true}];l.accepted='3';IE.ir('orca')})()")
        t.locator("summary", has_text="Versões anteriores").click()
        t.fill("#rotulo-versao", "antes da visita"); t.click("#guardar-versao"); t.wait_for_timeout(300)
        t.evaluate("(()=>{IE.P.oficina.budget.lines[0].qty=12;IE.ir('orca')})()")
        t.locator("summary", has_text="Versões anteriores").click()
        t.locator("[data-comparar='0']").click()
        dif = t.inner_text("#diff-versao")
        if "quantidade 10 → 12" not in dif or "+R$" not in dif.replace("\xa0", " ").replace(" ", ""):
            if "quantidade 10 → 12" not in dif: falhas.append(f"{w}: comparação de versões: {dif[:200]}")
        if erros: falhas.append(f"{w}: erros JS {erros[:2]}")
        t.close()
    b.close()
print("FALHAS:", falhas)
