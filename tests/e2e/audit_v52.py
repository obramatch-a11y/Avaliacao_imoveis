"""Auditoria visual V5.2: 6 larguras × todos os módulos do app.
Mede rolagem horizontal, botões visíveis menores que 32 px de altura e fundo escuro. Uso:
    CHROME=/usr/bin/google-chrome python -I tests/e2e/audit_v52.py  (na raiz do repositório)"""
import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from fastapi.testclient import TestClient  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

from app.main import app  # noqa: E402

LARGURAS = [320, 360, 390, 430, 768, 1366]
MEDIR = """() => {
  const vis = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('details:not([open])'); };
  const largos = [...document.querySelectorAll('body *')].filter((e) => vis(e) && e.getBoundingClientRect().right > innerWidth + 1
      && !e.closest('[style*="overflow"], .table-wrap, .tw, table, pre, svg') && getComputedStyle(e).position !== 'fixed')
    .slice(0, 5).map((e) => e.tagName + '.' + [...e.classList].join('.') + ' ' + Math.round(e.getBoundingClientRect().right));
  const pequenos = [...document.querySelectorAll('button, [role=button], select, input[type=submit]')].filter(vis)
    .filter((e) => e.getBoundingClientRect().height < 32).map((e) => (e.innerText || e.value || e.tagName).trim().slice(0, 30));
  const bg = getComputedStyle(document.body).backgroundColor.match(/\\d+(\\.\\d+)?/g).map(Number);
  const lum = (0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2]) / 255;
  return { rolagem: document.documentElement.scrollWidth > innerWidth + 1, largura_doc: document.documentElement.scrollWidth,
           largos, pequenos: pequenos.slice(0, 8), n_pequenos: pequenos.length, luminancia_fundo: lum };
}"""


def run():
    Path("/tmp/screens52").mkdir(exist_ok=True)
    client = TestClient(app)
    resultado = {}
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=os.environ.get("CHROME"), args=["--no-sandbox"])
        for w in LARGURAS:
            t = b.new_page(viewport={"width": w, "height": 860}, is_mobile=w < 768, has_touch=w < 768)
            t.set_default_timeout(5000)

            def serve(route):
                req = route.request
                path = req.url.split("http://local")[-1]
                if not path.startswith("/"):
                    route.fulfill(status=204, body=b"")
                    return
                r = client.request(req.method, path, content=req.post_data,
                                   headers={"content-type": req.headers.get("content-type", "application/json")})
                route.fulfill(status=r.status_code, content_type=r.headers.get("content-type", "text/plain"), body=r.content)
            t.route("**/*", serve)
            t.goto("http://local/#projetos")
            t.wait_for_timeout(900)
            # cria e abre um projeto para que os módulos mostrem as telas de trabalho (não a lista de projetos)
            t.click("#pNovo")
            t.wait_for_function("IE.P && IE.indice().some(p=>p.id===IE.P.id)")
            t.wait_for_timeout(600)
            mods = t.evaluate("() => Object.keys((window.IE || {}).mod || {})")
            for m in mods:
                try:
                    t.evaluate(f"() => {{ location.hash = '{m}'; }}")
                    t.wait_for_timeout(500)
                    r = t.evaluate(MEDIR)
                    r["hash"] = t.evaluate("() => location.hash")
                    if not t.evaluate("m=>!!IE.P && IE.atual===m && !!document.querySelector('#view>*')", m):
                        r["erro"] = "O módulo solicitado não foi renderizado"
                except Exception as e:  # noqa: BLE001
                    r = {"erro": type(e).__name__ + ": " + str(e)[:120]}
                resultado.setdefault(m, {})[w] = r
                if w in (320, 390, 1366) and m in ("projetos", "base", "custos", "oficina", "academia", "laboratorio"):
                    t.screenshot(path=f"/tmp/screens52/{m}-{w}.png", full_page=False)
            t.close()
        b.close()
    Path("/tmp/screens52/resultado.json").write_text(json.dumps(resultado, ensure_ascii=False, indent=1))
    problemas = {m: {w: r for w, r in ws.items() if r.get("rolagem") or r.get("erro") or r.get("luminancia_fundo", 1) < 0.4}
                 for m, ws in resultado.items()}
    problemas = {m: v for m, v in problemas.items() if v}
    pequenos = {m: max(r.get("n_pequenos", 0) for r in ws.values()) for m, ws in resultado.items()}
    print(json.dumps({"modulos": len(resultado), "problemas": problemas,
                      "botoes_pequenos_max": {m: n for m, n in pequenos.items() if n}}, ensure_ascii=False, indent=1)[:6000])
    return problemas


if __name__ == "__main__":
    sys.exit(1 if run() else 0)
