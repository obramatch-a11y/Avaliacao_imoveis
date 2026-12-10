"""Relatório completo de avaliação no navegador real (servidor sintético, coleta "teste1")."""
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8765"
falhas, erros = [], []


def ok(c, m):
    print(("OK   " if c else "FALHA"), m)
    if not c:
        falhas.append(m)


with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    ctx = b.new_context(viewport={"width": 1366, "height": 900})
    pg = ctx.new_page(); pg.on("pageerror", lambda e: erros.append(str(e)))
    pg.goto(URL + "/coleta/teste1/resultado")
    pg.wait_for_function("window.IE && IE.P && IE.P.amostras.length > 0", timeout=20000)
    pg.evaluate("""() => { IE.P.contratante = 'Contratante Teste'; IE.P.finalidade_trabalho = 'Valor de mercado (sintético)';
      IE.P.avaliando.area_privativa = '80'; IE.P.avaliando.bairro = 'Pina';
      IE.P.variaveis.forEach(v => { v.papel = 'ignorar';
        if (v.campo === 'valor_unitario') v.papel = 'dependente';
        if (v.campo === 'area_privativa') v.papel = 'independente';
        if (v.campo === 'bairro') { v.papel = 'independente'; v.tipo = 'nominal'; v.referencia = 'Pina'; } }); IE.salvar(); location.hash = 'exportar'; }""")
    pg.wait_for_selector("#xRelC", timeout=10000)
    pg.click("#xRelC")
    pg.wait_for_selector("#xRelR a.btn.pri", timeout=30000)
    href = pg.get_attribute("#xRelR a.btn.pri", "href")
    html = pg.evaluate("(u) => fetch(u).then(r => r.text())", href)
    for sec in ["Imóvel avaliando", "Pesquisa de mercado", "Base amostral", "Variáveis do modelo", "Modelo de regressão", "Pressupostos e diagnósticos",
                "Critérios quantitativos — ABNT NBR 14653-2:2011", "Estimativa de valor", "Gráficos de apoio à decisão", "Considerações do avaliador", "Pressupostos, ressalvas e fatores limitantes", "Rastreabilidade"]:
        ok(sec in html, "seção: " + sec)
    ok("Contratante Teste" in html, "dados do projeto no relatório")
    ok("Intervalo de predição" in html and "Campo de arbítrio" in html, "estimativa com IC, IP e campo de arbítrio")
    ok("não declara grau" in html.lower() or "Este relatório não declara grau" in html, "aviso de não conformidade")
    ok("NaN" not in html and "undefined" not in html, "sem NaN/undefined no relatório")
    pg2 = ctx.new_page(); pg2.set_viewport_size({"width": 1000, "height": 1400}); pg2.set_content(html)
    pg2.screenshot(path="/tmp/relatorio_completo.png", full_page=False)
    ok(not erros, "sem erros de JavaScript: " + "; ".join(erros[:2]))
    b.close()
print("FALHAS:", falhas)
sys.exit(1 if falhas else 0)
