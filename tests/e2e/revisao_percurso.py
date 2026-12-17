"""Servidor sintético em 8765. Conferência urbana e percurso da Academia."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get("CHROMIUM"),args=["--no-sandbox"])
    for w in [320,360,390,430,768,1366]:
        p=b.new_page(viewport={"width":w,"height":880})
        p.set_default_timeout(7000)
        errors=[]
        p.on("pageerror", lambda err:errors.append(str(err)))
        p.goto("http://127.0.0.1:8765/coleta/teste1/resultado")
        p.wait_for_function("window.IE && IE.P && IE.P.amostras.length")
        p.evaluate("""() => {
          IE.P.variaveis.forEach(v=>v.papel= v.campo==='valor_unitario'?'dependente':v.campo==='area_privativa'?'independente':'ignorar');
          IE.P.avaliando.area_privativa=75; IE.salvar(true); IE.ir('modelo');
        }""")
        p.click("#moGo")
        p.select_option("#modoValor","central")
        p.select_option("#intervalar","ic")
        assert "Intervalo admissível" in p.inner_text("#faixa"),p.inner_text("#central")
        p.fill("#pubInf","1")
        assert "Superior" in p.inner_text("#checkPub")
        p.fill("#pubInf","")
        p.select_option("#intervalar","ip")
        p.select_option("#modoValor","arbitrio")
        p.fill("#adotado","9999999")
        assert "Fora do campo" in p.inner_text("#retornoValor")
        p.fill("#evid","Evidência sintética")
        p.click("#record")
        assert p.evaluate("IE.P.revisoesUrbanas.at(-1).decision.issues.length")>=1
        with p.expect_download() as d:
            p.get_by_text("Baixar conferência atual",exact=True).click()
        assert "Evidência sintética" in d.value.path().read_text()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"),w
        p.evaluate("IE.ir('academia')")
        p.get_by_role("button",name="Professor",exact=True).click()
        p.fill("[name=student]","Ensaio")
        p.fill("[name=secret]","apenas-para-teste")
        p.click(".omprof button[value=new]")
        p.locator(".plano-aluno summary").last.click()
        with p.expect_download() as report:
            p.click("[data-pilot]")
        assert "horasPlanejadas" in report.value.path().read_text()
        p.locator(".plano-aluno summary").first.click()
        p.click("[data-case]")
        p.wait_for_selector(".casos-v5[open] .dossie summary")
        assert p.locator(".casos-v5 select").first.input_value()=="8"
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert not errors,errors
        print(w,"OK",flush=True)
        p.close()
    b.close()
