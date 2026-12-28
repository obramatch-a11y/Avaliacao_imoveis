"""Fotos offline V8: envio, orientação, persistência, reordenação, exclusão, backup/restauração, relatório.
Requer servidor em 127.0.0.1:8765. Usa imagens sintéticas."""
import json, sys, tempfile, os
from playwright.sync_api import sync_playwright
from PIL import Image
BASE = "http://127.0.0.1:8765/base"
fails = []
def ok(c, m):
    print(("OK    " if c else "FALHA ") + m)
    if not c: fails.append(m)
d = tempfile.mkdtemp()
def img(nome, w, h, cor, orient=None):
    im = Image.new("RGB", (w, h), cor)
    for x in range(0, w // 4): [im.putpixel((x, y), (255, 0, 0)) for y in range(0, h // 4)]  # canto vermelho
    p = os.path.join(d, nome)
    if orient:
        ex = im.getexif(); ex[274] = orient; im.save(p, "JPEG", exif=ex)
    else: im.save(p, "JPEG")
    return p
a = img("a.jpg", 3000, 2000, (30, 120, 200), orient=6)   # EXIF: girar 90°
b = img("b.jpg", 800, 600, (200, 120, 30))
ruim = os.path.join(d, "x.jpg"); open(ruim, "wb").write(b"nao sou imagem")
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 1366, "height": 900}, accept_downloads=True); pg = ctx.new_page()
    erros = []; pg.on("pageerror", lambda e: erros.append(str(e)))
    pg.on("dialog", lambda dl: dl.accept())
    reqs = []; pg.on("request", lambda r: reqs.append(r.url) if not r.url.startswith(("http://127.0.0.1", "data:", "blob:")) else None)
    pg.goto(BASE + "#projetos"); pg.wait_for_timeout(1000); pg.click("#pNovo"); pg.wait_for_timeout(300)
    pg.evaluate("location.hash='avaliando'"); pg.wait_for_timeout(700); pg.evaluate("document.querySelectorAll('details.ficha').forEach(d=>d.open=true)")
    ok(pg.locator("#fvArq").count() == 1, "campo de fotos presente")
    pg.set_input_files("#fvArq", [a, b, ruim]); pg.wait_for_timeout(2500)
    ok(pg.locator(".fv-item").count() == 2, "duas fotos válidas adicionadas; inválida recusada")
    ok("Não adicionadas" in pg.inner_text(".fv-msg"), "mensagem de erro para arquivo inválido")
    dims = pg.evaluate("IE.P.avaliando.fotos_v8.map(m=>[m.w,m.h,m.bytes_otim<m.bytes_orig])")
    ok(dims[0][0] == 1200 and dims[0][1] == 1600 or (dims[0][0] < dims[0][1]), f"orientação EXIF aplicada (retrato) {dims[0]}")
    ok(dims[0][2], "imagem otimizada menor que a original")
    pg.wait_for_timeout(400)
    ok(pg.evaluate("[...document.querySelectorAll('.fv-mini')].every(i=>i.naturalWidth>0)"), "miniaturas carregadas")
    pg.fill(".fv-item:nth-child(1) input[data-c=legenda]", "Fachada frontal"); pg.select_option(".fv-item:nth-child(1) select", "Interior")
    pg.uncheck(".fv-item:nth-child(2) input[data-c=relatorio]"); pg.wait_for_timeout(300)
    pg.click('.fv-item:nth-child(2) button[data-a=sobe]'); pg.wait_for_timeout(300)
    ok(pg.evaluate("IE.P.avaliando.fotos_v8[0].nome") == "b.jpg" or pg.evaluate("IE.P.avaliando.fotos_v8.find(m=>m.ordem==1).nome") == "b.jpg", "reordenação")
    pg.wait_for_timeout(800)
    # persistência
    pg.reload(); pg.wait_for_timeout(1500); pg.evaluate("location.hash='avaliando'"); pg.wait_for_timeout(800); pg.evaluate("document.querySelectorAll('details.ficha').forEach(d=>d.open=true)")
    ok(pg.locator(".fv-item").count() == 2, "fotos persistem após recarregar")
    ok(pg.evaluate("[...document.querySelectorAll('.fv-mini')].every(i=>i.naturalWidth>0)"), "miniaturas após recarregar (IndexedDB)")
    # relatório
    n = pg.evaluate("FotosV8.dataUrls(true).then(x=>x.length)"); ok(n == 1, "somente fotos selecionadas vão ao relatório")
    h = pg.evaluate("IE.fotosAvaliandoHtml()"); ok(h.count("<img")==1 and "data:image/jpeg;base64," in h and "Fotografias do imóvel avaliando" in h, "HTML da documentação fotográfica inclui só a foto selecionada, embutida")
    # backup
    txt = pg.evaluate("IE.backup.gerar()")
    j = json.loads(txt); ok("fotos_avaliando" in j.get("anexos", {}), "backup contém anexo de fotos")
    ok(j["integridade"]["projeto"] and len(j["anexos"]["fotos_avaliando"]["itens"]) == 2, "anexo com 2 fotos e soma do projeto preservada")
    # restauração (novo id)
    r = pg.evaluate("t=>IE.importarProjeto(t).then(id=>[id,IE.ultimaRestauracaoFotos])", txt)
    ok(r[1] and r[1]["restauradas"] == 2 and r[1]["integridade"] == "ok", f"restauração {r[1]}")
    pg.evaluate("id=>IE.abrir(id)", r[0]); pg.wait_for_timeout(500); pg.evaluate("location.hash='avaliando'; IE.render()"); pg.wait_for_timeout(900); pg.evaluate("document.querySelectorAll('details.ficha').forEach(d=>d.open=true)")
    ok(pg.locator(".fv-item").count() == 2 and pg.evaluate("[...document.querySelectorAll('.fv-mini')].every(i=>i.naturalWidth>0)"), "fotos restauradas visíveis no projeto importado")
    ids_ok = pg.evaluate("IE.P.avaliando.fotos_v8.map(m=>m.id)")
    # backup adulterado
    j2 = json.loads(txt); j2["anexos"]["fotos_avaliando"]["itens"][0]["url"] = j2["anexos"]["fotos_avaliando"]["itens"][0]["url"][:-8] + "AAAAAAAA"
    r2 = pg.evaluate("t=>IE.importarProjeto(t).then(id=>IE.ultimaRestauracaoFotos)", json.dumps(j2))
    ok(r2 and r2["integridade"] == "divergente" and r2["restauradas"] == 0, f"anexo adulterado recusado {r2}")
    # exclusão
    del_id = pg.evaluate("document.querySelector('.fv-item').dataset.id")
    pg.click(".fv-item:nth-child(1) button[data-a=del]"); pg.wait_for_timeout(600)
    ok(pg.locator(".fv-item").count() == 1, "exclusão confirmada remove a foto")
    ok(pg.evaluate("id=>FotosV8.Arm.ler(id).then(r=>!r)", del_id), "arquivo da foto removido do IndexedDB")
    ok(not reqs, f"nenhuma requisição externa durante o uso ({reqs[:2]})")
    ok(not erros, f"sem erros de JS {erros[:2]}")
    # mobile
    pg.set_viewport_size({"width": 390, "height": 800}); pg.wait_for_timeout(400)
    ok(pg.evaluate("document.documentElement.scrollWidth<=document.documentElement.clientWidth+1"), "sem rolagem horizontal em 390px")
    br.close()
print("\nFALHAS:", len(fails)); sys.exit(1 if fails else 0)
