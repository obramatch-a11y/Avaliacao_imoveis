"""Caso integral -> projeto novo e fictício no Avalia (Chromium + servidor local). Rodar na raiz, servidor em :8765."""
import os
from playwright.sync_api import sync_playwright

BASE = os.getenv("BASE", "http://127.0.0.1:8765")
with sync_playwright() as api:
    b = api.chromium.launch(executable_path=os.getenv("CHROMIUM") or None, args=["--no-sandbox"])
    p = b.new_page(viewport=dict(width=390, height=860)); erros = []
    p.on("pageerror", lambda e: erros.append(e.message))
    p.goto(BASE + "/base"); p.wait_for_function("window.IE && IE.novoProjeto && IE.indice && window.IEDB && document.querySelector('#projNome')")
    p.wait_for_timeout(1500)  # deixa o Avalia terminar de iniciar
    pid = p.evaluate("""(()=>{const q=IE.novoProjeto('Meu projeto real');q.observacoes='nao mexer';
      const i=IE.indice();i.unshift({id:q.id,nome:q.nome,atualizado:q.atualizado,n:0});
      return Promise.all([IEDB.setIdx(i),IEDB.setProj(q.id,JSON.stringify(q))]).then(()=>q.id)})()""")
    p.wait_for_timeout(500)
    essencial = "(id)=>{const q=JSON.parse(IEDB.proj(id));return JSON.stringify([q.nome,q.observacoes,q.amostras.length,q.arquivado])}"
    antes = p.evaluate(essencial, pid)
    p.goto(BASE + "/static/estudo.html"); p.evaluate("Academia.ir('casos')")
    root = p.locator("#casosIntegrais")
    p.select_option("#casoIntegral", "4"); assert root.get_by_text("Abrir esta base no Avalia").count() == 0  # caso sem preço/área
    p.select_option("#casoIntegral", "0")
    root.get_by_text("Abrir esta base no Avalia").click()
    p.wait_for_url("**/base#base"); p.wait_for_selector("#projNome", state="attached")
    p.wait_for_function("document.querySelector('#projNome').value.includes('fictício')")
    nome = p.input_value("#projNome"); assert nome.startswith("Caso 1"), nome
    n = p.evaluate("IE.P.amostras.length"); assert n == 6, n
    assert p.evaluate("IE.P.amostras.every(a=>a.valor_total>0&&a.area_privativa>0)")
    assert "FICTÍCIOS" in p.evaluate("IE.P.observacoes")
    assert p.evaluate("localStorage.getItem('obramatch.avalia.handoff.v1')") is None  # consumido uma vez
    assert p.evaluate(essencial, pid) == antes, "projeto existente mudou"
    assert p.evaluate("IE.indice().length") == 2, p.evaluate("IE.indice().map(x=>x.nome)")
    p.wait_for_timeout(1500)  # grava no IndexedDB antes de recarregar
    p.reload(); p.wait_for_function("window.IE && IE.P")
    assert p.evaluate("IE.P.amostras.length") == 6  # não importa de novo
    assert not erros, erros
    print("ok")
