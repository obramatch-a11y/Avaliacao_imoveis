"""Integração com servidor local em 8835. Gabaritos do próprio app, sem alunos."""
import json
import os
import subprocess
from playwright.sync_api import sync_playwright

cases = json.loads(subprocess.check_output(["node", "-e", """
const {exercise}=require('./static/casos-v5.js');
console.log(JSON.stringify(Array.from({length:40},(_,i)=>{
  const c=exercise(1+Math.floor(i/4),i%4);
  return [c.id,c.expected.toFixed(2),c.correct];
})));
"""]))
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--no-sandbox"])
    page = browser.new_page(viewport={"width":390,"height":850})
    page.set_default_timeout(8000)
    page.goto("http://127.0.0.1:8835/")
    page.wait_for_selector("#pNovo")
    page.evaluate("IE.P=IE.novoProjeto('Teste');IE.ir('academia')")
    page.get_by_role("button", name="Escritório virtual",exact=True).click()
    panel=page.locator(".casos-v5")
    panel.evaluate("node=>node.open=true")
    for i,(case,answer,choice) in enumerate(cases):
        if i%4:
            panel.locator(".again").click()
        else:
            panel.locator("select").first.select_option(str(case))
        panel.locator("[name=answer]").fill(answer)
        panel.locator("[name=choice]").select_option(choice)
        panel.locator("[name=memo]").fill("Registro de integração sem parecer de aluno real.")
        panel.locator("form button").click()
        panel.locator(".report").wait_for(state="visible")
        assert "10/10" in panel.locator("[role=status]").inner_text(), (case,i)
    with page.expect_download() as file:
        panel.get_by_text("Baixar tentativas desta sessão").click()
    log=json.loads(file.value.path().read_text(encoding="utf-8-sig"))
    assert len(log)==len({(x["caso"],x["cenario"]) for x in log})==40
    assert all(x["notaObjetiva"]==10 and not x["aposCorrecao"] for x in log)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    browser.close()
    print("40 entregas simuladas verificadas")
