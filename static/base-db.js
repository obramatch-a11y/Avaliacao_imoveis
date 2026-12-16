/* Camada de persistência local (IndexedDB) — esquema 1.
   Armazenas:  proj {id, j (JSON do projeto), t}   kv {k, v}  (idx, banco, meta)   foto {u, s, t}  (cache descartável)
   Os projetos são mantidos também em memória (texto JSON) para que o restante do código continue síncrono;
   toda gravação só é dada como concluída depois da confirmação da transação (oncomplete).
   Se o IndexedDB não existir ou a migração falhar, o app continua em localStorage (modo "ls") sem perder nada. */
(function (w) {
  "use strict";
  var NOME = "ie2-db", VERSAO = 1, MEM = { proj: {}, idx: [], banco: {} }, ULT = {}, FOTO = {}, db = null, cadeia = Promise.resolve();
  var IEDB = w.IEDB = { modo: "nenhum", ESQUEMA: VERSAO, migracao: null, LIM: { projeto_mb: 40, fotos: 500, amostras: 20000, backup_mb: 50 } };

  function ls(k) { try { return w.localStorage.getItem(k); } catch (e) { return null; } }
  function lsJSON(k, d) { try { var v = ls(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function abreIDB() {
    return new Promise(function (res, rej) {
      if (!w.indexedDB) return rej(new Error("IndexedDB indisponível"));
      var r; try { r = w.indexedDB.open(NOME, VERSAO); } catch (e) { return rej(e); }
      r.onupgradeneeded = function () { var d = r.result;
        if (!d.objectStoreNames.contains("proj")) d.createObjectStore("proj", { keyPath: "id" });
        if (!d.objectStoreNames.contains("kv")) d.createObjectStore("kv", { keyPath: "k" });
        if (!d.objectStoreNames.contains("foto")) d.createObjectStore("foto", { keyPath: "u" }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; r.onblocked = function () { rej(new Error("banco bloqueado por outra aba")); };
    });
  }
  function tx(lojas, modo, fn) {
    return new Promise(function (res, rej) {
      var t, saida; try { t = db.transaction(lojas, modo); saida = fn(t); } catch (e) { return rej(e); }
      t.oncomplete = function () { res(saida); }; t.onerror = t.onabort = function () { rej(t.error || new Error("transação abortada")); };
    });
  }
  function todos(loja) { return new Promise(function (res, rej) { var r = db.transaction(loja).objectStore(loja).getAll(); r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; }); }
  function fila(fn) { var p = cadeia.then(fn); cadeia = p.catch(function () {}); return p; }
  function nAmostras(s) { try { var p = JSON.parse(s); return (p.amostras || []).length; } catch (e) { return -1; } }

  function migrar(meta) {
    var idxLS = lsJSON("ie2-index", []), ids = {}, falhas = [], novos = {}, chaves = [];
    idxLS.forEach(function (x) { if (x && x.id) ids[x.id] = 1; });
    try { for (var i = 0; i < w.localStorage.length; i++) { var k = w.localStorage.key(i); if (k && k.indexOf("ie2-proj-") === 0) ids[k.slice(9)] = 1; } } catch (e) {}
    Object.keys(ids).forEach(function (id) {
      var s = ls("ie2-proj-" + id); if (s == null) return;
      try { JSON.parse(s); } catch (e) { falhas.push(id); return; }
      if (!MEM.proj[id]) novos[id] = s; chaves.push("ie2-proj-" + id);
    });
    var bancoLS = lsJSON("ie2-banco", null), temBanco = bancoLS && typeof bancoLS === "object" && !Object.keys(MEM.banco).length;
    var idx = MEM.idx.slice(), tem = {}; idx.forEach(function (x) { tem[x.id] = 1; });
    idxLS.forEach(function (x) { if (x && x.id && !tem[x.id] && (novos[x.id] || MEM.proj[x.id])) { idx.push(x); tem[x.id] = 1; } });
    Object.keys(novos).forEach(function (id) { if (!tem[id]) { var p = JSON.parse(novos[id]); idx.push({ id: id, nome: p.nome, atualizado: p.atualizado, n: (p.amostras || []).length }); tem[id] = 1; } });
    var total = Object.keys(novos).length, amostras = 0; Object.keys(novos).forEach(function (id) { amostras += nAmostras(novos[id]); });
    return tx(["proj", "kv"], "readwrite", function (t) {
      Object.keys(novos).forEach(function (id) { t.objectStore("proj").put({ id: id, j: novos[id], t: Date.now() }); });
      t.objectStore("kv").put({ k: "idx", v: idx }); if (temBanco) t.objectStore("kv").put({ k: "banco", v: bancoLS });
    }).then(function () { return todos("proj"); }).then(function (lidos) {
      var por = {}; lidos.forEach(function (r) { por[r.id] = r.j; });
      var ok = Object.keys(novos).every(function (id) { return por[id] === novos[id]; });   // integridade: texto idêntico ao original
      if (!ok) throw new Error("conferência da migração falhou");
      Object.keys(novos).forEach(function (id) { MEM.proj[id] = novos[id]; ULT[id] = novos[id]; }); MEM.idx = idx; if (temBanco) MEM.banco = bancoLS;
      return tx(["kv"], "readwrite", function (t) { t.objectStore("kv").put({ k: "meta", v: { esquema: VERSAO, migrado: true, t: new Date().toISOString(), projetos: total, amostras: amostras, ignorados: falhas } }); });
    }).then(function () {      // só agora, com a cópia conferida, o legado é removido
      chaves.forEach(function (k) { try { w.localStorage.removeItem(k); } catch (e) {} }); try { w.localStorage.removeItem("ie2-index"); if (temBanco) w.localStorage.removeItem("ie2-banco"); } catch (e) {}
      IEDB.migracao = { ok: true, projetos: total, amostras: amostras, ignorados: falhas };
    });
  }

  function modoLS() {
    IEDB.modo = "ls"; MEM.idx = lsJSON("ie2-index", []); MEM.banco = lsJSON("ie2-banco", {});
    MEM.idx.forEach(function (x) { var s = ls("ie2-proj-" + x.id); if (s != null) { MEM.proj[x.id] = s; ULT[x.id] = s; } });
  }

  IEDB.abrir = function (owner) {
    if (owner) NOME = "ie2-conta-" + owner;
    return abreIDB().then(function (d) {
      db = d; db.onversionchange = function () { db.close(); };
      return Promise.all([todos("proj"), todos("kv"), todos("foto")]);
    }).then(function (r) {
      r[0].forEach(function (x) { MEM.proj[x.id] = x.j; ULT[x.id] = x.j; });
      var kv = {}; r[1].forEach(function (x) { kv[x.k] = x.v; });
      MEM.idx = kv.idx || []; MEM.banco = kv.banco || {}; r[2].forEach(function (x) { FOTO[x.u] = x; });
      IEDB.modo = "idb"; IEDB.meta = kv.meta || null;
      if (owner || (kv.meta && kv.meta.migrado)) return;
      return migrar(kv.meta).catch(function (e) {                 // migração falhou: nada é apagado; segue em localStorage
        IEDB.migracao = { ok: false, erro: String(e && e.message || e) }; MEM = { proj: {}, idx: [], banco: {} }; ULT = {}; modoLS();
      });
    }).catch(function (e) { IEDB.erroAbrir = String(e && e.message || e); if (!owner && IEDB.modo === "nenhum") { modoLS(); try { w.localStorage.setItem("ie2-t", "1"); w.localStorage.removeItem("ie2-t"); } catch (x) { IEDB.modo = "nenhum"; } } });
  };

  IEDB.concluir = () => cadeia;
  IEDB.receber = function (p, snapshot, anterior) {
    const item = {id:p.id, nome:p.nome, atualizado:p.atualizado, arquivado:p.arquivado,
      n:p.amostras.length, coleta_id:p.coleta_id, cidade:p.params_originais?.cidade || ""};
    return fila(async function () {
      if (IEDB.proj(p.id) !== anterior) throw Error("Edição local em andamento");
      const lista = [item, ...MEM.idx.filter(x => x.id !== p.id)];
      await tx(["proj","kv"], "readwrite", function (t) {
        const loja = t.objectStore("proj");
        const consulta = loja.get(p.id);
        consulta.onsuccess = () => {
          if ((consulta.result?.j ?? null) !== anterior || IEDB.proj(p.id) !== anterior) return t.abort();
          loja.put({id:p.id,j:snapshot,t:Date.now()});
          t.objectStore("kv").put({k:"idx",v:lista});
        };
      });
      if (IEDB.proj(p.id) !== anterior) throw Error("Nova edição local");
      MEM.proj[p.id] = ULT[p.id] = snapshot;
      MEM.idx = [item,...MEM.idx.filter(x => x.id !== p.id)];
    });
  };
  /* ---- leitura (síncrona, a partir da memória) ---- */
  IEDB.proj = function (id) { return MEM.proj[id] == null ? null : MEM.proj[id]; };
  IEDB.idx = function () { return JSON.parse(JSON.stringify(MEM.idx)); };
  IEDB.banco = function () { return JSON.parse(JSON.stringify(MEM.banco)); };

  /* ---- gravação (promessa resolvida só após confirmação) ---- */
  function gravaKV(k, v) {
    if (IEDB.modo === "idb") return fila(function () { return tx(["kv"], "readwrite", function (t) { t.objectStore("kv").put({ k: k, v: v }); }); });
    if (IEDB.modo === "ls") try { w.localStorage.setItem(k === "idx" ? "ie2-index" : "ie2-" + k, JSON.stringify(v)); return Promise.resolve(); } catch (e) { return Promise.reject(e); }
    return Promise.reject(new Error("Armazenamento indisponível"));
  }
  IEDB.setIdx = function (l) { MEM.idx = l; return gravaKV("idx", l); };
  IEDB.setBanco = function (b) { MEM.banco = b; return gravaKV("banco", b); };
  IEDB.setProj = function (id, s) {
    if (s.length > IEDB.LIM.projeto_mb * 1e6) return Promise.reject(new Error("Projeto maior que " + IEDB.LIM.projeto_mb + " MB."));
    MEM.proj[id] = s; if (IEDB.modo === "ls" && ULT[id] === s) return Promise.resolve("igual");   // evita regravação redundante
    if (IEDB.modo === "idb") return fila(function () { return tx(["proj"], "readwrite", function (t) { t.objectStore("proj").put({ id: id, j: s, t: Date.now() }); }); }).then(function () { ULT[id] = s; return "ok"; });
    if (IEDB.modo === "ls") try { w.localStorage.setItem("ie2-proj-" + id, s); ULT[id] = s; return Promise.resolve("ok"); } catch (e) { return Promise.reject(e); }
    return Promise.reject(new Error("Armazenamento indisponível"));
  };
  IEDB.delProj = function (id) {
    delete MEM.proj[id]; delete ULT[id];
    if (IEDB.modo === "idb") return fila(function () { return tx(["proj"], "readwrite", function (t) { t.objectStore("proj").delete(id); }); });
    try { w.localStorage.removeItem("ie2-proj-" + id); } catch (e) {} return Promise.resolve();
  };

  /* ---- cache descartável de fotografias (apenas estado/URL; nunca os dados da avaliação) ---- */
  IEDB.fotoEstado = function (u) { var r = FOTO[u]; if (!r) return null; if (r.s === "falha" && Date.now() - r.t > 6 * 3600e3) return null; return r.s; };   // falha vale por 6 h: depois a foto é tentada de novo
  IEDB.fotoMarcar = function (u, s) {
    if (IEDB.modo !== "idb" || !u) return Promise.resolve(); var r = { u: u, s: s, t: Date.now() }; FOTO[u] = r;
    var ks = Object.keys(FOTO), sobra = ks.length - IEDB.LIM.fotos, velhos = [];
    if (sobra > 0) { velhos = ks.sort(function (a, b) { return FOTO[a].t - FOTO[b].t; }).slice(0, sobra); velhos.forEach(function (k) { delete FOTO[k]; }); }
    return fila(function () { return tx(["foto"], "readwrite", function (t) { t.objectStore("foto").put(r); velhos.forEach(function (k) { t.objectStore("foto").delete(k); }); }); }).catch(function () {});
  };
  IEDB.fotosEmCache = function () { return Object.keys(FOTO).length; };
  IEDB.limparFotos = function () { FOTO = {}; if (IEDB.modo !== "idb") return Promise.resolve(); return fila(function () { return tx(["foto"], "readwrite", function (t) { t.objectStore("foto").clear(); }); }); };

  IEDB.resumo = function () {
    var ids = Object.keys(MEM.proj), bytes = 0, am = 0; ids.forEach(function (id) { bytes += MEM.proj[id].length; am += nAmostras(MEM.proj[id]); });
    var out = { modo: IEDB.modo, projetos: ids.length, amostras: am, bytes: bytes, fotos: IEDB.fotosEmCache(), migracao: IEDB.migracao || (IEDB.meta ? { ok: !!IEDB.meta.migrado, projetos: IEDB.meta.projetos, amostras: IEDB.meta.amostras } : null) };
    var est = w.navigator && w.navigator.storage && w.navigator.storage.estimate ? w.navigator.storage.estimate() : Promise.resolve({});
    return est.then(function (e) { out.uso = e.usage; out.cota = e.quota; return out; }, function () { return out; });
  };
})(window);
