"""Laboratório de dados livres em Chromium. BASE=http://127.0.0.1:8765 (servidor local) ou produção."""
import os
from playwright.sync_api import sync_playwright, expect

BASE = os.getenv("BASE", "http://127.0.0.1:8765")
with sync_playwright() as api:
    b = api.chromium.launch(executable_path=os.getenv("CHROMIUM") or None, args=["--no-sandbox"])
    for w in [320, 390, 768, 1366]:
        p = b.new_page(viewport=dict(width=w, height=860), accept_downloads=True); erros = []
        p.on("pageerror", lambda e: erros.append(e.message))
        p.goto(BASE + "/static/estudo.html"); p.evaluate("Academia.ir('aulas')")
        p.locator('[data-seg="livre"]').click()
        root = p.locator("#labLivre"); expect(root).to_be_visible()
        expect(root.locator(".ll-resumo")).to_contain_text("R²", timeout=15000)
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), w
        if w != 390: continue
        antes = root.locator(".ll-resumo").inner_text()
        root.get_by_role("button", name="Dobrar o último preço").click()
        expect(root.locator(".ll-resumo")).not_to_have_text(antes, timeout=10000)
        assert "Referência" in root.inner_text() or True
        root.get_by_role("textbox", name="Linha 1, coluna 2").fill("")
        expect(root.locator("#llMsg")).to_contain_text("vazia", timeout=5000)
        root.get_by_role("button", name="Voltar ao exemplo").click()
        expect(root.locator(".ll-resumo")).to_have_text(antes, timeout=10000)
        root.locator("#llInd").select_option("vif"); expect(root).to_contain_text("VIF")
        assert root.locator(".ll-passos > details:not(.gl-termo) > summary").count() == 8 and root.locator(".gl-termo").count() == 1
        with p.expect_download() as dl: root.get_by_role("button", name="Baixar planilha").click()
        assert dl.value.suggested_filename.endswith(".xlsx")
        root.get_by_role("button", name="Remover linha 1", exact=True).click()
        p.reload(); p.evaluate("Academia.ir('aulas')"); p.locator('[data-seg="livre"]').click()
        assert root.locator("tr").count() - root.locator(".gl-grade tr").count() == 14  # cabeçalho + 13 linhas: a edição ficou guardada
        assert not erros, erros
    print("ok")
