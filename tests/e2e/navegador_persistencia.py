"""Persistência local (IndexedDB): migração, salvamento, recuperação, backup, cache e volume.
Requer o servidor sintético (servidor_sintetico.py) em 127.0.0.1:8765 com a coleta "teste1"."""
import json, os, shutil, sys, tempfile, time
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:8765"
PERFIL = tempfile.mkdtemp(prefix="perfil_ie_")
TMP = tempfile.mkdtemp(prefix="bk_ie_")
erros, falhas = [], []


def ok(cond, msg):
    print(("OK   " if cond else "FALHA"), msg)
    if not cond:
        falhas.append(msg)


def contexto(p, **kw):
    c = p.chromium.launch_persistent_context(PERFIL, executable_path="/usr/bin/google-chrome", headless=True,
                                             args=["--no-sandbox", "--enable-precise-memory-info"], viewport={"width": 1440, "height": 900}, accept_downloads=True, **kw)
    return c


def abre(c, caminho):
    pg = c.pages[0] if c.pages else c.new_page()
    pg.on("pageerror", lambda e: erros.append(str(e)))
    if not getattr(pg, "_dialogo", False):   # retirar amostra da análise exige justificativa técnica (prompt)
        pg.on("dialog", lambda d: d.accept("Teste e2e: retirada da análise") if d.type == "prompt" else d.accept())
        pg._dialogo = True
    pg.goto(URL + caminho)
    pg.wait_for_function("window.IE && IE.P !== undefined && document.querySelector('#view').children.length > 0", timeout=15000)
    return pg


def idb_ler(pg, loja, chave):
    return pg.evaluate("""([l,k]) => new Promise((res,rej)=>{const r=indexedDB.open('ie2-db');r.onsuccess=()=>{const q=r.result.transaction(l).objectStore(l).get(k);q.onsuccess=()=>{r.result.close();res(q.result||null)};q.onerror=()=>rej(q.error)}})""", [loja, chave])


