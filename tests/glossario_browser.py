"""Dicionário de estatística em Chromium. BASE=servidor local ou produção."""
import os
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("BASE", "http://127.0.0.1:8765")
with sync_playwright() as api:
    b = api.chromium.launch(executable_path=os.getenv("CHROMIUM") or None, args=["--no-sandbox"])
    for w in [320, 390, 768, 1366]:
        p = b.new_page(viewport=dict(width=w, height=860)); erros = []
        p.on("pageerror", lambda e: erros.append(e.message))
        p.goto(BASE + "/static/estudo.html"); p.evaluate("Academia.ir('aulas')"); p.locator('[data-seg="estat"]').click()
        box = p.locator("#glossario"); expect(box).to_be_visible()
        assert box.locator(".gl-termo").count() == 15 and p.locator("#gl-media").count() == 1
        aula = p.locator("#statsLab .gl-aula"); expect(aula).to_have_count(1)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
        if w == 390:
            box.get_by_role("searchbox").fill("bicaudal")
            vis = box.locator(".gl-termo:visible"); assert vis.count() >= 1
            t = box.locator("#gl-bicaudal"); t.locator("summary").click()
            expect(t).to_contain_text("0,110"); expect(t.locator("svg")).to_be_visible()
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            p.select_option("#statsLab select", "5")  # Testes t e F
            expect(p.locator("#statsLab .gl-aula > summary")).to_contain_text("(8)")
            p.locator('[data-seg="livre"]').click()
            expect(p.locator("#labLivre")).to_contain_text("Entenda do zero", timeout=10000)
        assert not erros, (w, erros)
    print("ok")
