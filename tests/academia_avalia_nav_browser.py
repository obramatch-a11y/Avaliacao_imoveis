"""Academia dentro do Avalia (/base#academia): atalhos para as áreas da Academia, sem estouro de largura. BASE=servidor."""
import os
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("BASE", "http://127.0.0.1:8765")
with sync_playwright() as api:
    b = api.chromium.launch(executable_path=os.getenv("CHROMIUM") or None, args=["--no-sandbox"])
    for w in [320, 390, 768, 1366]:
        p = b.new_page(viewport=dict(width=w, height=860)); erros = []
        p.on("pageerror", lambda e: erros.append(e.message))
        p.goto(BASE + "/base#academia")
        nav = p.locator(".academia-atalhos"); expect(nav).to_be_visible(timeout=15000)
        assert nav.locator("a").count() == 6
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
        assert "Fazer login" in p.locator(".omprof [data-login-dica]").inner_text() or "não está disponível" in p.locator(".omprof").inner_text()
        if w == 390:
            nav.get_by_role("link", name="Laboratório").click(); p.wait_for_url("**/estudo.html#labLivre")
            expect(p.locator("#labLivre")).to_be_visible(timeout=10000)
            p.goto(BASE + "/base#academia"); p.locator(".academia-atalhos").get_by_role("link", name="Casos").click()
            expect(p.locator("#casosIntegrais")).to_be_visible(timeout=10000)
        assert not erros, (w, erros)
    print("ok")
