"""V8 fase 13 — uso offline, persistência, compatibilidade com backups antigos e migração da ficha.
Requer servidor em 127.0.0.1:8765. Dados sintéticos. Não apaga IndexedDB."""
import json, sys
from playwright.sync_api import sync_playwright
BASE = "http://127.0.0.1:8765/base"
fails = []
def ok(c, m):
    print(("OK    " if c else "FALHA ") + m)
    if not c: fails.append(m)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 1366, "height": 900}); pg = ctx.new_page()
    erros = []; pg.on("pageerror", lambda e: erros.append(str(e))); pg.on("dialog", lambda d: d.accept())
    pg.goto(BASE + "#projetos"); pg.wait_for_timeout(1000); pg.click("#pNovo"); pg.wait_for_timeout(400)
    # projeto antigo (ficha sem versão, strings legadas)
    pg.evaluate("""()=>{const A=IE.P.avaliando;A.padrao='Normal';A.conservacao='Regular';A.elevador='1';A.piscina='sim';A.area_territorial='300';
      for(let i=0;i<8;i++)IE.P.amostras.push(IE.amostraDeRegistro({id:i+1,fonte:'sint',data_coleta:'2026-11-01',natureza:'oferta',cidade:'Recife',bairro:'Boa Viagem',tipo:'apartamento',area_privativa:50+i*7,valor_total:300000+i*31000}));IE.salvar()}""")
    pg.wait_for_timeout(800)
    # offline depois de carregado
    ctx.set_offline(True)
    pg.evaluate("location.hash='avaliando'; IE.render()"); pg.wait_for_timeout(600)
    pg.fill("[data-k=bairro]", "Pina"); pg.press("[data-k=bairro]", "Tab"); pg.wait_for_timeout(500)
    ok(pg.evaluate("IE.P.avaliando.bairro") == "Pina", "edição offline aplicada ao projeto")
    pg.evaluate("location.hash='base'; IE.render()"); pg.wait_for_timeout(500)
    ok(pg.evaluate("IE.P.amostras.length") == 8, "amostras acessíveis offline")
    txt = pg.evaluate("IE.backup.gerar()"); j = json.loads(txt)
    ok(j["formato"] == "inferencia-estatistica-backup" and j["integridade"]["projeto"], "backup gerado offline com integridade")
    ctx.set_offline(False)
    # migração da ficha antiga: idempotente e sem reescrever strings legadas
    a = pg.evaluate("(()=>{const A=IE.P.avaliando;return [A.padrao,A.conservacao,A.elevador,A.area_territorial,A.ficha_v]})()")
    pg.evaluate("location.hash='avaliando'; IE.render()"); pg.wait_for_timeout(600)
    d1 = pg.evaluate("JSON.stringify(IE.P.avaliando)"); pg.evaluate("IE.render()"); pg.wait_for_timeout(300); d2 = pg.evaluate("JSON.stringify(IE.P.avaliando)")
    ok(d1 == d2, "migração idempotente (sem mudança na segunda abertura)")
    ok(pg.evaluate("IE.P.avaliando.padrao") == "Normal" and pg.evaluate("IE.P.avaliando.conservacao") == "Regular", "strings legadas de padrão e conservação preservadas")
    ok(pg.evaluate("IE.P.avaliando.area_territorial") == "300", "id legado area_territorial preservado")
    ok(pg.evaluate("IE.P.avaliando.elevador") in (1, "1"), "binário legado '1' interpretado como Sim")
    # restauração do backup (novo projeto) sem tocar no original
    n0 = pg.evaluate("IE.indice().length")
    r = pg.evaluate("t=>IE.importarProjeto(t)", txt)
    ok(pg.evaluate("IE.indice().length") == n0 + 1 and r, "restauração cria novo projeto sem sobrescrever o existente")
    # formato legado v2
    leg = json.dumps({"formato": "inferencia-estatistica-projeto", "versao": 2, "exportado_em": "2025-01-01", "projeto": json.loads(txt)["projeto"]})
    r2 = pg.evaluate("t=>IE.importarProjeto(t).then(()=>'ok',e=>'erro:'+e.message)", leg)
    ok(r2 == "ok", f"backup legado v2 aceito ({r2})")
    # v3 sem anexos
    j3 = json.loads(txt); j3.pop("anexos", None)
    r3 = pg.evaluate("t=>IE.importarProjeto(t).then(()=>'ok',e=>'erro:'+e.message)", json.dumps(j3))
    ok(r3 == "ok", f"backup v3 sem anexos aceito ({r3})")
    # rejeições
    j4 = json.loads(txt); j4["projeto"]["nome"] = "adulterado"
    r4 = pg.evaluate("t=>IE.importarProjeto(t).then(()=>'ok',e=>'erro:'+e.message)", json.dumps(j4))
    ok(r4.startswith("erro:") and "integridade" in r4, "backup adulterado recusado pela soma SHA-256")
    r5 = pg.evaluate("t=>IE.importarProjeto(t).then(()=>'ok',e=>'erro:'+e.message)", '{"formato":"x"')
    ok(r5.startswith("erro:"), "JSON truncado recusado com mensagem")
    j6 = json.loads(txt); j6["versao"] = 99
    r6 = pg.evaluate("t=>IE.importarProjeto(t).then(()=>'ok',e=>'erro:'+e.message)", json.dumps(j6))
    ok(r6.startswith("erro:") and "Versão" in r6, "versão futura recusada")
    j7 = json.loads(txt); j7["projeto"]["__proto__"] = {"x": 1}
    pg.evaluate("t=>IE.importarProjeto(t).catch(()=>0)", json.dumps(j7)); ok(pg.evaluate("({}).x") is None, "chave __proto__ não polui objetos")
    # persistência após recarregar (IndexedDB intacto)
    antes = pg.evaluate("IE.indice().length"); pg.reload(); pg.wait_for_timeout(1800)
    ok(pg.evaluate("IE.indice().length") == antes, f"projetos persistem após recarregar ({antes})")
    ok(not erros, f"sem erros de JS {erros[:2]}")
    br.close()
print("\nTOTAL FALHAS:", len(fails)); sys.exit(1 if fails else 0)
