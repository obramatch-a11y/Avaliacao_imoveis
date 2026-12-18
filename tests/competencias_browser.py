"""Fluxos de competência, sem conta real nem nota oficial."""
import os
from shutil import which
from playwright.sync_api import sync_playwright
base=os.getenv("BASE","http://127.0.0.1:8765")
with sync_playwright() as api:
    b=api.chromium.launch(executable_path=which("chromium"),args=["--no-sandbox"])
    p=b.new_page(viewport={"width":320,"height":850})
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto(base+"/static/professor.html?aula=m01")
    p.get_by_role("link",name="Prática de competências · 144 atividades").click()
    p.wait_for_selector("#atividade h2")
    assert p.locator("#tema option").count()==12
    assert p.locator("#mapa button").count()==12
    # Resposta errada, dica e nova tentativa; registre sem domínio automático.
    p.locator("#mapa button").nth(2).click()
    p.locator("#atividade input").fill("4.500")
    p.get_by_text("Verificar resposta",exact=True).click()
    assert "Revise" in p.locator(".feedback").inner_text()
    p.get_by_text("Pedir dica",exact=True).click()
    p.locator("#atividade input").fill("5.000,00")
    p.get_by_text("Verificar resposta",exact=True).click()
    assert "com ajuda" in p.inner_text("#resumo")
    p.get_by_text("Próxima atividade",exact=True).click()
    assert "4 de 12" in p.inner_text("#posicao")
    p.reload()
    assert "4 de 12" in p.inner_text("#posicao")
    # A dica não pode ser esquecida pelo recarregamento.
    p.locator("#mapa button").nth(3).click()
    p.get_by_text("Pedir dica",exact=True).click()
    p.reload()
    p.locator("#atividade input").fill("1")
    p.get_by_text("Verificar resposta",exact=True).click()
    assert p.evaluate("JSON.parse(localStorage.getItem('obramatch.academia.competencias.v1')).records['amostra:3'].status")== "assistida"
    # Discursiva: comparar, autoavaliar e impedir duplicação.
    p.locator("#mapa button").nth(10).click()
    p.locator("#atividade textarea").fill("Confiro endereço e ficha, separo padrão e documento a amostra.")
    p.get_by_text("Comparar com o professor",exact=True).click()
    assert p.locator("#atividade input[type=checkbox]").count()==3
    p.locator("#atividade input[type=checkbox]").first.check()
    p.get_by_text("Registrar minha autoavaliação",exact=True).click()
    assert p.get_by_text("Registrar minha autoavaliação",exact=True).is_disabled()
    assert "1 autoavaliações" in p.inner_text("#resumo")
    # Percorrer cada enunciado e confirmar estrutura e navegação.
    for topic in p.locator("#tema option").evaluate_all("(a)=>a.map(x=>x.value)"):
        p.select_option("#tema",topic)
        for i in range(12):
            p.locator("#mapa button").nth(i).click()
            assert p.locator("#atividade h2").inner_text()
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),(topic,i)
    for w in [320,360,390,412,768,1024,1366,1920]:
        p.set_viewport_size({"width":w,"height":850})
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth+1"),w
    p.select_option("#tema","regressao")
    p.wait_for_selector("#video-opcional summary")
    assert p.locator("#video-opcional iframe").count()==0
    assert not errors,errors
    b.close()
    print("144 atividades, registro, revisão, rubrica e 8 larguras OK")
