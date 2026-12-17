"""Passo a passo de Excel nas aulas de estatística e no dicionário (Chromium). BASE=servidor local ou produção."""
import os
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("BASE", "http://127.0.0.1:8765")
with sync_playwright() as api:
    b = api.chromium.launch(executable_path=os.getenv("CHROMIUM") or None, args=["--no-sandbox"])
    for w in [320, 390, 768, 1366]:
        p = b.new_page(viewport=dict(width=w, height=900)); erros = []
        p.on("pageerror", lambda e: erros.append(e.message))
        p.goto(BASE + "/static/estudo.html"); p.evaluate("Academia.ir('aulas')"); p.locator('[data-seg="estat"]').click()
        for i in range(10):
            p.locator("#statsLab select").select_option(str(i))
            d = p.locator("#statsLab .gl-excel-aula .gl-excel"); expect(d).to_have_count(1)
            assert d.locator("table").count() == 1 and d.locator("li").count() >= 1, i
            assert "Resultado esperado" in d.inner_text() and "Excel em inglês" in d.inner_text()
        # dicionário: cada termo tem passo a passo
        n = p.locator("#glossario details.gl-termo").count(); assert n == 15
        assert p.locator("#glossario .gl-excel").count() == 15
        assert p.locator("#glossario .gl-excel li").count() >= 30
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
        assert not erros, erros
    print("ok")