with sync_playwright() as p:
    # ---------- 1. coleta do servidor -> projeto salvo no IndexedDB (cenário A) ----------
    c = contexto(p); pg = abre(c, "/coleta/teste1/resultado"); pg.wait_for_selector(".grow", timeout=15000)
    ok(pg.evaluate("IEDB.modo") == "idb", "modo de armazenamento = IndexedDB")
    pid = pg.evaluate("IE.P.id"); n0 = pg.evaluate("IE.P.amostras.length")
    ok(n0 == 60, f"cenário A: coleta do servidor carregada ({n0} amostras)")
    ok("servidor" in (pg.evaluate("IE.origemMsg") or ""), "origem informada discretamente (servidor)")
    pg.wait_for_function("IE.estSalvar==='salvo'", timeout=5000)
    reg = idb_ler(pg, "proj", pid); ok(bool(reg) and json.loads(reg["j"])["id"] == pid, "projeto gravado no IndexedDB")

    # ---------- 2. migração do localStorage (idempotente, conferida) ----------
    txt = pg.evaluate("IEDB.proj(IE.P.id)"); idx = pg.evaluate("IEDB.idx()")
    pg.evaluate("""([id,txt,idx]) => { localStorage.setItem('ie2-proj-'+id, txt); localStorage.setItem('ie2-index', JSON.stringify(idx)); localStorage.setItem('ie2-banco', JSON.stringify({x:{url:'u',hist:[],projetos:[id],colecoes:[]}})); }""", [pid, txt, idx])
    pg.evaluate("new Promise(r=>{const q=indexedDB.deleteDatabase('ie2-db');q.onsuccess=r;q.onblocked=r;q.onerror=r})")
    pg.goto(URL + "/base"); pg.wait_for_function("window.IEDB && IEDB.modo!=='nenhum'", timeout=15000); pg.wait_for_timeout(500)
    mig = pg.evaluate("IEDB.migracao")
    ok(mig and mig["ok"] and mig["projetos"] == 1 and mig["amostras"] == 60, f"migração conferida: {mig}")
    ok(pg.evaluate("IEDB.proj(%s)" % json.dumps(pid)) == txt, "texto do projeto idêntico após migração")
    ok(pg.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('ie2-proj-')||k==='ie2-index'||k==='ie2-banco').length") == 0, "legado removido só após conferência")
    ok(pg.evaluate("Object.keys(IEDB.banco()).length") == 1, "banco de imóveis migrado")
    pg.goto(URL + "/base"); pg.wait_for_function("window.IEDB && IEDB.modo==='idb'"); pg.wait_for_timeout(300)
    ok(pg.evaluate("IEDB.resumo().then(r=>r.projetos)") == 1, "migração idempotente (segunda carga não duplica)")

    # ---------- 3. migração com falha: nada é perdido ----------
    pg.evaluate("""([id,txt,idx]) => { localStorage.setItem('ie2-proj-'+id, txt); localStorage.setItem('ie2-index', JSON.stringify(idx)); }""", [pid, txt, idx])
    pg.evaluate("new Promise(r=>{const q=indexedDB.deleteDatabase('ie2-db');q.onsuccess=r;q.onblocked=r;q.onerror=r})")
    pg.add_init_script("if (localStorage.getItem('__falha')==='1') { const o=IDBObjectStore.prototype.put; IDBObjectStore.prototype.put=function(v){ if (v && v.k==='meta') throw new DOMException('cheio','QuotaExceededError'); return o.apply(this,arguments); } }")
    pg.evaluate("localStorage.setItem('__falha','1')")
    pg.goto(URL + "/base"); pg.wait_for_function("window.IEDB && IEDB.modo!=='nenhum'"); pg.wait_for_timeout(500)
    ok(pg.evaluate("IEDB.migracao && IEDB.migracao.ok===false"), "falha simulada na migração detectada")
    ok(pg.evaluate("localStorage.getItem('ie2-proj-'+%s)!==null" % json.dumps(pid)), "dados antigos preservados após falha")
    ok(pg.evaluate("IEDB.modo") == "ls" and pg.evaluate("IE.indice().length") == 1, "app segue funcional em modo reserva")
    pg.evaluate("localStorage.removeItem('__falha')")
    pg.goto(URL + "/base"); pg.wait_for_function("window.IEDB && IEDB.modo==='idb'"); pg.wait_for_timeout(500)
    ok(pg.evaluate("IEDB.migracao && IEDB.migracao.ok") is True and pg.evaluate("IE.indice().length") == 1, "nova tentativa conclui a migração")

    # ---------- 4. edição, salvamento automático e persistência ----------
    pg.goto(URL + "/base"); pg.wait_for_selector(".grow"); pg.wait_for_function("IE.P && IE.P.amostras.length===60")
    pg.locator(".grow input[type=checkbox]").first.click()
    pg.wait_for_function("IE.estSalvar==='salvo'", timeout=5000)
    ok("Alterações salvas" in pg.inner_text("#saveSt"), "barra mostra 'Alterações salvas' após confirmação")
    usar = pg.evaluate("IE.P.amostras[0].usar"); ok(usar is False, "edição aplicada (amostra 1 retirada da análise)")
    gravado = json.loads(idb_ler(pg, "proj", pid)["j"]); ok(gravado["amostras"][0]["usar"] is False, "IndexedDB contém a edição confirmada")
    pg.evaluate("IE.P.variaveis.push({nome:'Var teste',chave:'var_teste',tipo:'continua',papel:'ignorar',unidade:'',origem:'manual'}); IE.salvar(true)")
    pg.wait_for_function("IE.estSalvar==='salvo'")
    c.close()
    c = contexto(p); pg = abre(c, "/base"); pg.wait_for_selector(".grow")
    ok(pg.evaluate("IE.P && IE.P.id") == pid and pg.evaluate("IE.P.amostras[0].usar") is False, "fechar e reabrir o navegador: projeto, seleção e edição preservados")
    ok(pg.evaluate("IE.P.variaveis.some(v=>v.nome==='Var teste')"), "variável personalizada preservada")

    # ---------- 5. perda do servidor: cenário B (cópia local) ----------
    pg.evaluate("""() => { const P = JSON.parse(IEDB.proj(IE.P.id)); P.id='copia_perdida'; P.coleta_id='perdida123'; P.nome='Copia local'; IEDB.setProj(P.id, JSON.stringify(P)); const i=IE.indice(); i.unshift({id:P.id,nome:P.nome,coleta_id:'perdida123',n:P.amostras.length,atualizado:P.atualizado}); return IEDB.setIdx(i); }""")
    pg.goto(URL + "/coleta/perdida123/resultado"); pg.wait_for_selector(".grow", timeout=15000)
    ok(pg.evaluate("IE.P.id") == "copia_perdida" and "cópia local" in pg.inner_text("#bar"), "cenário B: recuperado do IndexedDB com origem informada")
    # cenário C
    pg.goto(URL + "/coleta/inexistente42/resultado"); pg.wait_for_selector(".rec", timeout=15000)
    ok(pg.url.endswith("#recuperar") and "/coleta/inexistente42/resultado" in pg.url, "cenário C: sem redirecionamento silencioso")
    t = pg.inner_text(".rec"); ok("Projeto indisponível neste dispositivo." in t and "não foi encontrada uma cópia local" in t, "cenário C: título e descrição")
    acoes = pg.locator(".rec .acoes").inner_text(); ok(all(x in acoes for x in ("Abrir meus projetos", "Importar backup", "Refazer pesquisa")), "cenário C: três ações")
    pg.screenshot(path="/tmp/v3/recuperacao_C.png")

    # ---------- 6. backup: exportação e cenário D ----------
    pg.goto(URL + "/base"); pg.wait_for_selector(".grow")
    bk = pg.evaluate("IE.backup.gerar()"); dados = json.loads(bk)
    ok(dados["formato"] == "inferencia-estatistica-backup" and dados["versao"] == 3 and len(dados["integridade"]["projeto"]) == 64, "backup v3 com SHA-256")
    for k in ("amostras", "variaveis", "params_originais", "historico_projeto"):
        ok(k in dados["projeto"], f"backup contém '{k}'")
    arq = os.path.join(TMP, "ok.json"); open(arq, "w").write(bk)
    pg.goto(URL + "/coleta/inexistente42/resultado"); pg.wait_for_selector(".rec")
    pg.set_input_files("#rI", arq); pg.wait_for_selector(".grow", timeout=15000)
    ok("(importado)" in pg.evaluate("IE.P.nome") and pg.evaluate("IE.P.amostras.length") == 60, "cenário D: backup importado pela tela de recuperação")
    ok(pg.evaluate("JSON.stringify(IE.P.amostras.map(a=>[a.id,a.usar,a.valor_total]))") == json.dumps([[a["id"], a["usar"], a["valor_total"]] for a in dados["projeto"]["amostras"]], separators=(",", ":")), "amostras, seleções e valores idênticos ao original")
    ok(pg.evaluate("IE.P.variaveis.some(v=>v.nome==='Var teste')"), "variáveis preservadas no backup")
    n_antes = pg.evaluate("IE.indice().length")

    # arquivos inválidos
    def invalido(nome, conteudo, trecho):
        r = pg.evaluate("(t)=>IE.importarProjeto(t).then(()=>'ACEITO',e=>e.message)", conteudo)
        ok(r != "ACEITO" and trecho in r, f"backup inválido rejeitado — {nome}: {r[:70]}")
    invalido("JSON truncado", bk[:300], "JSON válido")
    invalido("formato alheio", json.dumps({"formato": "outro", "versao": 3, "projeto": {"amostras": []}}), "não parece")
    adulterado = json.loads(bk); adulterado["projeto"]["amostras"][0]["valor_total"] = 1; invalido("conteúdo adulterado", json.dumps(adulterado), "integridade")
    futuro = json.loads(bk); futuro["versao"] = 99; invalido("versão futura", json.dumps(futuro), "Versão")
    malf = json.loads(bk); malf["projeto"]["amostras"] = [1, 2]; invalido("amostras malformadas", json.dumps(malf), "malformadas")
    invalido("vazio", "", "vazio")
    invalido("volume excessivo", '{"a":"' + "x" * 51_000_000 + '"}', "maior que")
    poluido = bk.replace('"projeto": {', '"projeto": {"__proto__": {"polu": 1}, ', 1)
    r = pg.evaluate("(t)=>IE.backup.validar(t).then(()=>'ok',e=>e.message)", poluido)
    ok(pg.evaluate("({}).polu") is None, "chave __proto__ não contamina Object.prototype")
    ok(pg.evaluate("IE.indice().length") == n_antes, "nenhum projeto criado por arquivos inválidos")

    # ---------- 7. falha de armazenamento ----------
    pg.evaluate("(()=>{ window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = function(){ throw new DOMException('cheio','QuotaExceededError'); }; })()")
    pg.locator(".grow input[type=checkbox]").nth(2).click(); pg.wait_for_function("IE.estSalvar==='falha'", timeout=5000)
    ok("Falha ao salvar" in pg.inner_text("#saveSt") and "Falha ao salvar" in pg.inner_text("#bar"), "falha de gravação sinalizada (nunca 'salvo')")
    pg.evaluate("(()=>{ IDBObjectStore.prototype.put = window.__put; })()"); pg.locator(".grow input[type=checkbox]").nth(2).click(); pg.wait_for_function("IE.estSalvar==='salvo'", timeout=5000)
    ok(True, "salvamento retomado depois da falha")

    # ---------- 8. cache de fotografias ----------
    pg.evaluate("(async()=>{ for (let i=0;i<700;i++) await IEDB.fotoMarcar('https://x.test/f'+i+'.jpg','falha'); })()")
    n_cache = pg.evaluate("IEDB.fotosEmCache()"); ok(n_cache <= 500, f"cache de fotos limitado ({n_cache} ≤ 500)")
    projs = pg.evaluate("IEDB.resumo().then(r=>r.projetos)")
    pg.evaluate("IEDB.limparFotos()"); ok(pg.evaluate("IEDB.fotosEmCache()") == 0 and pg.evaluate("IEDB.resumo().then(r=>r.projetos)") == projs, "limpar cache não elimina projetos")

    # ---------- 9. volume e memória ----------
    print("\nvolume: amostras | JSON (MB) | gravar (ms) | abrir após recarga (ms) | heap (MB)")
    for N in (100, 500, 1000, 5000):
        pg.goto(URL + "/base"); pg.wait_for_selector(".grow")
        r = pg.evaluate("""async (N) => {
          const base = JSON.parse(IEDB.proj(IE.P.id)); const molde = base.amostras; const am = [];
          for (let i = 0; i < N; i++) { const a = JSON.parse(JSON.stringify(molde[i % molde.length])); a.id = i + 1; am.push(a); }
          base.amostras = am; base.id = 'vol' + N; base.nome = 'Volume ' + N; base.coleta_id = null;
          const s = JSON.stringify(base); const t0 = performance.now(); await IEDB.setProj(base.id, s); const grav = performance.now() - t0;
          const i = IE.indice(); i.unshift({ id: base.id, nome: base.nome, n: N, atualizado: base.atualizado }); await IEDB.setIdx(i);
          return { mb: s.length / 1e6, grav };
        }""", N)
        pg.goto(URL + "/base"); pg.wait_for_selector(".grow")
        r2 = pg.evaluate("""(N) => { const t0 = performance.now(); const ok = IE.abrir('vol' + N); const ab = performance.now() - t0; IE.render(); return { ok, ab, n: IE.P.amostras.length, heap: performance.memory.usedJSHeapSize / 1e6 }; }""", N)
        pg.wait_for_selector(".grow"); pg.wait_for_timeout(400)
        ok(r2["ok"] and r2["n"] == N, f"{N} amostras persistidas e reabertas")
        print(f"  {N:>5} | {r['mb']:.1f} | {r['grav']:.0f} | {r2['ab']:.0f} | {r2['heap']:.0f}")
    c.close()

shutil.rmtree(PERFIL, ignore_errors=True); shutil.rmtree(TMP, ignore_errors=True)
criticos = [e for e in erros if "Failed to load resource" not in e]
print("ERROS JS:", criticos)
print("RESULTADO:", "TUDO OK" if not falhas and not criticos else f"{len(falhas)} falha(s): {falhas}")
sys.exit(1 if falhas or criticos else 0)
