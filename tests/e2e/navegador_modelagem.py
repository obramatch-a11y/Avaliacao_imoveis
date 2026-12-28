"""Modelagem no navegador real: Bairro com uma variável por categoria, escolhida pelo avaliador, e confere o cartão NBR 14653-2.
Requer o servidor sintético em 127.0.0.1:8765 (coleta "teste1")."""
import sys, tempfile
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8765"
falhas, erros = [], []


def ok(c, m):
    print(("OK   " if c else "FALHA"), m)
    if not c:
        falhas.append(m)


with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    pg = b.new_context(viewport={"width": 1366, "height": 900}).new_page()
    pg.on("pageerror", lambda e: erros.append(str(e)))
    pg.goto(URL + "/coleta/teste1/resultado")
    pg.wait_for_function("window.IE && IE.P && IE.P.amostras.length > 0", timeout=20000)
    n_total = pg.evaluate("IE.P.amostras.length")
    pg.evaluate("""() => { IE.P.variaveis.forEach(v => { v.papel = 'ignorar';
        if (v.campo === 'valor_unitario') v.papel = 'dependente';
        if (v.campo === 'area_privativa') v.papel = 'independente';
        if (v.campo === 'bairro') { v.papel = 'independente'; v.tipo = 'nominal'; v.indicadorasEscolhidas = true; } }); IE.salvar(); }""")
    pg.evaluate("location.hash = 'modelo'")
    pg.wait_for_selector("#moGo", timeout=10000)
    pg.click("#moGo")
    pg.wait_for_selector("text=Critérios quantitativos", timeout=20000)
    txt = pg.inner_text("#view")
    ok("Resumo do ajuste" in txt, "modelo ajustado com Bairro em indicadoras")
    ok("n = 0" not in txt, "n diferente de 0")
    ok("Critérios quantitativos — NBR 14653-2:2011" in txt, "cartão NBR 14653-2 exibido")
    ok("Durbin-Watson (ordenado pelos ajustados)" in txt, "Durbin-Watson rotulado conforme A.2.1.4")
    ok("não declara" in txt.lower() or "Não é declaração de conformidade" in txt, "aviso de não conformidade presente")
    pg.screenshot(path="/tmp/modelagem_nbr.png", full_page=False)
    ok(not erros, "sem erros de JavaScript: " + "; ".join(erros[:2]))
    b.close()
print("FALHAS:", falhas)
sys.exit(1 if falhas else 0)
