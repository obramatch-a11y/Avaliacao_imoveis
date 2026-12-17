"""Avaliação prática das 10 aulas do caso guiado em Chromium. BASE=servidor local ou produção."""
import os
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("BASE", "http://127.0.0.1:8765")
KEY = "obramatch.estudo.urbano.v1"
RESP = """(()=>{const st=JSON.parse(localStorage.getItem('%s'));const i=st.i,s=st.pratica[i].seed;
 return AvaliacaoPratica.prova(i,s,'guiado').map(q=>q.tipo==='calc'?q.resposta.toFixed(4).replace('.',','):q.tipo==='mc'?q.opcoes.findIndex(o=>o[1]):(q.certo?'V':'F'))})()""" % KEY


def responder(box, r, errar=False):
    for k, v in enumerate(r):
        f = box.locator("fieldset").nth(k)
        if isinstance(v, int): f.locator("input[type=radio]").nth((v + 1) % 4 if errar else v).check()
        elif v in ("V", "F"): f.locator(f'input[value="{("F" if v == "V" else "V") if errar else v}"]').check()
        else: f.locator("input[inputmode=decimal]").fill("1" if errar else v)


with sync_playwright() as api:
    b = api.chromium.launch(executable_path=os.getenv("CHROMIUM") or None, args=["--no-sandbox"])
    for w in [320, 390, 768, 1366]:
        p = b.new_page(viewport=dict(width=w, height=860)); erros = []
        p.on("pageerror", lambda e: erros.append(e.message))
        p.goto(BASE + "/static/estudo.html")
        box = p.locator("#lesson .ap-box"); expect(box).to_be_visible()
        assert box.locator("fieldset").count() == 6
        assert p.locator("#lesson .answers").count() == 0, "pergunta antiga não deve aparecer"
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
        if w != 390: continue
        nxt = p.locator("#next"); assert nxt.is_disabled()
        box.get_by_role("button", name="Corrigir e ver minha nota").click(); expect(box.locator(".ap-nota")).to_contain_text("Responda a questão 1")
        responder(box, p.evaluate(RESP), errar=True)
        box.get_by_role("button", name="Corrigir e ver minha nota").click()
        expect(box.locator(".ap-nota")).to_contain_text("0 de 6"); expect(box.locator(".ap-fb.erro").first).to_contain_text("Como resolver")
        assert nxt.is_disabled()
        antes = box.locator("fieldset").first.inner_text()
        box.get_by_role("button", name="Refazer com outros números").click()
        box = p.locator("#lesson .ap-box"); assert box.locator("fieldset").first.inner_text() != antes
        responder(box, p.evaluate(RESP))
        box.get_by_role("button", name="Corrigir e ver minha nota").click()
        expect(box.locator(".ap-nota")).to_contain_text("Aprovado"); assert nxt.is_enabled()
        expect(p.locator("#count")).to_have_text("1 de 10")
        # compatível com currículo e jornada
        st = p.evaluate("JSON.parse(localStorage.getItem('%s'))" % KEY)
        assert st["answers"]["0"] == p.evaluate("aulas[0].certa")
        assert p.evaluate("Curriculo.progresso({guiado:JSON.parse(localStorage.getItem('%s'))},aulas.map(a=>a.certa))" % KEY) is not None
        p.reload(); expect(p.locator("#lesson .ap-nota")).to_contain_text("Aprovado")
        nxt.click(); expect(p.locator("#lesson .ap-box")).to_be_visible()
        # percorre as 10 aulas
        for i in range(1, 10):
            if i > 1: p.locator("#next").click()
            assert p.evaluate("JSON.parse(localStorage.getItem('%s')).i" % KEY) == i
            box = p.locator("#lesson .ap-box"); box.get_by_role("button", name="Corrigir e ver minha nota").click()
            responder(box, p.evaluate(RESP)); box.get_by_role("button", name="Corrigir e ver minha nota").click()
            expect(box.locator(".ap-nota")).to_contain_text("Aprovado")
        expect(p.locator("#count")).to_have_text("10 de 10")
        assert not erros, erros
    print("ok")
