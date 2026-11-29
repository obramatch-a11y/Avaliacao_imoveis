"""Smoke visual da estação. Dados sintéticos; não valida fontes reais nem produção."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = "http://127.0.0.1:8765"
OUT = Path(os.environ.get("IE_CAPTURAS", "capturas-estacao"))
OUT.mkdir(parents=True, exist_ok=True)
BEFORE = os.environ.get("IE_ANTES") == "1"

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", args=["--no-sandbox"])
    for w, h in [(1920, 1080), (1440, 900), (1366, 768), (390, 844)]:
        ctx = b.new_context(viewport={"width": w, "height": h})
        # Capturas reproduzíveis; não contactar portais ou serviços externos.
        ctx.route("**/*", lambda route: route.continue_() if route.request.url.startswith(ROOT) else route.abort())
        pg = ctx.new_page()
        errors = []
        pg.on("pageerror", lambda e: errors.append(str(e)))
        pg.goto(ROOT + "/")
        if not BEFORE:
            pg.locator("#pNovo").wait_for()
            assert pg.locator("#view").count() == 1
        pg.screenshot(path=str(OUT / f"entrada-{w}.png"))
        if not BEFORE:
            pg.goto(ROOT + "/buscar")
            pg.locator("#pNovo").wait_for()
            assert pg.locator("#pNovo").inner_text() == "Iniciar pesquisa"
            pg.locator("#pNovo").click()
            pg.locator("#fColeta").wait_for()
            pg.screenshot(path=str(OUT / f"pesquisa-{w}.png"))
        pg.goto(ROOT + "/coleta/teste1/resultado")
        pg.locator(".grow").first.wait_for(timeout=15000)
        assert pg.evaluate("IE.P.amostras.length") > 0
        assert pg.evaluate("document.documentElement.scrollWidth <= innerWidth + 2")
        pg.screenshot(path=str(OUT / f"base-{w}.png"))
        if w == 1440:
            pg.locator("#gInsp").click()
            pg.locator(".insp.on").wait_for()
            pg.screenshot(path=str(OUT / "inspecao.png"))
            for mod in ["projetos", "avaliando", "pesquisa", "variaveis", "exploratoria", "matriz", "modelo", "geografia", "exportar", "banco", "ia", "config"]:
                pg.evaluate("(m) => IE.ir(m)", mod)
                pg.wait_for_function("(m) => IE.atual === m", arg=mod, timeout=3000)
                assert pg.locator("#view").inner_text().strip()
                pg.screenshot(path=str(OUT / f"mod-{mod}.png"))
        pg.goto(ROOT + "/coleta/inexistente-visual/resultado")
        pg.locator("#rR").wait_for()
        pg.screenshot(path=str(OUT / f"recuperacao-{w}.png"))
        if not BEFORE:
            pg.locator("#rR").click()
            pg.locator("#fColeta").wait_for()
        assert not errors, errors
        ctx.close()
    b.close()
print("Smoke visual concluído; dados sintéticos; capturas em", OUT)
