/* V8 — Fotografias do imóvel avaliando, 100% offline.
   Armazenamento: banco IndexedDB próprio "ie2-fotos" (não altera o esquema do banco de projetos "ie2-db").
   Os arquivos (Blob) ficam lá; os metadados (legenda, categoria, ordem, seleção) ficam no projeto (A.fotos_v8).
   Nenhuma fotografia é enviada a qualquer serviço externo. */
(function (root) {
  "use strict";
  var CATEGORIAS = ["Fachada", "Interior", "Área comum", "Entorno e via", "Anomalia ou patologia", "Documento", "Outra"];
  var MAX_LADO = 1600, MAX_MINI = 240, MAX_ARQ_MB = 25, MAX_FOTOS = 60;

  /* ---- funções puras (testadas em Node) ---- */
  function escala(w, h, max) { var m = Math.max(w, h); if (!(m > max)) return { w: w, h: h }; var f = max / m; return { w: Math.max(1, Math.round(w * f)), h: Math.max(1, Math.round(h * f)) }; }
  function ordenar(l) { return (l || []).slice().sort(function (a, b) { return (a.ordem || 0) - (b.ordem || 0); }); }
  function mover(lista, id, dir) {
    var o = ordenar(lista), i = o.findIndex(function (x) { return x.id === id; }), j = i + dir;
    if (i < 0 || j < 0 || j >= o.length) return lista;
    var t = o[i]; o[i] = o[j]; o[j] = t; o.forEach(function (x, k) { x.ordem = k + 1; }); return o;
  }
  function selecionadas(l) { return ordenar(l).filter(function (x) { return x.relatorio !== false; }); }
  function kb(n) { return n >= 1048576 ? (n / 1048576).toFixed(1).replace(".", ",") + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; }
  function uid() { return "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function validaDataUrl(s) { return typeof s === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(s) && s.length < 4e6; }
  var API = { CATEGORIAS: CATEGORIAS, escala: escala, ordenar: ordenar, mover: mover, selecionadas: selecionadas, kb: kb, validaDataUrl: validaDataUrl, MAX_FOTOS: MAX_FOTOS };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; }
  if (typeof window === "undefined") return;
  root.FotosV8 = API;

  /* ---- armazenamento ---- */
  var dbP = null;
  function abre() {
    if (dbP) return dbP;
    dbP = new Promise(function (res, rej) {
      if (!window.indexedDB) return rej(new Error("IndexedDB indisponível"));
      var r = indexedDB.open("ie2-fotos", 1);
      r.onupgradeneeded = function () { var d = r.result; if (!d.objectStoreNames.contains("f")) d.createObjectStore("f", { keyPath: "id" }); };
      r.onsuccess = function () { r.result.onversionchange = function () { r.result.close(); dbP = null; }; res(r.result); };
      r.onerror = function () { dbP = null; rej(r.error || new Error("Falha ao abrir o armazenamento de fotos")); };
    });
    return dbP;
  }
  function tx(modo, fn) { return abre().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction("f", modo), s = t.objectStore("f"), out = fn(s); t.oncomplete = function () { res(out && out.result !== undefined ? out.result : undefined); }; t.onerror = t.onabort = function () { rej(t.error || new Error("Falha de gravação")); }; }); }); }
  var Arm = {
    pôr: function (reg) { return tx("readwrite", function (s) { return s.put(reg); }); },
    ler: function (id) { return tx("readonly", function (s) { return s.get(id); }); },
    del: function (id) { return tx("readwrite", function (s) { return s.delete(id); }); },
    todos: function () { return tx("readonly", function (s) { return s.getAll(); }); }
  };
  API.Arm = Arm;

  /* ---- processamento de imagem ---- */
  function decodifica(file) {
    if (window.createImageBitmap) return createImageBitmap(file, { imageOrientation: "from-image" }).catch(function () { return viaImg(file); });
    return viaImg(file);
  }
  function viaImg(file) { return new Promise(function (res, rej) { var u = URL.createObjectURL(file), im = new Image(); im.onload = function () { URL.revokeObjectURL(u); res(im); }; im.onerror = function () { URL.revokeObjectURL(u); rej(new Error("não é uma imagem válida")); }; im.src = u; }); }
  function paraBlob(img, max, q) {
    var w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, e = escala(w, h, max), c = document.createElement("canvas");
    c.width = e.w; c.height = e.h; var g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, e.w, e.h); g.drawImage(img, 0, 0, e.w, e.h);
    return new Promise(function (res, rej) { c.toBlob(function (b) { b ? res({ blob: b, w: e.w, h: e.h }) : rej(new Error("falha ao comprimir")); }, "image/jpeg", q); });
  }
  API.processar = function (file, manterOriginal) {
    if (!/^image\//.test(file.type || "") && !/\.(jpe?g|png|webp|heic|heif|gif|bmp)$/i.test(file.name || "")) return Promise.reject(new Error("Formato não aceito (use JPG, PNG ou WebP)."));
    if (file.size > MAX_ARQ_MB * 1048576) return Promise.reject(new Error("Arquivo maior que " + MAX_ARQ_MB + " MB."));
    return decodifica(file).then(function (img) {
      return paraBlob(img, MAX_LADO, 0.82).then(function (o) { return paraBlob(img, MAX_MINI, 0.7).then(function (m) {
        if (img.close) img.close();
        return { otim: o.blob, thumb: m.blob, orig: manterOriginal ? file : null, w: o.w, h: o.h, bytes_orig: file.size, bytes_otim: o.blob.size };
      }); });
    }).catch(function (e) { throw new Error((file.name || "arquivo") + ": " + (e && e.message === "não é uma imagem válida" ? e.message : "não foi possível ler esta imagem (" + (e && e.message || "erro") + ")")); });
  };
  function blobParaDataUrl(b) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = function () { rej(r.error); }; r.readAsDataURL(b); }); }
  function dataUrlParaBlob(s) { var i = s.indexOf(","), bin = atob(s.slice(i + 1)), a = new Uint8Array(bin.length); for (var k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k); return new Blob([a], { type: "image/jpeg" }); }

  /* ---- API usada pelo relatório, backup e importação ---- */
  function lista() { var P = window.IE && IE.P; return (P && P.avaliando && P.avaliando.fotos_v8) || []; }
  API.dataUrls = function (apenasSelecionadas) {
    var l = apenasSelecionadas ? selecionadas(lista()) : ordenar(lista());
    return Promise.all(l.map(function (m) { return Arm.ler(m.id).then(function (r) { return r && r.otim ? blobParaDataUrl(r.otim).then(function (u) { return { meta: m, url: u }; }) : null; }).catch(function () { return null; }); })).then(function (x) { return x.filter(Boolean); });
  };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  if (window.IE) {
    IE.fotosAvaliandoHtml = function () {
      return API.dataUrls(true).then(function (fs) {
        if (!fs.length) return "";
        return '<h2>Fotografias do imóvel avaliando</h2><div class="galeria">' + fs.map(function (f, i) { return "<figure><img alt=\"" + esc(f.meta.legenda || "Fotografia " + (i + 1)) + "\" src=\"" + f.url + "\"><figcaption>Foto " + (i + 1) + " — " + esc(f.meta.categoria || "") + (f.meta.legenda ? ": " + esc(f.meta.legenda) : "") + "</figcaption></figure>"; }).join("") + "</div>";
      });
    };
    /* backup: fotos otimizadas viajam como anexo próprio, com soma de verificação (os originais não entram) */
    var gerar0 = IE.backup.gerar;
    IE.backup.gerar = function () {
      return gerar0.call(IE.backup).then(function (txt) {
        var l = ordenar(lista()); if (!l.length) return txt;
        return API.dataUrls(false).then(function (fs) {
          var tot = 0, itens = []; fs.forEach(function (f) { tot += f.url.length; if (tot < 30e6) itens.push({ id: f.meta.id, url: f.url }); });
          if (!itens.length) return txt;
          return IE.backup.sha(JSON.stringify(itens)).then(function (s) { var o = JSON.parse(txt); o.anexos = o.anexos || {}; o.anexos.fotos_avaliando = { versao: 1, sha256: s, omitidas: fs.length - itens.length, itens: itens }; return JSON.stringify(o, null, 1); });
        }).catch(function () { return txt; });
      });
    };
    IE.fotosRemoverProjeto = function (id) { Arm.todos().then(function (rs) { return Promise.all(rs.filter(function (r) { return r.proj === id; }).map(function (r) { return Arm.del(r.id); })); }).catch(function () {}); };
    /* importação: gera novos ids (um projeto importado nunca compartilha arquivos com o original) */
    IE.fotosImportar = function (p, anexo) {
      var A = p.avaliando, ms = A && Array.isArray(A.fotos_v8) ? A.fotos_v8 : null; if (!ms) return Promise.resolve(null);
      var mapa = {}, itens = anexo && Array.isArray(anexo.itens) && anexo.itens.length <= 200 ? anexo.itens : [];
      return (itens.length ? IE.backup.sha(JSON.stringify(itens)) : Promise.resolve("")).then(function (s) {
        var ok = itens.length && s && anexo.sha256 === s;
        var novos = [];
        ms.forEach(function (m) { var antigo = m.id, it = ok && itens.filter(function (x) { return x.id === antigo; })[0]; m.id = uid(); m.orig_removido = true; if (it && validaDataUrl(it.url)) { var b = dataUrlParaBlob(it.url); novos.push({ id: m.id, proj: p.id, otim: b, thumb: b, orig: null }); } else m.sem_arquivo = true; });
        return Promise.all(novos.map(function (r) { return Arm.pôr(r); })).then(function () { return { restauradas: novos.length, total: ms.length, integridade: ok ? "ok" : (itens.length ? "divergente" : "ausente") }; });
      }).catch(function () { ms.forEach(function (m) { m.sem_arquivo = true; }); return null; });
    };
  }

  /* ---- interface (seção dentro de #avaliando) ---- */
  API.montar = function (el, A, salvar, registrar, toast) {
    var urls = {};
    function limpaUrls() { Object.keys(urls).forEach(function (k) { URL.revokeObjectURL(urls[k]); }); urls = {}; }
    function ms() { return (A.fotos_v8 = A.fotos_v8 || []); }
    function msg(t, erro) { var s = el.querySelector(".fv-msg"); if (s) { s.textContent = t || ""; s.className = "fv-msg note" + (erro ? " bad" : ""); } }
    function desenha() {
      limpaUrls();
      var l = ordenar(ms()), total = l.reduce(function (a, m) { return a + (m.bytes_otim || 0); }, 0);
      el.innerHTML = '<div class="fv-bar"><label class="f">Adicionar fotografias<input type="file" id="fvArq" accept="image/*" multiple aria-label="Adicionar fotografias do imóvel"></label>' +
        '<label class="fv-ck"><input type="checkbox" id="fvOrig"> Guardar também o arquivo original (ocupa mais espaço)</label></div>' +
        '<p class="note">As fotografias ficam neste navegador, sem envio a serviços externos. Cada imagem é reduzida (até ' + MAX_LADO + ' px) e orientada corretamente.' + (l.length ? " " + l.length + " foto(s), " + kb(total) + " otimizadas." : "") + '</p><p class="fv-msg note" role="status" aria-live="polite"></p>' +
        (l.length ? '<ul class="fv-lista">' + l.map(function (m, i) {
          return '<li class="fv-item" data-id="' + esc(m.id) + '"><img class="fv-mini" alt="' + esc(m.legenda || "Fotografia " + (i + 1)) + '" data-mini="' + esc(m.id) + '" width="120" height="90">' +
            '<div class="fv-campos"><label class="f">Legenda<input data-c="legenda" maxlength="200" value="' + esc(m.legenda || "") + '"></label>' +
            '<label class="f">Categoria<select data-c="categoria">' + CATEGORIAS.map(function (c) { return "<option" + (m.categoria === c ? " selected" : "") + ">" + c + "</option>"; }).join("") + "</select></label>" +
            '<label class="fv-ck"><input type="checkbox" data-c="relatorio"' + (m.relatorio !== false ? " checked" : "") + "> Incluir no relatório</label>" +
            '<p class="note">' + (m.sem_arquivo ? "Arquivo não encontrado neste navegador (restaure o backup que contém as fotos). " : "") + (m.bytes_orig ? "Original " + kb(m.bytes_orig) + " → otimizada " + kb(m.bytes_otim) + (m.w ? " (" + m.w + "×" + m.h + " px)" : "") + (m.tem_orig ? " · original guardado" : "") : "") + '</p></div>' +
            '<div class="fv-acoes"><button type="button" class="btn sm" data-a="sobe" aria-label="Mover foto ' + (i + 1) + ' para cima"' + (i === 0 ? " disabled" : "") + '>↑</button><button type="button" class="btn sm" data-a="desce" aria-label="Mover foto ' + (i + 1) + ' para baixo"' + (i === l.length - 1 ? " disabled" : "") + '>↓</button><button type="button" class="btn sm" data-a="del" aria-label="Excluir foto ' + (i + 1) + '">Excluir</button></div></li>';
        }).join("") + "</ul>" : '<p class="note">Nenhuma fotografia ainda. Use o botão acima para adicionar imagens da vistoria.</p>');
      l.forEach(function (m) { Arm.ler(m.id).then(function (r) { var im = el.querySelector('img[data-mini="' + m.id + '"]'); if (r && im) { urls[m.id] = URL.createObjectURL(r.thumb || r.otim); im.src = urls[m.id]; } }).catch(function () {}); });
    }
    el.addEventListener("change", function (e) {
      var t = e.target;
      if (t.id === "fvArq") {
        var arqs = Array.prototype.slice.call(t.files || []), manter = el.querySelector("#fvOrig").checked; t.value = "";
        if (!arqs.length) return;
        if (ms().length + arqs.length > MAX_FOTOS) return msg("Limite de " + MAX_FOTOS + " fotografias por projeto.", true);
        var ok = 0, falhas = [];
        msg("Processando " + arqs.length + " imagem(ns)…");
        arqs.reduce(function (p, f) { return p.then(function () { return API.processar(f, manter).then(function (r) {
          var id = uid(), reg = { id: id, proj: (window.IE && IE.P && IE.P.id) || "", otim: r.otim, thumb: r.thumb, orig: r.orig };
          return Arm.pôr(reg).then(function () { ms().push({ id: id, nome: f.name, legenda: "", categoria: CATEGORIAS[0], ordem: ms().length + 1, relatorio: true, w: r.w, h: r.h, bytes_orig: r.bytes_orig, bytes_otim: r.bytes_otim, tem_orig: !!r.orig, criado: new Date().toISOString() }); ok++; });
        }).catch(function (er) { falhas.push(er.message || String(er)); }); }); }, Promise.resolve()).then(function () {
          if (ok) { registrar("fotos_v8"); salvar(); } desenha();
          msg((ok ? ok + " fotografia(s) adicionada(s). " : "") + (falhas.length ? "Não adicionadas: " + falhas.join("; ") : ""), !!falhas.length);
        });
        return;
      }
      var li = t.closest(".fv-item"); if (!li || !t.dataset.c) return;
      var m = ms().filter(function (x) { return x.id === li.dataset.id; })[0]; if (!m) return;
      m[t.dataset.c] = t.type === "checkbox" ? t.checked : t.value; registrar("fotos_v8"); salvar();
    });
    el.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-a]"); if (!b) return; var li = b.closest(".fv-item"), id = li.dataset.id, a = b.dataset.a;
      if (a === "del") {
        if (!confirm("Excluir esta fotografia deste projeto? O arquivo guardado no navegador será apagado e isso não pode ser desfeito.")) return;
        Arm.del(id).catch(function () {}).then(function () { A.fotos_v8 = ms().filter(function (x) { return x.id !== id; }); ordenar(A.fotos_v8).forEach(function (x, k) { x.ordem = k + 1; }); registrar("fotos_v8"); salvar(); desenha(); msg("Fotografia excluída."); });
      } else { A.fotos_v8 = mover(ms(), id, a === "sobe" ? -1 : 1); registrar("fotos_v8"); salvar(); desenha(); var nb = el.querySelector('.fv-item[data-id="' + id + '"] button[data-a="' + a + '"]'); if (nb && !nb.disabled) nb.focus(); }
    });
    desenha();
  };
})(typeof window !== "undefined" ? window : globalThis);
