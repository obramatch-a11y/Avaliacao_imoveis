"""Checklist do modelo no navegador: Modelagem, tela própria, caminhos, relatório e treino da Academia, em celular e computador.
Requer tests/e2e/servidor_sintetico.py em 127.0.0.1:8765. Capturas em SAIDA (padrão /tmp/ck)."""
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


def sem_rolagem(pg, m):
    ok(pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), m + ": sem rolagem lateral")


with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get("CHROME", "/usr/bin/google-chrome"), args=["--no-sandbox"])
    for w, h in ((390, 844), (1366, 900)):
        pg = b.new_context(viewport={"width": w, "height": h}).new_page()
        pg.on("pageerror", lambda e: erros.append(str(e)))
        pg.on("dialog", lambda d: d.accept())
        pg.goto(URL + "/coleta/teste1/resultado")
        pg.wait_for_function("window.IE && IE.P && IE.P.amostras.length > 0", timeout=20000)
        pg.evaluate("""() => { IE.P.variaveis.forEach(v => { v.papel = ({valor_unitario:'dependente',area_privativa:'independente',vagas:'independente',quartos:'independente'})[v.campo]||'ignorar' });
          Object.assign(IE.P.avaliando,{area_privativa:80,vagas:1,quartos:3}); IE.salvar(true); }""")
        pg.evaluate("location.hash='modelo'")
        pg.click("#moGo")
        pg.wait_for_selector("#ckModelo .ck-lista", timeout=20000)
        ok(pg.locator("#ckModelo .ck-lista>li").count() == 16, f"{w}: 16 itens na Modelagem")
        pg.locator("#ckModelo").scroll_into_view_if_needed()
        pg.screenshot(path=str(SAIDA / f"modelagem-{w}.png"))
        pg.evaluate("location.hash='checklist'")
        pg.wait_for_selector("#view .ck-doc", timeout=20000)
        sem_rolagem(pg, f"{w} checklist")
        pg.click("[data-todos]")
        ok(pg.locator(".ck-corpo:visible").count() == 16, f"{w}: todos os painéis abrem")
        ok(pg.evaluate("[...document.querySelectorAll('.ck-svg')].every(s=>!/NaN|undefined|Infinity/.test(s.outerHTML))"), f"{w}: gráficos sem número inválido")
        sem_rolagem(pg, f"{w} gráficos abertos")
        ok(pg.locator("[data-item=normalidade] tr:visible").count() > 60 and pg.locator('[data-item=maximos] th:visible', has_text='(IP)').count() == 4 and all(pg.locator(f"[data-item={k}] th:visible", has_text="/DP").count() == 1 for k in ("normalidade", "homocedasticidade", "cook", "relativos", "aderencia")), f"{w}: tabela de resíduos visível nos cinco itens")
        ok(pg.evaluate("[...document.querySelectorAll('[data-item=cook] .ck-tab')].every(t=>t.scrollWidth<=t.clientWidth+1)"), f"{w}: tabela de resíduos cabe na tela")
        pg.screenshot(path=str(SAIDA / f"checklist-{w}.png"), full_page=True)
        antes = pg.evaluate("[IE.revision(IE.P)].join()")
        pg.locator("[data-hip]").first.select_option("desce")
        pg.locator("[data-visto=aderencia]").click()
        ok(pg.evaluate("IE.P.checklist.vistos.aderencia===true && Object.values(IE.P.checklist.hipoteses).includes('desce')"), f"{w}: hipótese e conferência guardadas")
        ok(pg.evaluate("[IE.revision(IE.P)].join()") == antes, f"{w}: marcar o checklist não invalida o modelo")
        pg.locator("[data-item=cook] [data-ck]").first.click(force=True)
        ok(pg.locator("[data-item=cook] .ck-ficha").inner_text().startswith("#"), f"{w}: ponto identifica o imóvel")
        pg.click("[data-cam]")
        pg.wait_for_selector("[data-usar]", timeout=30000)
        pg.locator(".ck-cam").scroll_into_view_if_needed()
        pg.screenshot(path=str(SAIDA / f"caminhos-{w}.png"))
        sem_rolagem(pg, f"{w} caminhos")
        pg.locator("[data-usar]").first.click()
        pg.wait_for_function("IE.P.historico_projeto.some(h=>/^Checklist do modelo/.test(h.nota))")
        pg.wait_for_selector("#view .ck-doc", timeout=20000)
        ok(not pg.evaluate("!!IE.P.checklist.vistos.aderencia"), f"{w}: modelo novo pede nova conferência")

        # treino
        pg.goto(URL + "/static/estudo.html#decidir")
        pg.click("[data-ir=norm]")
        ok(pg.locator("[data-nc=caso]").count() == 15, f"{w}: 15 casos de apartamento")
        pg.screenshot(path=str(SAIDA / f"treino-inicio-{w}.png"))
        pg.click("[data-nc=caso][data-id=digitacao]")
        pg.wait_for_selector("[data-nc=conferir]")
        ok("imóvel #" not in pg.inner_text("#ncC"), f"{w}: leitura não entrega o imóvel")
        ok(pg.locator(".ck-sit.rever").count() == 0, f"{w}: situação escondida antes da leitura")
        pg.click("[data-julga=normalidade][data-v=nao]")
        pg.click("[data-julga=relativos][data-v=nao]")
        pg.locator("[data-item=relativos] .ck-lin b").click()
        pg.screenshot(path=str(SAIDA / f"treino-leitura-{w}.png"))
        pg.click("[data-nc=conferir]")
        pg.wait_for_selector(".nc-mesa")
        sem_rolagem(pg, f"{w} treino")
        pg.screenshot(path=str(SAIDA / f"treino-ajuste-{w}.png"), full_page=True)
        pg.locator("[data-item=relativos] .ck-lin b").click()
        alvo = pg.evaluate("TreinoChecklist._.J().q.d.find(x=>x.motivo).id")
        pg.locator(f"[data-item=relativos] circle[data-ck='{alvo}']").click(force=True)
        pg.click("[data-item=relativos] [data-nc=corrigir]")
        pg.wait_for_function("TreinoChecklist._.J().hist.length===2")
        pg.wait_for_selector("[data-nc=entregar]")
        pg.click("[data-nc=entregar]")
        ok("Modelo sustentável" in pg.inner_text("#decidir"), f"{w}: correção resolve o caso")
        pg.screenshot(path=str(SAIDA / f"treino-fim-{w}.png"), full_page=True)
        # excluir sem motivo não passa
        pg.evaluate("TreinoChecklist._.caso('saudavel')")
        pg.wait_for_selector("[data-nc=conferir]")
        pg.click("[data-nc=conferir]")
        pg.click(".nc-pl summary")
        pg.locator("[data-nc=ver]").first.click()
        pg.click("#ncF [data-nc=excluir]")
        pg.wait_for_function("TreinoChecklist._.J().hist.length===2")
        pg.click("[data-nc=entregar]")
        ok("sem motivo na ficha" in pg.inner_text("#decidir"), f"{w}: exclusão sem motivo é apontada")
        for k in range(12):
            pg.evaluate("TreinoChecklist._.exercicio()")
            pg.wait_for_selector(".op[data-nc=resp]", timeout=20000)
            if k == 0:
                pg.screenshot(path=str(SAIDA / f"exercicio-{w}.png"))
            pg.locator(".op[data-nc=resp]").first.click()
            pg.wait_for_selector("#ncY .dc-ret")
        ok(pg.evaluate("Object.values(JSON.parse(localStorage['obramatch.academia.checklist.v1']).ex).reduce((a,x)=>a+x.n,0)") == 12, f"{w}: 12 exercícios registrados")
        sem_rolagem(pg, f"{w} exercício")
        pg.context.close()
    b.close()
ok(not erros, "sem erros de JavaScript: " + "; ".join(erros[:3]))
print("FALHAS:", falhas)
sys.exit(1 if falhas else 0)
