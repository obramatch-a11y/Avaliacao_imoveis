"""Avaliação prática das aulas de estatística em Chromium. BASE=servidor local ou produção."""
import os
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("BASE", "http://127.0.0.1:8765")
RESP = """(()=>{const st=JSON.parse(localStorage.getItem('obramatch.academia.estatistica.v1'));const i=st.i,s=st.pratica[i].seed;
 return AvaliacaoPratica.prova(i,s).map(q=>q.tipo==='calc'?q.resposta.toFixed(4).replace('.',','):q.tipo==='mc'?q.opcoes.findIndex(o=>o[1]):(q.certo?'V':'F'))})()"""


def responder(box, r, errar=False):
    for k, v in enumerate(r):
        f = box.locator("fieldset").nth(k)
        if isinstance(v, int): f.locator("input[type=radio]").nth((v + 1) % 4 if errar else v).check()
        elif v in ("V", "F"): f.locator(f'input[value="{("F" if v == "V" else "V") if errar else v}"]').check()
        else: f.locator("input[inputmode=decimal]").fill("1" if errar else v)


with sync_playwright() as api:
    b = api.chromium.launch(executable_path=os.getenv("CHROMIUM") or None, args=["--no-sandbox"])
    for w in [320, 390, 1366]:
        p = b.new_page(viewport=dict(width=w, height=860)); erros = []
        p.on("pageerror", lambda e: erros.append(e.message))
        p.goto(BASE + "/static/estudo.html"); p.evaluate("Academia.ir('aulas')"); p.locator('[data-seg="estat"]').click()
        box = p.locator("#statsLab .ap-box"); expect(box).to_be_visible()
        assert box.locator("fieldset").count() == 6
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
        if w != 390: continue
        nxt = p.get_by_role("button", name="Continuar para a próxima aula"); assert nxt.is_disabled()
        box.get_by_role("button", name="Corrigir e ver minha nota").click(); expect(box.locator(".ap-nota")).to_contain_text("Responda a questão 1")
        r = p.evaluate(RESP); responder(box, r, errar=True)
        box.get_by_role("button", name="Corrigir e ver minha nota").click()
        expect(box.locator(".ap-nota")).to_contain_text("0 de 6"); expect(box.locator(".ap-fb.erro").first).to_contain_text("Como resolver")
        assert box.locator(".ap-exp").count() == 8 and box.locator(".ap-termo").count() >= 1
        box.locator(".ap-termo").first.click(); expect(box.locator(".gl-termo[open]").first).to_contain_text("Exemplo resolvido")
        antes = box.locator("fieldset").first.inner_text()
        box.get_by_role("button", name="Refazer com outros números").click()
        box = p.locator("#statsLab .ap-box"); assert box.locator("fieldset").first.inner_text() != antes
        r = p.evaluate(RESP); responder(box, r)
        box.get_by_role("button", name="Corrigir e ver minha nota").click()
        expect(box.locator(".ap-nota")).to_contain_text("Aprovado"); assert nxt.is_enabled()
        expect(p.locator("#statsCount")).to_have_text("1 de 10")
        assert p.evaluate("Curriculo.progresso({estatistica:JSON.parse(localStorage.getItem('obramatch.academia.estatistica.v1'))})") is not None
        p.reload(); p.evaluate("Academia.ir('aulas')"); p.locator('[data-seg="estat"]').click()
        expect(p.locator("#statsLab .ap-nota")).to_contain_text("Aprovado")
        assert not erros, erros
    print("ok")
