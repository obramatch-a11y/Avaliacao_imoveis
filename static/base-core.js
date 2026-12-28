/* Base amostral — núcleo: utilidades, projeto (local-first), estados, variáveis, histórico, roteador. */
window.IE = window.IE || {};
(function (IE) {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var nf0 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
  var nf2 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
  var nf4 = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 4 });
  function num(v) { if (v === null || v === undefined || v === "" || typeof v === "boolean") return v === true ? 1 : v === false ? 0 : null; var n = typeof v === "number" ? v : parseNum(v); return n == null || isNaN(n) ? null : n; }
  function parseNum(s) {
    if (typeof s === "number") return s; s = String(s == null ? "" : s).trim().replace(/[R$\s%m²]/g, ""); if (!s) return null;
    if (s.indexOf(",") >= 0) s = s.replace(/\./g, "").replace(",", "."); else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, "");
    var n = Number(s); return isNaN(n) ? null : n;
  }
  var uid = function () { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); };
  function toast(msg, err) { var t = $("#toast"); t.textContent = msg; t.className = "toast on" + (err ? " err" : ""); clearTimeout(toast._t); toast._t = setTimeout(function () { t.className = "toast"; }, err ? 5000 : 2200); }
  function agora() { return new Date().toISOString(); }
  function hhmm(iso) { var d = iso ? new Date(iso) : new Date(); return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }); }
  function dataBR(iso) { return new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }); }
  IE.u = { $: $, $$: $$, esc: esc, nf0: nf0, nf2: nf2, nf4: nf4, num: num, parseNum: parseNum, uid: uid, toast: toast, agora: agora, hhmm: hhmm, dataBR: dataBR };

  /* ------------------------------ colunas padrão da base ------------------------------ */
  // tipo: num | text | cat | bool | link | foto | estado ; grupo para o seletor de colunas
  IE.COLS = [
    { k: "_usar", label: "Usar", tipo: "usar", w: 46, fixa: true, grupo: "Controle" },
    { k: "id", label: "ID", tipo: "num", w: 52, grupo: "Identificação", fixa: true },
    { k: "foto", label: "Foto", tipo: "foto", w: 96, grupo: "Identificação", fixa: true },
    { k: "estado", label: "Estado da análise", tipo: "estado", w: 200, grupo: "Qualificação" },
    { k: "fonte", label: "Fonte", tipo: "cat", w: 110, grupo: "Origem" },
    { k: "url", label: "Link original", tipo: "link", w: 90, grupo: "Origem" },
    { k: "data_coleta", label: "Data da coleta", tipo: "text", w: 100, grupo: "Origem" },
    { k: "tipo", label: "Tipo de imóvel", tipo: "cat", w: 100, grupo: "Imóvel" },
    { k: "natureza", label: "Situação", tipo: "cat", w: 144, grupo: "Imóvel", editavel: true },
    { k: "uf", label: "UF", tipo: "cat", w: 44, grupo: "Localização" },
    { k: "cidade", label: "Cidade", tipo: "cat", w: 120, grupo: "Localização" },
    { k: "bairro", label: "Bairro", tipo: "cat", w: 130, grupo: "Localização", editavel: true },
    { k: "endereco", label: "Endereço", tipo: "text", w: 180, grupo: "Localização", editavel: true },
    { k: "latitude", label: "Latitude", tipo: "num", w: 90, grupo: "Localização", editavel: true, dec: 6 },
    { k: "longitude", label: "Longitude", tipo: "num", w: 90, grupo: "Localização", editavel: true, dec: 6 },
    { k: "area_privativa", label: "Área privativa (m²)", tipo: "num", w: 100, grupo: "Áreas", editavel: true, dec: 2 },
    { k: "area_construida", label: "Área construída (m²)", tipo: "num", w: 106, grupo: "Áreas", editavel: true, dec: 2 },
    { k: "area_territorial", label: "Área do terreno (m²)", tipo: "num", w: 106, grupo: "Áreas", editavel: true, dec: 2 },
    { k: "valor_total", label: "Preço total (R$)", tipo: "num", w: 106, grupo: "Valores", editavel: true, dec: 0, forte: true },
    { k: "valor_unitario", label: "Preço unitário (R$/m²)", tipo: "num", w: 150, grupo: "Valores", calc: true, dec: 0 },
    { k: "quartos", label: "Quartos", tipo: "num", w: 64, grupo: "Características", editavel: true, dec: 0 },
    { k: "suites", label: "Suítes", tipo: "num", w: 58, grupo: "Características", editavel: true, dec: 0 },
    { k: "banheiros", label: "Banheiros", tipo: "num", w: 70, grupo: "Características", editavel: true, dec: 0 },
    { k: "vagas", label: "Vagas", tipo: "num", w: 56, grupo: "Características", editavel: true, dec: 0 },
    { k: "andar", label: "Andar", tipo: "num", w: 56, grupo: "Características", editavel: true, dec: 0 },
    { k: "idade", label: "Idade (anos)", tipo: "num", w: 80, grupo: "Características", editavel: true, dec: 0 },
    { k: "padrao", label: "Padrão construtivo", tipo: "cat", w: 110, grupo: "Características", editavel: true },
    { k: "conservacao", label: "Conservação", tipo: "cat", w: 100, grupo: "Características", editavel: true },
    { k: "elevador", label: "Elevador", tipo: "bool", w: 70, grupo: "Características", editavel: true },
    { k: "piscina", label: "Piscina", tipo: "bool", w: 62, grupo: "Características", editavel: true },
    { k: "varanda", label: "Varanda", tipo: "bool", w: 68, grupo: "Características", editavel: true },
    { k: "vista_mar", label: "Vista para o mar", tipo: "bool", w: 90, grupo: "Características", editavel: true },
    { k: "churrasqueira", label: "Churrasqueira", tipo: "bool", w: 90, grupo: "Características", editavel: true },
    { k: "portaria_24h", label: "Portaria 24h", tipo: "bool", w: 84, grupo: "Características", editavel: true },
    { k: "condominio", label: "Condomínio (R$)", tipo: "num", w: 100, grupo: "Valores", editavel: true, dec: 0 },
    { k: "iptu", label: "IPTU (R$)", tipo: "num", w: 80, grupo: "Valores", editavel: true, dec: 0 },
    { k: "distancias", label: "Distâncias relevantes", tipo: "text", w: 150, grupo: "Localização", editavel: true },
    { k: "obs", label: "Observações técnicas", tipo: "text", w: 200, grupo: "Qualificação", editavel: true },
    { k: "titulo", label: "Descrição original", tipo: "text", w: 220, grupo: "Origem" }
  ];
  IE.COLS_ANTIGO = ["_usar", "id", "foto", "estado", "fonte", "bairro", "area_privativa", "valor_total", "valor_unitario", "quartos", "banheiros", "vagas", "url"];
  IE.COLS_PADRAO = ["_usar", "id", "natureza", "foto", "bairro", "area_privativa", "valor_total", "valor_unitario", "quartos", "banheiros", "vagas", "estado", "fonte", "url"];
  IE.COLS_MAP = {}; IE.COLS.forEach(function (c) { IE.COLS_MAP[c.k] = c; });
  IE.ESTADOS = ["Coletado", "Compatível com os filtros", "Incompleto", "Suspeito", "Possível duplicidade", "Em revisão", "Selecionado", "Validado pelo avaliador", "Excluído da análise"];
  IE.ESTADO_CLASSE = { "Coletado": "", "Compatível com os filtros": "ok", "Incompleto": "warn", "Suspeito": "bad", "Possível duplicidade": "warn", "Em revisão": "info", "Selecionado": "ok", "Validado pelo avaliador": "ok", "Excluído da análise": "bad" };
  IE.MANUAIS = ["Em revisão", "Selecionado", "Validado pelo avaliador", "Excluído da análise"];
  IE.NIVEIS_DENS = ["compacto", "confortavel", "fotografico"];

  /* ------------------------------ projeto (local-first) ------------------------------ */
  var P = IE.P = null; // projeto aberto
  var K_IDX = "ie2-index", K_PROJ = "ie2-proj-", K_PREF = "ie2-prefs", K_BANCO = "ie2-banco";
  function lerJSON(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  IE.prefs = lerJSON(K_PREF, {});
  IE.savePrefs = function () { try { localStorage.setItem(K_PREF, JSON.stringify(IE.prefs)); } catch (e) {} };
  IE.indice = function () { return IEDB.idx(); };
  function gravaIndice(l) { IEDB.setIdx(l).catch(function () {}); }
  function lerProj(id) { var t = IEDB.proj(id); if (t == null) return null; try { return JSON.parse(t); } catch (e) { return null; } }
  function gravaProj(p) {
    return IEDB.setProj(p.id, JSON.stringify(p)).then(() => IE.sync?.agendar(p.id));
  }

  IE.novoProjeto = function (nome, extra) {
    var p = Object.assign({
      v: 2, id: uid(), nome: nome || "Novo projeto", contratante: "", finalidade_trabalho: "", data_ref: new Date().toISOString().slice(0, 10), observacoes: "",
      criado: agora(), atualizado: agora(), arquivado: false, coleta_id: null, params_originais: null, meta: null,
      avaliando: { endereco: "", latitude: "", longitude: "", tipologia: "", area_privativa: "", area_construida: "", area_territorial: "", padrao: "", conservacao: "", idade: "", caracteristicas: "", quartos: "", suites: "", banheiros: "", vagas: "", andar: "", extras: {} },
      amostras: [], variaveis: IE.variaveisPadrao(), colunas: IE.COLS_PADRAO.slice(), larguras: {}, ordem: null, ordenacao: null, filtros: {}, visoes: {}, densidade: "confortavel", fixas: 2,
      matrizes: [], modelo_cfg: { nivel: 0.80 }, colecoes: {}, historico_projeto: [{ t: agora(), tipo: "criacao", nota: "Projeto criado" }]
    }, extra || {});
    return p;
  };
  IE.variaveisPadrao = function () {
    function v(nome, campo, tipo, papel, un, desc) { return { nome: nome, tecnico: campo, campo: campo, descricao: desc || "", unidade: un || "", tipo: tipo, papel: papel, origem: "coleta", regra: "", codificacao: tipo === "nominal" ? "indicadoras" : "nenhuma", transformacao: "nenhuma", ausentes: "excluir", validacao: "", referencia: "", mapa: null, justificativa: "" }; }
    return [
      v("Situação", "natureza", "nominal", "ignorar", "", "Oferta ou venda efetiva"),
      v("Preço unitário", "valor_unitario", "continua", "dependente", "R$/m²", "Preço total / área privativa (derivado)"),
      v("Preço total", "valor_total", "continua", "ignorar", "R$", "Preço de oferta"),
      v("Área privativa", "area_privativa", "continua", "independente", "m²"), v("Área construída", "area_construida", "continua", "ignorar", "m²"), v("Área do terreno", "area_territorial", "continua", "ignorar", "m²"), v("Quartos", "quartos", "discreta", "ignorar", "un"),
      v("Banheiros", "banheiros", "discreta", "ignorar", "un"), v("Vagas", "vagas", "discreta", "ignorar", "un"), v("Suítes", "suites", "discreta", "ignorar", "un"),
      v("Andar", "andar", "discreta", "ignorar", "un"), v("Idade", "idade", "continua", "ignorar", "anos"), v("Bairro", "bairro", "nominal", "ignorar", ""),
      v("Padrão construtivo", "padrao", "nominal", "ignorar", ""), v("Estado de conservação", "conservacao", "nominal", "ignorar", ""), v("Elevador", "elevador", "dicotomica", "ignorar", "0/1"), v("Piscina", "piscina", "dicotomica", "ignorar", "0/1"),
      v("Varanda", "varanda", "dicotomica", "ignorar", "0/1"), v("Vista para o mar", "vista_mar", "dicotomica", "ignorar", "0/1"), v("Condomínio", "condominio", "continua", "ignorar", "R$"), v("IPTU", "iptu", "continua", "ignorar", "R$")
    ];
  };
  IE.abrir = function (id) {
    flushSave();
    var p = lerProj(id); if (!p) return false;
    IE.ultimoModelo = null;
    if (!p.variaveis) p.variaveis = IE.variaveisPadrao();
    if(!Array.isArray(p.colunas))p.colunas=IE.COLS_PADRAO.slice();
    if (!p.variaveis.some(x=>x.campo==="natureza")) {
      p.variaveis.unshift(IE.variaveisPadrao().find(x=>x.campo==="natureza"));
      if(!p.colunas.includes("natureza")) p.colunas.splice(2,0,"natureza");
    }
    /* projetos antigos: colunas que existiam na base e não podiam ser usadas como variável */
    ["area_construida", "area_territorial", "conservacao"].forEach(function (k) {
      var n = IE.variaveisPadrao().find(function (x) { return x.campo === k; });
      if (!p.variaveis.some(function (x) { return x.campo === k || x.nome === n.nome || x.tecnico === n.tecnico; })) p.variaveis.push(n);
    });
    if (!p.matrizes) p.matrizes = []; if (!p.visoes) p.visoes = {}; if (!p.colecoes) p.colecoes = {};
    const voltar=document.getElementById("voltarAcademia");
    if(voltar){
      voltar.hidden=p.treinoAcademia!==true;
      voltar.nextElementSibling.style.display=voltar.hidden?"":"none";
    }
    IE.P = p; IE.salvoEm = null; IE.estSalvar = null; $("#saveSt").textContent = ""; IE.undo = []; IE.redo = []; IE.recalc(); IE.prefs.ultimo = id; IE.savePrefs();
    $("#projNome").value = p.nome; document.title = p.nome + " — Base amostral · Inferência Estatística"; return true;
  };
  var saveT = null, pendingSave = null, TXT = { salvando: "Salvando…", salvo: "Alterações salvas", falha: "Falha ao salvar", indisp: "Armazenamento indisponível" };
  function estSalvar(est) { IE.estSalvar = est; var st = $("#saveSt"); if (st) st.textContent = TXT[est]; IE.barra(); }
  function flushSave() {
    clearTimeout(saveT);
    var job = pendingSave;
    pendingSave = null;
    if (job) job();
  }
  window.addEventListener("pagehide", flushSave);
  document.addEventListener("visibilitychange", function () { if (document.hidden) flushSave(); });
  var revisions = new WeakMap(), saveSequence = new WeakMap();
  IE.revision = function (p) { return revisions.get(p) || 0; };
  IE.salvar = function (imediato, historico=false) {
    var P = IE.P;
    if (!P) return;
    if (pendingSave && pendingSave.project !== P) flushSave();
    clearTimeout(saveT);
    var rev = (saveSequence.get(P)||0)+1;
    saveSequence.set(P,rev);
    if(!historico){
      P.revisaoTecnica=(P.revisaoTecnica||0)+1;
      if(P.cadernoV9){P.cadernoV9.validado=false;P.cadernoV9.entregue=false;P.cadernoV9.base=false;}
      revisions.set(P,IE.revision(P)+1);
      IE.ultimoModelo = null;
    }
    estSalvar("salvando");
    function current() { return IE.P === P && saveSequence.get(P) === rev; }
    function fail() {
      if (current()) estSalvar(IEDB.modo === "nenhum" ? "indisp" : "falha");
      toast("Falha ao salvar " + P.nome + ". Exporte uma cópia antes de sair.", true);
    }
    pendingSave = function () {
      P.atualizado = agora();
      var snapshot;
      try { snapshot = JSON.stringify(P); } catch (e) { fail(); return; }
      var item = { id:P.id, nome:P.nome, prazoV9:P.cadernoV9?.entregue?"":P.cadernoV9?.prazo, atualizado:P.atualizado, arquivado:P.arquivado,
        coleta_id:P.coleta_id, n:P.amostras.length, cidade:P.params_originais ? P.params_originais.cidade : "" };
      IEDB.setProj(P.id, snapshot).then(function () {
        if (IEDB.proj(P.id) !== snapshot) return;
        var idx = IE.indice().filter(function (x) { return x.id !== P.id; });
        idx.unshift(item);
        return IEDB.setIdx(idx).then(function () {
          if (IEDB.proj(P.id) !== snapshot) return;
          IE.emit("projetoSalvo", P.id);
          IE.sync?.agendar(P.id);
          IE.banco.atualizar(JSON.parse(snapshot));
          if (current()) { IE.salvoEm = agora(); estSalvar("salvo"); }
        });
      }).catch(fail);
    };
    pendingSave.project = P;
    if (imediato) flushSave(); else saveT = setTimeout(flushSave, 500);
  };
  IE.duplicar = function (id) { flushSave();
    var p = lerProj(id); if (!p) return null; p.id = uid(); p.nome = p.nome + " (cópia)"; p.criado = agora(); p.coleta_id = null;
    p.historico_projeto = (p.historico_projeto || []).concat([{ t: agora(), tipo: "duplicacao", nota: "Duplicado de " + id }]);
    gravaProj(p).catch(function () {}); var idx = IE.indice(); idx.unshift({ id: p.id, nome: p.nome, atualizado: agora(), n: (p.amostras || []).length }); gravaIndice(idx); return p.id;
  };
  IE.removerProjeto = function (id) { IE.sync?.ocultar(id); if (pendingSave && pendingSave.project.id === id) { clearTimeout(saveT); pendingSave = null; } IEDB.delProj(id).catch(function () {}); if (IE.fotosRemoverProjeto) IE.fotosRemoverProjeto(id); gravaIndice(IE.indice().filter(function (x) { return x.id !== id; })); };
  IE.arquivar = function (id, v) { flushSave(); var p = lerProj(id); if (!p) return; p.arquivado = v; gravaProj(p).catch(function () {}); gravaIndice(IE.indice().map(function (x) { if (x.id === id) x.arquivado = v; return x; })); };
  /* Backup portátil (formato documentado em docs/formato-backup.md). Difere da exportação da matriz estatística. */
  IE.backup = {
    FORMATO: "inferencia-estatistica-backup", VERSAO: 3,
    sha: function (txt) { var sub = window.crypto && window.crypto.subtle; if (!sub) return Promise.resolve(""); return sub.digest("SHA-256", new TextEncoder().encode(txt)).then(function (b) { return Array.prototype.map.call(new Uint8Array(b), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }); },
    gerar: function () {
      var P = IE.P, corpo = JSON.stringify(P);
      return Promise.all([IE.backup.sha(corpo), IE.backup.anexoCub()]).then(function (r) {
        var o = { formato: IE.backup.FORMATO, versao: IE.backup.VERSAO, esquema_projeto: 1, exportado_em: agora(), aplicacao: { commit: IE.versao || "" }, integridade: { algoritmo: "SHA-256", projeto: r[0] }, documentacao: "docs/formato-backup.md" };
        if (r[1]) o.anexos = { cub_historico: r[1] };   /* fora do hash do projeto: tem soma própria */
        o.projeto = P; return JSON.stringify(o, null, 1);
      });
    },
    /* histórico CUB do navegador (IndexedDB om-cub-historico-v1) levado junto no backup; falha aqui nunca impede o backup */
    hist: function () { return (window.cubHistorico && window.indexedDB) ? window.cubHistorico.historico(window.cubHistorico.backendIndexedDB(window.indexedDB)) : null; },
    anexoCub: function () {
      var h = IE.backup.hist(); if (!h) return Promise.resolve(null);
      return h.exportar().then(function (t) { var j = JSON.parse(t); if (!j.registros || !j.registros.length) return null;
        return IE.backup.sha(JSON.stringify(j.registros)).then(function (s) { return { tipo: j.tipo, versao: j.versao, sha256: s, registros: j.registros }; }); }).catch(function () { return null; });
    },
    /* mescla o histórico do backup com o do navegador: nada é sobrescrito (conflito fica como está) */
    restaurarCub: function (a) {
      var h = IE.backup.hist(); if (!a || !h) return Promise.resolve(null);
      if (!Array.isArray(a.registros) || a.registros.length > 20000) return Promise.resolve({ erro: "Histórico CUB do backup malformado; ignorado." });
      return IE.backup.sha(JSON.stringify(a.registros)).then(function (s) {
        if (s && a.sha256 && s !== a.sha256) return { erro: "Histórico CUB do backup com soma divergente; ignorado." };
        return h.importar(JSON.stringify({ tipo: "om-cub-historico", versao: a.versao || 1, registros: a.registros }));
      }).catch(function (e) { return { erro: String(e && e.message || e).slice(0, 120) }; });
    },
    /* valida sem confiar no conteúdo: tamanho, formato, versão, integridade, tipos e chaves perigosas */
    validar: function (txt) {
      return Promise.resolve().then(function () {
        if (typeof txt !== "string" || !txt.length) throw new Error("Arquivo vazio.");
        if (txt.length > IEDB.LIM.backup_mb * 1e6) throw new Error("Arquivo maior que " + IEDB.LIM.backup_mb + " MB.");
        var j; try { j = JSON.parse(txt, function (k, v) { return (k === "__proto__" || k === "constructor" || k === "prototype") ? undefined : v; }); } catch (e) { throw new Error("O arquivo não é um JSON válido (está corrompido ou incompleto)."); }
        if (!j || typeof j !== "object" || Array.isArray(j)) throw new Error("Arquivo não parece um backup desta ferramenta.");
        var legado = j.formato === "inferencia-estatistica-projeto";
        if (!legado && j.formato !== IE.backup.FORMATO) throw new Error("Arquivo não parece um backup desta ferramenta.");
        if (typeof j.versao !== "number" || j.versao < 2 || j.versao > IE.backup.VERSAO) throw new Error("Versão de backup não suportada. Atualize a página e tente novamente.");
        var p = j.projeto; if (!p || typeof p !== "object" || !Array.isArray(p.amostras)) throw new Error("O backup não contém uma base amostral válida.");
        if (p.amostras.length > IEDB.LIM.amostras) throw new Error("Backup com mais de " + IEDB.LIM.amostras + " amostras.");
        if (!p.amostras.every(function (a) { return a && typeof a === "object" && !Array.isArray(a) && a.id != null; })) throw new Error("Há amostras malformadas no backup.");
        if (p.variaveis != null && !Array.isArray(p.variaveis)) throw new Error("Variáveis malformadas no backup.");
        if (p.nome != null && (typeof p.nome !== "string" || p.nome.length > 300)) throw new Error("Nome do projeto inválido.");
        var info = { legado: legado, integridade: "não verificável (backup antigo)" };
        var anexos = (j.anexos && typeof j.anexos === "object" && !Array.isArray(j.anexos)) ? j.anexos : null;
        if (legado) return { p: p, info: info, anexos: anexos };
        var h = j.integridade && j.integridade.projeto;
        if (!h) throw new Error("Backup sem soma de verificação.");
        return IE.backup.sha(JSON.stringify(p)).then(function (calc) {
          if (calc && calc !== h) throw new Error("A integridade do backup falhou: o conteúdo foi alterado ou corrompido.");
          info.integridade = calc ? "SHA-256 conferida" : "não conferida neste navegador"; return { p: p, info: info, anexos: anexos };
        });
      });
    }
  };
  /* compatibilidade: exportação síncrona antiga (sem soma de verificação) */
  IE.exportarProjeto = function () { return JSON.stringify({ formato: "inferencia-estatistica-projeto", versao: 2, exportado_em: agora(), projeto: IE.P }, null, 1); };
  IE.importarProjeto = function (txt) {
    return IE.backup.validar(txt).then(function (r) {
      var p = r.p; p.id = uid(); p.nome = (p.nome || "Projeto") + " (importado)"; p.atualizado = agora();
      p.historico_projeto = (p.historico_projeto || []).concat([{ t: agora(), tipo: "importacao", nota: "Importado de backup (" + r.info.integridade + ")" }]);
      var fotosP = IE.fotosImportar ? IE.fotosImportar(p, r.anexos && r.anexos.fotos_avaliando) : Promise.resolve(null);
      return fotosP.then(function (fr) { IE.ultimaRestauracaoFotos = fr; return gravaProj(p); }).then(function () { var idx = IE.indice(); idx.unshift({ id: p.id, nome: p.nome, atualizado: p.atualizado, n: p.amostras.length }); gravaIndice(idx);
        return IE.backup.restaurarCub(r.anexos && r.anexos.cub_historico).then(function (c) { IE.ultimaRestauracaoCub = c; return p.id; }); });
    });
  };


  /* ------------------------------ amostras: criação, valores, histórico ------------------------------ */
  IE.amostraDeRegistro = function (r) {
    var usar = !r.fora_filtros && r.alerta === "OK";
    var a = { id: r.id, fonte: r.fonte, data_coleta: r.data_coleta, natureza: r.natureza || "oferta", uf: r.uf, cidade: r.cidade, bairro: r.bairro === "NAO_INFORMADO" ? "" : r.bairro, tipo: r.tipo,
      finalidade: r.finalidade, valor_total: r.valor_total, area_privativa: r.area_privativa, quartos: r.quartos, bruto: r.bruto || null, suites: r.suites, banheiros: r.banheiros, vagas: r.vagas, andar: r.andar,
      condominio: r.condominio, iptu: r.iptu, elevador: r.elevador, piscina: r.piscina, churrasqueira: r.churrasqueira, portaria_24h: r.portaria_24h, titulo: r.titulo, descricao: r.descricao || "", url: r.url,
      fotos: r.fotos || [], _alerta: r.alerta, _fora: !!r.fora_filtros, _motivos: r.motivos || [], _compl: r.completude, usar: usar, estado_manual: null, justificativa: "", obs: "", _orig: {}, hist: [] };
    a.hist.push({ t: agora(), tipo: "coleta", nota: "Coletado de " + (r.fonte || "fonte") + (r.data_coleta ? " em " + r.data_coleta : "") });
    return a;
  };
  IE.valor = function (a, k) {
    if (k === "valor_unitario") { var v = num(a.valor_total), ar = num(a.area_privativa); return v != null && ar ? v / ar : null; }
    var vr = IE.varDerivada(k); if (vr) return IE.calcDerivada(a, vr);
    return a[k] === undefined ? null : a[k];
  };
  IE.varDerivada = function (k) { if (!IE.P) return null; for (var i = 0; i < IE.P.variaveis.length; i++) { var v = IE.P.variaveis[i]; if (v.tipo === "derivada" && v.campo === k) return v; } return null; };
  IE.calcDerivada = function (a, v) {
    var d = v.derivada || {}, x = num(IE.valor(a, d.a)), y = num(IE.valor(a, d.b)); if (x == null || y == null) return null;
    return d.op === "+" ? x + y : d.op === "-" ? x - y : d.op === "*" ? x * y : d.op === "/" ? (y !== 0 ? x / y : null) : null;
  };
  IE.setVal = function (a, k, v, lote) {
    var antigo = a[k] === undefined ? null : a[k], novo = v === "" ? null : v;
    if (antigo === novo || (antigo == null && novo == null)) return false;
    if (!(k in a._orig)) a._orig[k] = antigo;
    a[k] = novo; var orig = a._orig[k];
    if (orig === novo || (orig == null && novo == null)) delete a._orig[k];
    a.hist.push({ t: agora(), tipo: "correcao", campo: k, de: antigo, para: novo });
    if (lote) lote.push({ id: a.id, k: k, de: antigo, para: novo });
    return true;
  };
  IE.commit = function (lote) {
    if (lote && lote.length) { IE.undo.push(lote); IE.redo = []; if (IE.undo.length > 200) IE.undo.shift(); }
    IE.recalc(); IE.salvar(); IE.emit("dados");
  };
  function porId(id) { for (var i = 0; i < IE.P.amostras.length; i++) if (IE.P.amostras[i].id === id) return IE.P.amostras[i]; return null; }
  IE.porId = porId;
  IE.desfazer = function () { var l = IE.undo.pop(); if (!l) return toast("Nada para desfazer"); IE.aplicaLote(l, true); IE.redo.push(l); };
  IE.refazer = function () { var l = IE.redo.pop(); if (!l) return toast("Nada para refazer"); IE.aplicaLote(l, false); IE.undo.push(l); };
  IE.aplicaLote = function (l, inverso) {
    l.forEach(function (c) { var a = porId(c.id); if (!a) return; var alvo = inverso ? c.de : c.para; var antes = a[c.k]; a[c.k] = alvo;
      if (c.k === "usar" || c.k === "estado_manual" || c.k === "justificativa") { /* sem _orig */ } else { if (!(c.k in a._orig)) a._orig[c.k] = antes; if (a._orig[c.k] === alvo || (a._orig[c.k] == null && alvo == null)) delete a._orig[c.k]; }
      a.hist.push({ t: agora(), tipo: inverso ? "desfazer" : "refazer", campo: c.k, de: antes, para: alvo }); });
    IE.recalc(); IE.salvar(); IE.emit("dados");
  };
  IE.definirUsar = function (ids, usar, nota) {
    if (!usar && !String(nota || "").trim()) {
      nota = (prompt("Justificativa técnica para retirar da análise (os dados serão preservados)") || "").trim();
      if (!nota) return toast("Retirada cancelada. Informe o motivo para continuar.");
    }
    var lote = []; ids.forEach(function (id) { var a = porId(id); if (!a || a.usar === usar) return; lote.push({ id: id, k: "usar", de: a.usar, para: usar });
      a.usar = usar; a.hist.push({ t: agora(), tipo: usar ? "reintegracao" : "exclusao", nota: nota || (usar ? "Incluída na análise" : "Retirada da análise") }); });
    IE.commit(lote);
  };
  IE.definirEstado = function (ids, estado, justificativa) {
    if (estado === "Excluído da análise" && !String(justificativa || "").trim()) return toast("Informe a justificativa da exclusão.", true);
    var lote = []; ids.forEach(function (id) { var a = porId(id); if (!a) return; lote.push({ id: id, k: "estado_manual", de: a.estado_manual, para: estado });
      if (justificativa != null && justificativa !== a.justificativa) lote.push({ id:id, k:"justificativa", de:a.justificativa, para:justificativa });
      var usoAnterior = a.usar;
      a.estado_manual = estado || null; if (justificativa != null) a.justificativa = justificativa;
      if (estado === "Excluído da análise") a.usar = false; else if (estado === "Selecionado" || estado === "Validado pelo avaliador") a.usar = true;
      if (usoAnterior !== a.usar) lote.push({ id:id, k:"usar", de:usoAnterior, para:a.usar });
      a.hist.push({ t: agora(), tipo: estado === "Validado pelo avaliador" ? "validacao" : estado === "Excluído da análise" ? "exclusao" : "estado", nota: (estado || "automático") + (justificativa ? " — " + justificativa : "") }); });
    IE.commit(lote);
  };

  /* ------------------------------ qualificação automática ------------------------------ */
  IE.recalc = function () {
    var L = IE.P ? IE.P.amostras : []; L.forEach(function (a) { a._dup = null; });
    var ord = L.slice().sort(function (x, y) { return (x.id || 0) - (y.id || 0); });
    for (var i = 0; i < ord.length; i++) { var A = ord[i], va = num(A.valor_total), ar = num(A.area_privativa); if (va == null || !ar || A._dup) continue;
      for (var j = i + 1; j < ord.length; j++) { var B = ord[j]; if (B._dup) continue; var vb = num(B.valor_total), ab = num(B.area_privativa); if (vb == null || !ab) continue;
        if ((A.bairro || "") === (B.bairro || "") && Math.abs(ar - ab) / ar <= 0.01 && Math.abs(va - vb) / va <= 0.02) B._dup = A.id; } }
  };
  IE.faltas = function (a) {
    var f = []; if (num(a.valor_total) == null) f.push("preço total"); if (num(a.area_privativa) == null) f.push("área privativa"); if (!a.bairro) f.push("bairro"); if (num(a.quartos) == null && a.tipo !== "TERRENO") f.push("quartos"); return f;
  };
  IE.auto = function (a) {
    var r = [], faltas = IE.faltas(a), estado;
    if (faltas.length) { estado = "Incompleto"; r.push("Faltam: " + faltas.join(", ") + "."); }
    if (a._alerta && a._alerta !== "OK") { estado = "Suspeito"; r.push("Saneamento: " + (a._alerta === "POSSIVEL_OUTLIER" ? "R$/m² fora do usual (conferir; não é exclusão automática)." : "valor ou área ausente/inválido.")); }
    (a._motivos || []).forEach(function (m) { if (/entrada|parcela|di[aá]ria|temporada|leil[aã]o/i.test(m)) { estado = "Suspeito"; r.push(m); } else if (/m[íi]nimo|m[áa]ximo|Menos de/i.test(m)) r.push(m); });
    if (a._dup) { if (!estado) estado = "Possível duplicidade"; r.push("Semelhante à amostra #" + a._dup + " (mesmo bairro, área ±1% e preço ±2%)."); }
    if (!estado) estado = a._fora ? "Coletado" : "Compatível com os filtros";
    if (a._fora && estado !== "Coletado") r.push("Fora dos filtros pedidos na coleta.");
    return { estado: estado, razoes: r, cadastral: a._fora ? "fora dos filtros" : "compatível", informacao: faltas.length ? "incompleta" : (a._alerta && a._alerta !== "OK" ? "suspeita" : "completa") };
  };
  IE.estado = function (a) { var au = IE.auto(a); return a.estado_manual ? { estado: a.estado_manual, razoes: [a.justificativa || "Decisão do avaliador."].concat(au.razoes.length ? ["Automático: " + au.estado + " — " + au.razoes.join(" ")] : []), manual: true, cadastral: au.cadastral, informacao: au.informacao } : au; };

  /* ------------------------------ eventos e roteador ------------------------------ */
  var ouvintes = {};
  IE.on = function (ev, fn) { (ouvintes[ev] = ouvintes[ev] || []).push(fn); };
  IE.emit = function (ev, d) { (ouvintes[ev] || []).forEach(function (f) { try { f(d); } catch (e) { console.error(e); } }); };
  IE.modulos = []; IE.mod = {};
  IE.TABS = [["avaliando", "Imóvel avaliando"], ["pesquisa", "Pesquisa de mercado"], ["base", "Base amostral"], ["variaveis", "Variáveis"], ["analise", "Análise estatística"], ["exportar", "Exportação"]];
  IE.SUB = ["exploratoria", "matriz", "modelo", "fatores", "custos", "geografia"]; IE.SUBN = { exploratoria: "Análise exploratória", matriz: "Matriz de dados", modelo: "Modelagem", fatores: "Fatores", custos: "Evolutivo/Involutivo", geografia: "Geografia" };
  IE.RAIL = ["projetos", "banco", "academia", "ia", "nuvem"];
  IE.ICONES = { academia:"M8 4Q5 2 1 3v10q4-1 7 1 3-2 7-1V3q-4-1-7 1v10", licitacoes:"M2 6h12L8 2zM3 8v4m5-4v4m5-4v4M1 14h14", projetos: "M2 4.5h4l1.2 1.5H14v6.5H2z", avaliando: "M2.5 8 8 3l5.5 5M4 7.5V13h8V7.5", pesquisa: "M7 3a4 4 0 100 8 4 4 0 000-8zM10 10l3.5 3.5", base: "M2 3h12v10H2zM2 6.5h12M6 3v10",
    variaveis: "M3 5h10M3 11h10M6 3v4M10 9v4", exploratoria: "M3 13V8M7 13V4M11 13V6M2 13.5h12", matriz: "M2.5 2.5h11v11h-11zM6.2 2.5v11M9.8 2.5v11M2.5 6.2h11M2.5 9.8h11", modelo: "M2 13h12M3 11l3-3 2.5 2L13 4",
    geografia: "M8 14s4.5-4 4.5-7.5a4.5 4.5 0 10-9 0C3.5 10 8 14 8 14zM8 8a1.5 1.5 0 100-3 1.5 1.5 0 000 3z", exportar: "M8 2v8M5 7l3 3 3-3M3 13h10", banco: "M3 4c0-1 2.2-2 5-2s5 1 5 2-2.2 2-5 2-5-1-5-2zM3 4v8c0 1 2.2 2 5 2s5-1 5-2V4M3 8c0 1 2.2 2 5 2s5-1 5-2",
    nuvem: "M4.5 12.5a3 3 0 010-6 4 4 0 017.6 1A2.5 2.5 0 0111.5 12.5z", ia: "M8 2l1.3 3.7L13 7l-3.7 1.3L8 12 6.7 8.3 3 7l3.7-1.3z" };
  Object.assign(IE.ICONES, { checklist: "M2.5 4.5l1.2 1.2L6 3.3M2.5 11l1.2 1.2L6 9.8M8.5 4.5h5M8.5 11h5", painel: "M3 4h1M3 8h1M3 12h1M6.5 4H13M6.5 8H13M6.5 12H13", laboratorio: "M6 2.5h4M7 2.5v4L3 13h10L9 6.5v-4M5 10h6", fatores: "M4 12 12 4M5 5.5a1 1 0 100-2 1 1 0 000 2zM11 12.5a1 1 0 100-2 1 1 0 000 2z", custos: "M2.5 13.5h11M4 13.5V8h3.5v5.5M7.5 13.5v-10H12v10", diagnostico: "M5 3H3.5v10.5h9V3H11M5.5 2h5v2.5h-5zM5.5 9l1.8 1.8L10.5 7.5", orca: "M3.5 2.5h9v11h-9zM5.5 5h5M5.5 8h1M9.5 8h1M5.5 10.8h1M9.5 10.8h1", referencias: "M8 2.5v11M11 5C10 3.6 5.2 3.6 5.2 6S11 7.8 11 10.2 6 12.6 5 11", minuta: "M4 2h5.500L12.5 5v9H4zM6 7.5h4.5M6 10.5h4.5" });
  /* Etapas da avaliação no menu lateral. Módulos registrados em TABS/SUB que não estejam aqui entram no último grupo. */
  /* Caminho principal à vista. Grupos com o terceiro valor ficam recolhidos e abrem sozinhos quando a tela atual está neles. */
  IE.ETAPAS = [["", ["painel"]], ["Dados", ["avaliando", "diagnostico", "pesquisa", "base"]], ["Modelo", ["laboratorio", "modelo", "variaveis"]], ["Entrega", ["minuta", "exportar"]], ["Mais análises", ["checklist", "exploratoria", "matriz", "geografia", "fatores"], true], ["Custos", ["custos", "orca", "referencias"], true]];
  IE.etapas = function () {
    var nomes = {}; IE.TABS.forEach(function (t) { if (t[0] !== "analise") nomes[t[0]] = t[1]; }); IE.SUB.forEach(function (k) { nomes[k] = IE.SUBN[k]; });
    var vistos = {}, g = IE.ETAPAS.map(function (e) { return [e[0], e[1].filter(function (k) { vistos[k] = 1; return nomes[k]; }).map(function (k) { return [k, nomes[k]]; }), e[2]]; });
    Object.keys(nomes).forEach(function (k) { if (!vistos[k]) g[g.length - 1][1].push([k, nomes[k]]); });
    return g;
  };
  IE.registrar = function (id, titulo, render, opts) { IE.modulos.push({ id: id, titulo: titulo, opts: opts || {} }); IE.mod[id] = render; };
  /* Rotas amigáveis. Os identificadores internos (diagnostico, nuvem) continuam válidos para links e favoritos antigos. */
  IE.ALIAS = { vistoria: "diagnostico", configuracoes: "nuvem" };
  IE.GLOBAIS = ["projetos", "banco", "academia", "licitacoes", "ia", "nuvem", "recuperar"];
  IE.rotaId = function (hash) { var id = String(hash == null ? location.hash : hash).replace(/^#/, "").split("/")[0] || "base"; return IE.ALIAS[id] || id; };
  IE.atual = null;
  IE.ir = function (id) { if (location.hash !== "#" + id) location.hash = id; else IE.render(); };
  IE.render = function () {
    var id = IE.rotaId(location.hash || "#base"); if (!IE.mod[id]) id = "base";
    if (IE.atual && IE.atual !== id) flushSave();
    if (IE.atual && IE.sair) { try { IE.sair(); } catch (e) {} } IE.sair = null; IE.barraExtra = null; IE.atual = id;
    var nav = $("#mods"), ic = function (k) { return '<svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="' + (IE.ICONES[k] || "M3 8h10") + '"/></svg>'; }, tit = function (k) { var m = IE.modulos.filter(function (x) { return x.id === k; })[0]; return m ? m.titulo : k; };
    var rolagem = nav.scrollTop, item = function (k, nome, extra) { return '<button data-m="' + k + '" title="' + esc(nome) + '" aria-label="' + esc(nome) + '"' + (k === id || (id === "licitacoes" && k === "orca") ? ' aria-current="page"' : "") + ">" + ic(k) + '<span class="tx">' + esc(nome) + "</span>" + (extra || "") + "</button>"; };
    nav.innerHTML = item("projetos", tit("projetos")) +
      (IE.P ? '<div class="etapas" role="group" aria-label="Etapas da avaliação">' + IE.etapas().map(function (g) { var ab = g[2] && ((IE.prefs.dobras || {})[g[0]] || g[1].some(function (m) { return m[0] === id; })); return (!g[0] ? "" : g[2] ? '<button type="button" class="dobra" data-dobra="' + esc(g[0]) + '" aria-expanded="' + !!ab + '"><span class="tx">' + esc(g[0]) + "</span></button>" : '<p class="grupo">' + esc(g[0]) + "</p>") + (g[2] ? '<div class="dobra-itens">' : "") + g[1].map(function (m) { return item(m[0], m[1], m[0] === "base" && IE.P.amostras.length ? '<span class="qt" aria-hidden="true">' + IE.P.amostras.length + "</span>" : ""); }).join("") + (g[2] ? "</div>" : ""); }).join("") + "</div>" : "") +
      '<p class="grupo">Ferramentas</p>' + IE.RAIL.filter(function (k) { return k !== "projetos"; }).map(function (k) { return item(k, tit(k)); }).join("") + '<button class="recolhe" data-rail title="Recolher/expandir menu" aria-label="Recolher ou expandir o menu lateral"><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"><path d="M9.5 4 5.5 8l4 4"/></svg><span class="tx">Recolher</span></button>';
    document.body.classList.toggle("rail-o", IE.prefs.railOpen ?? window.innerWidth >= 1180);
    nav.scrollTop = rolagem; var ativo = nav.querySelector("[aria-current]"); if (ativo) ativo.scrollIntoView({ block: "nearest" });
    var tb = $("#tabs"), emSub = IE.SUB.indexOf(id) >= 0; if (emSub) IE.subUlt = id;
    tb.innerHTML = IE.P ? '<div class="t1">' + IE.TABS.map(function (t) { var on = t[0] === "analise" ? emSub : t[0] === id; return '<button data-m="' + (t[0] === "analise" ? (IE.subUlt || "exploratoria") : t[0]) + '"' + (on ? ' aria-current="page"' : "") + ">" + esc(t[1]) + "</button>"; }).join("") + "</div>" + (emSub ? '<div class="t2">' + IE.SUB.map(function (k) { return '<button data-m="' + k + '"' + (k === id ? ' aria-current="page"' : "") + ">" + esc(IE.SUBN[k]) + "</button>"; }).join("") + "</div>" : "") : "";
    if (IE.P) {
      var phone = document.createElement("div");
      phone.className = "phone-nav";
      var areas = document.createElement("select");
      areas.setAttribute("aria-label", "Área de trabalho");
      areas.add(new Option("Projetos", "projetos"));
      IE.TABS.forEach(function (item) {
        if (item[0] === "analise") {
          var group = document.createElement("optgroup");
          group.label = item[1];
          IE.SUB.forEach(function (key) { group.appendChild(new Option(IE.SUBN[key], key)); });
          areas.appendChild(group);
        } else areas.add(new Option(item[1], item[0]));
      });
      if (!Array.from(areas.options).some(function (item) { return item.value === id; })) areas.add(new Option(tit(id), id));
      areas.value = id;
      areas.onchange = function () { IE.ir(areas.value); };
      phone.appendChild(areas);
      var shortcut = document.createElement("a");
      shortcut.href = id === "base" ? "#pesquisa" : "#base";
      shortcut.textContent = id === "base" ? "Pesquisar imóveis" : "Base amostral";
      phone.appendChild(shortcut);
      tb.appendChild(phone);
    }
    tb.querySelectorAll("[aria-current]").forEach(function (tab) { tab.scrollIntoView({block:"nearest", inline:"center"}); });
    if (!$("#toast").classList.contains("err")) $("#toast").classList.remove("on");
    nav.classList.remove("on"); var v = $("#view"); v.innerHTML = ""; IE.barra();
    if (!IE.P) $("#projNome").value = "";
    var fora = ["academia", "licitacoes", "ia", "nuvem", "recuperar", "banco"].indexOf(id) >= 0, tp = !!IE.P && !fora, nomeMod = (IE.modulos.filter(function (x) { return x.id === id; })[0] || {}).titulo || id;
    $("#projNome").hidden = !tp; $("#sepB").hidden = !tp; $("#sepC").hidden = !tp || id === "projetos";
    $("#crA").innerHTML = tp ? (id === "projetos" ? '<span aria-current="page">Projetos</span>' : '<a href="#projetos">Projetos</a>') : '<span aria-current="page">' + esc(id === "projetos" || !fora ? "Projetos" : nomeMod) + "</span>";
    $("#crC").textContent = tp && id !== "projetos" ? (IE.SUBN[id] || nomeMod) : "";
    if (!IE.P && id !== "academia" && id !== "licitacoes" && id !== "projetos" && id !== "banco" && id !== "recuperar") { IE.mod.projetos(v); return; }
    IE.mod[id](v);
    IE.guiaV9?.(id,v);
    IE.emit("tela", id);
  };
  IE.barra = function () {
    var b = $("#bar"); if (!b) return; var P = IE.P;
    if (!P) { b.innerHTML = "<span>Nenhum projeto aberto</span>"; return; }
    var usadas = P.amostras.filter(function (a) { return a.usar; }).length;
    b.innerHTML = '<span><b>' + P.amostras.length + "</b> registros</span><span><b>" + usadas + "</b> na análise</span>" + (IE.barraExtra ? IE.barraExtra() : "") + (IE.origemMsg ? "<span>" + esc(IE.origemMsg) + "</span>" : "") + '<span class="sp"></span><span>' + (IE.estSalvar === "salvando" ? "Salvando…" : IE.estSalvar === "falha" ? "Falha ao salvar" : IE.estSalvar === "indisp" ? "Armazenamento indisponível" : IE.salvoEm ? "Alterações salvas às " + hhmm(IE.salvoEm) : "Sem alterações a salvar") + " · neste navegador</span>" + (IE.versao ? '<span title="Versão publicada (commit)">v ' + esc(IE.versao) + "</span>" : "");
  };
  IE.on("dados", function () { IE.barra(); });

  /* ------------------------------ banco permanente local ------------------------------ */
  IE.banco = {
    ler: function () { return IEDB.banco(); },
    gravar: function (b) { IEDB.setBanco(b).catch(function () {}); return true; },
    atualizar: function (p) {
      if (!p || !p.amostras || !p.amostras.length) return; var b = IE.banco.ler(), mudou = false, ref = (p.data_ref || (p.meta && p.meta.quando) || "").slice(0, 10) || new Date().toISOString().slice(0, 10);
      p.amostras.forEach(function (a) {
        var chave = a.url || (a.fonte + ":" + p.id + ":" + a.id); var e = b[chave];
        var snap = { d: ref, v: a.valor_total, ar: a.area_privativa };
        if (!e) { b[chave] = { url: a.url || "", fonte: a.fonte, cidade: a.cidade, uf: a.uf, bairro: a.bairro, tipo: a.tipo, finalidade: a.finalidade, titulo: a.titulo, foto: (a.fotos || [])[0] || "", quartos: a.quartos, vagas: a.vagas, hist: [snap], projetos: [p.id], colecoes: [] }; mudou = true; }
        else { var ult = e.hist[e.hist.length - 1]; if (!ult || ult.d !== snap.d || ult.v !== snap.v || ult.ar !== snap.ar) { e.hist.push(snap); mudou = true; } if (e.projetos.indexOf(p.id) < 0) { e.projetos.push(p.id); mudou = true; } }
      });
      if (mudou) IEDB.setBanco(b).catch(function () { /* o projeto continua salvo */ });
    }
  };

  /* ------------------------------ inicialização ------------------------------ */
  IE.flush = flushSave;
  IE.iniciar = async function () {
    const owner = await IE.sync?.acesso();
    if (owner) {
      K_PREF = "ie2-prefs-" + owner;
      IE.prefs = lerJSON(K_PREF, {tema: IE.prefs.tema});
    }
    await IEDB.abrir(owner);
    IE.iniciar2();
    IE.sync?.iniciar();
  };
  IE.iniciar2 = function () {
    fetch("/versao").then(function (r) { return r.json(); }).then(function (j) { IE.versao = /^[0-9a-f]{7,}$/.test(j.commit || "") ? String(j.commit).slice(0, 7) : ""; IE.barra(); }).catch(function () {});
    var tema = IE.prefs.tema; $("#bTema").addEventListener("click", function () { var t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark"; document.documentElement.setAttribute("data-theme", t); IE.prefs.tema = t; IE.savePrefs(); });
    $("#bMenu").addEventListener("click", function () { $("#mods").classList.toggle("on"); });
    $("#tabs").addEventListener("click", function (e) { var b = e.target.closest("button[data-m]"); if (b) IE.ir(b.dataset.m); });
    $("#mods").addEventListener("click", function (e) { var db = e.target.closest("button[data-dobra]"); if (db) { var ab = db.getAttribute("aria-expanded") !== "true"; db.setAttribute("aria-expanded", ab); (IE.prefs.dobras = IE.prefs.dobras || {})[db.dataset.dobra] = ab; IE.savePrefs(); return; } if (e.target.closest("button[data-rail]")) { IE.prefs.railOpen = !document.body.classList.contains("rail-o"); IE.savePrefs(); document.body.classList.toggle("rail-o", !!IE.prefs.railOpen); return; } var b = e.target.closest("button[data-m]"); if (b) IE.ir(b.dataset.m); });
    $("#projNome").addEventListener("change", function () { if (!IE.P) return; var v = this.value.trim() || "Projeto sem nome"; IE.P.nome = v; IE.P.historico_projeto.push({ t: agora(), tipo: "renomear", nota: v }); IE.salvar(); });
    window.addEventListener("hashchange", IE.render);
    var boot = window.IE_BOOT || {}, abrirFinal = function () { if (!location.hash) location.hash = IE.P && !IE.sync?.autenticado() ? "base" : "projetos"; IE.render(); };
    if (boot.coleta_id) {
      var existente = IE.indice().filter(function (x) { return x.coleta_id === boot.coleta_id; })[0];
      if (existente && IE.abrir(existente.id)) { IE.origemMsg = "Aberto a partir da cópia local deste navegador"; location.hash = location.hash || "base"; return abrirFinal(); }
      var semServidor = function (rede) { IE.recId = boot.coleta_id; IE.recRede = !!rede; location.hash = "recuperar"; abrirFinal(); };
      fetch("/coleta/" + boot.coleta_id + "/amostras.json").then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); }).then(function (x) {
        if (!x.ok) return semServidor(false);
        var j = x.j, par = j.parametros || {};
        var nome = "Pesquisa · " + (par.cidade || "") + (par.bairro ? " / " + par.bairro : "") + " · " + (par.tipo_imovel || "").toLowerCase();
        var p = IE.novoProjeto(nome, { coleta_id: boot.coleta_id, params_originais: Object.freeze(JSON.parse(JSON.stringify(par))), meta: j.meta, diagnostico: j.diagnostico || [],
          amostras: j.amostras.map(IE.amostraDeRegistro), finalidade_trabalho: "" });
        p.historico_projeto.push({ t: agora(), tipo: "coleta", nota: "Coleta " + boot.coleta_id + " importada: " + p.amostras.length + " amostras" });
        gravaProj(p).catch(function () {}); var idx = IE.indice(); idx.unshift({ id: p.id, nome: p.nome, atualizado: p.atualizado, coleta_id: p.coleta_id, n: p.amostras.length, cidade: par.cidade }); gravaIndice(idx);
        IE.abrir(p.id); IE.origemMsg = "Coleta carregada do servidor e salva neste navegador"; IE.salvar(true); location.hash = "base"; abrirFinal();
      }).catch(function () { semServidor(true); });
    } else { IE.abrirUltimo(); IE.receberDaAcademia(); abrirFinal(); }
  };
  /* Caso da Academia → projeto novo e fictício. Só cria projeto; nunca altera os existentes. */
  IE.receberDaAcademia = function () {
    var h = null, K = "obramatch.avalia.handoff.v1";
    try { h = JSON.parse(localStorage.getItem(K) || "null"); localStorage.removeItem(K); } catch (e) { h = null; }
    if (!h || typeof h.csv !== "string" || Date.now() - (h.t || 0) > 10 * 60 * 1000) return false;
    try {
      var p = IE.novoProjeto(String(h.nome || "Caso da Academia (fictício)").slice(0, 120), { treinoAcademia:true, observacoes: "DADOS FICTÍCIOS da Academia (" + (h.origem || "caso") + "). Exercício de estudo, sem validade profissional." });
      gravaProj(p).catch(function () {}); var idx = IE.indice(); idx.unshift({ id: p.id, nome: p.nome, atualizado: p.atualizado, coleta_id: null, n: 0 }); gravaIndice(idx);
      if (!IE.abrir(p.id) || IE.P?.id !== p.id) throw Error("Projeto de treino indisponível");
      var r = IE.importarCSV(h.csv, "Academia (fictício)"); IE.salvar(true);
      IE.origemMsg = "Base do caso importada em projeto novo e fictício (" + r.n + " amostras)"; location.hash = "base"; return true;
    } catch (e) { IE.origemMsg = "Não foi possível importar o caso: " + e.message; return false; }
  };
  IE.abrirUltimo = function () { var id = IE.prefs.ultimo; if (id && IE.abrir(id)) return true; var i = IE.indice().filter(function (x) { return !x.arquivado; })[0]; return i ? IE.abrir(i.id) : false; };
  document.addEventListener("DOMContentLoaded", function () { setTimeout(IE.iniciar, 0); });
})(window.IE);
