"""Decisões e contas e novos casos de Normalizar o modelo, em celular e computador. Requer tests/e2e/servidor_sintetico.py em 127.0.0.1:8765."""
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

URL, SAIDA = "http://127.0.0.1:8765", Path(os.environ.get("SAIDA", "/tmp/ck"))
SAIDA.mkdir(exist_ok=True)
falhas, erros = [], []


def ok(c, m):
    print("OK   " if c else "FALHA", m)
    if not c:
        falhas.append(m)


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    for w, h in ((390, 844), (1366, 900)):
        pg = b.new_context(viewport={"width": w, "height": h}).new_page()
        pg.on("pageerror", lambda e: erros.append(str(e)))
        lateral = lambda: pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1")  # noqa: E731
        pg.goto(URL + "/static/estudo.html#decidir")
        pg.click("[data-ir=prat]")
        pg.screenshot(path=str(SAIDA / f"pratica-inicio-{w}.png"), full_page=True)
        ok(pg.locator("[data-pr=tema]").count() == 6 and lateral(), f"{w}: seis temas")
        largos, vistos, cortados = [], set(), []
        for t in ("dados", "equacao", "residuos", "grau", "valor", "metodos"):
            pg.click(f"[data-pr=tema][data-v={t}]")
            while pg.locator("[data-pr=op]").count():
                id_ = pg.evaluate("Pratica._.J().q.id")
                certa = pg.evaluate("Pratica._.J().q.op.findIndex(o=>o[1])")
                vistos.add(id_)
                pg.locator("[data-pr=op]").nth(certa).click()
                if not lateral():
                    largos.append(id_)
                if pg.evaluate("[...document.querySelectorAll('.pr-ex .ck-tab')].some(t=>t.scrollWidth>t.clientWidth+1)"):
                    cortados.append(id_)
                if id_ in ("retirar", "evolutivo", "doismodelos", "teto", "icip", "prever"):
                    pg.screenshot(path=str(SAIDA / f"pratica-{id_}-{w}.png"), full_page=True)
                pg.click("[data-pr=prox]")
            pg.click("[data-pr=inicio] >> nth=0")
        ok(len(vistos) == 52 and not largos, f"{w}: 52 exercícios sem rolagem lateral {largos}")
        ok(not cortados, f"{w}: tabelas cabem na tela {cortados}")
        ok("0 de 52" in pg.inner_text(".dc-topo"), f"{w}: um acerto ainda não firma")
        pg.click("[data-pr=rodada]")
        for i in range(10):
            errada = pg.evaluate(f"Pratica._.J().q.op.findIndex(o=>o[1]==={0 if i < 3 else 1})")
            pg.locator("[data-pr=op]").nth(errada).click()
            if i == 0:
                pg.screenshot(path=str(SAIDA / f"pratica-erro-{w}.png"), full_page=True)
                ok("Não é isso" in pg.inner_text("#prR"), f"{w}: erro explicado")
            pg.click("[data-pr=prox]")
        ok("acertou 7 de 10" in pg.inner_text("#decidir"), f"{w}: resultado da rodada")
        pg.screenshot(path=str(SAIDA / f"pratica-fim-{w}.png"), full_page=True)
        pg.click("[data-pr=rever]")
        ok("1 de 3" in pg.inner_text(".dc-topo"), f"{w}: refaz só os errados")
        pg.click("[data-pr=inicio]")
        ok("7 de 52" in pg.inner_text(".dc-topo") and "7 de 10" in pg.inner_text("[data-pr=rodada]"), f"{w}: progresso guardado")

        pg.goto(URL + "/static/estudo.html#decidir")
        pg.reload()
        pg.click("[data-ir=norm]")
        total = 0
        for g in ("ap", "casa", "lote", "com", "alug"):
            pg.click(f"[data-nc=grupo][data-v={g}]")
            total += pg.locator("[data-nc=caso]").count()
            pg.screenshot(path=str(SAIDA / f"casos-{g}-{w}.png"))
        ok(total == 40 and lateral(), f"{w}: 40 casos nos cinco grupos")
        # cada caso novo pelo caminho de referência, na própria tela
        novos = pg.evaluate("TreinoChecklistDados.CASOS.slice(12).map(c=>c.id)")
        for id_ in novos if w == 390 else novos[::6]:
            pg.evaluate(f"void TreinoChecklist._.caso('{id_}')")
            pg.wait_for_selector("[data-nc=conferir]", timeout=20000)
            if not lateral():
                falhas.append(f"{id_} leitura larga")
            pg.click("[data-nc=conferir]")
            sol = pg.evaluate(f"TreinoChecklistDados.caso('{id_}').sol")
            passos = [f"[data-nc=x][data-k={k}][data-v={v}]" for k, v in sol.get("x", {}).items()] + [f"[data-nc=var][data-v={k}]" for k in sol.get("tira", []) + sol.get("poe", [])]
            passos += [f"[data-nc=y][data-v={sol['y']}]"] if "y" in sol else []
            passos += ["[data-nc=coleta]"] if sol.get("coleta") else []
            n = 1
            for s in passos:
                pg.click(s)
                n += 1
                pg.wait_for_function(f"TreinoChecklist._.J().hist.length==={n}")
            for m, acao in (("erro", "corrigir"), ("outro", "excluir")):
                if sol.get({"erro": "corrige", "outro": "exclui"}[m]):
                    alvo = pg.evaluate(f"TreinoChecklist._.J().q.d.find(x=>x.motivo==='{m}').id")
                    pg.click(".nc-pl summary")
                    pg.click(f"[data-nc=ver][data-id='{alvo}']")
                    if id_ == "casaarea":
                        pg.screenshot(path=str(SAIDA / f"caso-ficha-{w}.png"))
                    pg.click(f"#ncF [data-nc={acao}]")
                    n += 1
                    pg.wait_for_function(f"TreinoChecklist._.J().hist.length==={n}")
            if id_ in ("casadupla", "lotelonge", "alugdois"):
                pg.screenshot(path=str(SAIDA / f"caso-{id_}-{w}.png"), full_page=True)
            if not lateral():
                falhas.append(f"{id_} ajuste largo")
            pg.click("[data-nc=entregar]")
            ok("Modelo sustentável" in pg.inner_text("#decidir"), f"{w}: {id_} resolvido pelo caminho de referência")
            if id_ in ("alugdois", "duplicado"):
                pg.screenshot(path=str(SAIDA / f"caso-{id_}-fim-{w}.png"), full_page=True)
        pg.context.close()
    b.close()
ok(not erros, "sem erros de JavaScript: " + "; ".join(erros[:3]))
print("FALHAS:", falhas)
sys.exit(1 if falhas else 0)
