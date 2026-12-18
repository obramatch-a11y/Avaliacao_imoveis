"""V8 · auditoria de layout: mede rolagem horizontal da página, contêineres com rolagem aninhada e controles pequenos.
Dados SINTÉTICOS. Requer servidor em 127.0.0.1:8765 e Chrome. Uso: python3 tests/v8/layout_audit.py [--json]"""
import json, sys
RAIL = '--rail' in sys.argv
from playwright.sync_api import sync_playwright
CSV = "preco;area;bairro;quartos\n" + "\n".join(f"{(300+i*17)*1000};{50+i*4};Teste;{2+i%2}" for i in range(10))
ROTAS = ["projetos", "avaliando", "pesquisa", "base", "variaveis", "exploratoria", "matriz", "modelo", "fatores", "custos", "geografia", "diagnostico", "orca", "referencias", "exportar", "banco", "nuvem", "ia", "academia", "licitacoes"]
LARG = [(320, 700), (360, 740), (390, 844), (430, 900), (768, 1024), (1024, 768), (1366, 768), (1920, 1080)]
JS = """() => {
  const vw = innerWidth, out = {pagina: document.documentElement.scrollWidth - vw, estouros: [], rolagemY: [], rolagemX: [], cortados: [], pequenos: 0, semNome: 0};
  const nome = el => (el.id ? '#' + el.id : el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0]).slice(0, 60);
  const main = document.querySelector('#view');
  for (const el of document.querySelectorAll('#view *, #tabs *, #top *')) {
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    if (r.right > vw + 1 && cs.position !== 'fixed' && !el.closest('[class*=gscroll],.gscroll,table,.t1,.t2,[style*=overflow]')) {
      let p = el.parentElement, clip = false; while (p && p !== document.body) { const o = getComputedStyle(p).overflowX; if (o === 'auto' || o === 'scroll' || o === 'hidden') { clip = true; break; } p = p.parentElement; }
      if (!clip) out.estouros.push((el.id ? '#' + el.id : el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0]).slice(0, 60));
    }
    if ((cs.overflowY === 'auto' || cs.overflowY === 'scroll') && el.scrollHeight > el.clientHeight + 2 && el !== main && el.clientHeight > 80) out.rolagemY.push((el.id ? '#' + el.id : el.tagName.toLowerCase() + '.' + String(el.className).split(' ')[0]).slice(0, 60));
    if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 2 && el.clientWidth > 40) out.rolagemX.push(nome(el));
    if ((cs.overflow === 'hidden' || cs.overflowX === 'hidden') && cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 2) out.cortados.push(nome(el) + ':' + (el.textContent || '').trim().slice(0, 25));
    if ((el.matches('button,a[href],select,input:not([type=hidden]):not([type=checkbox]):not([type=radio])')) && (r.height < 30 || r.width < 30)) out.pequenos++;
    if (el.matches('button') && !(el.textContent.trim() || el.getAttribute('aria-label') || el.title)) out.semNome++;
  }
  out.rolagemX = [...new Set(out.rolagemX)].slice(0, 6); out.cortados = [...new Set(out.cortados)].slice(0, 5); out.estouros = [...new Set(out.estouros)].slice(0, 6); out.rolagemY = [...new Set(out.rolagemY)].slice(0, 6); return out; }"""
res = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for tema in ("light", "dark"):
        for w, h in LARG:
            ctx = b.new_context(viewport={"width": w, "height": h}); pg = ctx.new_page(); erros = []
            pg.on("pageerror", lambda e: erros.append(str(e)))
            pg.add_init_script("try{localStorage.setItem('ie2-prefs',JSON.stringify({tema:'%s',railOpen:%s}))}catch(e){}" % (tema, 'true' if RAIL else 'false'))
            pg.goto("http://127.0.0.1:8765/base#projetos"); pg.wait_for_timeout(900)
            pg.click("#pNovo"); pg.wait_for_timeout(300)
            pg.evaluate("location.hash='pesquisa'"); pg.wait_for_timeout(300); pg.fill("#iTxt", CSV); pg.click("#iGo"); pg.wait_for_timeout(500)
            for r in ROTAS:
                pg.evaluate("location.hash='%s'" % r); pg.wait_for_timeout(450)
                o = pg.evaluate(JS); o.update(rota=r, w=w, tema=tema, js=erros[:]); res.append(o)
            ctx.close()
    b.close()
if "--json" in sys.argv: json.dump(res, open("/tmp/layout_audit.json", "w"), ensure_ascii=False)
ruins = [o for o in res if o["pagina"] > 1 or o["estouros"] or o["js"]]
print("combinações:", len(res), "| com rolagem horizontal da página/estouro/erro JS:", len(ruins))
for o in ruins[:40]: print(" ", o["tema"], o["w"], "#" + o["rota"], "pagina+%d" % o["pagina"], o["estouros"], o["js"][:1])
dup = [o for o in res if len(o["rolagemY"]) > 0 and o["w"] >= 1024 and o["tema"] == "light"]
print("rolagem vertical interna (desktop, tema claro):")
for o in dup: print(" ", o["w"], "#" + o["rota"], o["rolagemY"])
print("rolagem horizontal aninhada (≥2 contêineres) e textos cortados:")
for o in res:
    if o["tema"] == "light" and (len(o["rolagemX"]) >= 2 or o["cortados"]): print(" ", o["w"], "#" + o["rota"], "X:", o["rolagemX"], "cortados:", o["cortados"])
print("botões sem nome acessível:", sum(o["semNome"] for o in res), "| controles < 30px:", sum(o["pequenos"] for o in res if o["w"] <= 430))
