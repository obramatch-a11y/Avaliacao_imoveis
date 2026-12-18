/* Ficha técnica do imóvel avaliando (V8): listas controladas, migração versionada e utilidades de data.
   Módulo sem dependência de DOM, para uso no navegador (window.FichaV8) e nos testes em Node. */
(function (root) {
  "use strict";
  var VERSAO = 2;

  var TIPOLOGIAS = [
    ["apartamento", "Apartamento"], ["casa", "Casa"], ["casa_condominio", "Casa em condomínio"], ["terreno_urbano", "Terreno urbano"],
    ["sala_comercial", "Sala comercial"], ["loja_comercial", "Loja comercial"], ["galpao", "Galpão"], ["edificacao_comercial", "Edificação comercial"],
    ["uso_misto", "Imóvel de uso misto"], ["outro", "Outro"]
  ];
  /* Padrão construtivo: lista inicial configurável pelo avaliador; não é escala obrigatória da ABNT. */
  var PADROES = [
    ["economico", "Econômico"], ["baixo", "Baixo"], ["normal", "Normal"], ["alto", "Alto"], ["superior", "Superior"],
    ["personalizado", "Personalizado"], ["nao_informado", "Não informado"]
  ];
  /* Classificação do estado de conservação (rótulos do método de Ross-Heidecke). Não contém coeficientes. */
  var CONSERVACAO = [
    ["A", "Novo"], ["B", "Entre novo e regular"], ["C", "Regular"], ["D", "Entre regular e reparos simples"], ["E", "Reparos simples"],
    ["F", "Entre reparos simples e importantes"], ["G", "Reparos importantes"], ["H", "Entre reparos importantes e sem valor"], ["I", "Sem valor"]
  ];
  var TOPOGRAFIAS = [["plana", "Plana"], ["aclive", "Aclive"], ["declive", "Declive"], ["irregular", "Irregular"], ["nao_informado", "Não informado"]];
  var BINARIAS = [
    ["elevador", "Elevador"], ["piscina", "Piscina"], ["varanda", "Varanda"], ["vista_mar", "Vista para o mar"], ["portaria_24h", "Portaria"],
    ["area_lazer", "Área de lazer"], ["churrasqueira", "Churrasqueira"]
  ];
  var UFS = ["AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO"];

  /* Campos ocultados (nunca apagados) por tipologia. */
  var NAO_APLICA = {
    apartamento: ["testada", "profundidade", "topografia"],
    casa: ["andar", "area_comum", "fracao_ideal"],
    casa_condominio: ["andar"],
    terreno_urbano: ["quartos", "suites", "banheiros", "vagas", "andar", "pavimentos", "idade", "idade_real", "area_construida", "area_comum", "fracao_ideal", "padrao", "conservacao"],
    sala_comercial: ["quartos", "suites", "testada", "profundidade", "topografia"],
    loja_comercial: ["quartos", "suites"],
    galpao: ["quartos", "suites", "andar"],
    edificacao_comercial: ["quartos", "suites"],
    uso_misto: [],
    outro: []
  };

  function chave(s) { return String(s == null ? "" : s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim(); }

  var ALIAS_TIPOLOGIA = {
    "apartamento": "apartamento", "apto": "apartamento", "ap": "apartamento", "casa": "casa", "casa em condominio": "casa_condominio", "casa de condominio": "casa_condominio",
    "terreno": "terreno_urbano", "lote": "terreno_urbano", "terreno urbano": "terreno_urbano", "sala comercial": "sala_comercial", "sala": "sala_comercial",
    "loja": "loja_comercial", "loja comercial": "loja_comercial", "galpao": "galpao", "edificacao comercial": "edificacao_comercial", "predio comercial": "edificacao_comercial",
    "uso misto": "uso_misto", "imovel de uso misto": "uso_misto", "outro": "outro"
  };
  var ALIAS_PADRAO = { "economico": "economico", "baixo": "baixo", "normal": "normal", "alto": "alto", "superior": "superior" };
  var ALIAS_CONSERVACAO = {
    "novo": "A", "entre novo e regular": "B", "regular": "C", "entre regular e reparos simples": "D", "reparos simples": "E",
    "entre reparos simples e importantes": "F", "reparos importantes": "G", "entre reparos importantes e sem valor": "H", "sem valor": "I"
  };

  function tipologiaId(txt) { var k = chave(txt); return k === "" ? "" : (ALIAS_TIPOLOGIA[k] || null); }
  function padraoId(txt) { var k = chave(txt); return k === "" ? "" : (ALIAS_PADRAO[k] || null); }
  function conservacaoCod(txt) {
    var k = chave(txt); if (k === "") return "";
    if (ALIAS_CONSERVACAO[k]) return ALIAS_CONSERVACAO[k];
    var m = /^([a-i])\s*[-–—:]\s*(.+)$/.exec(k); if (m && ALIAS_CONSERVACAO[chave(m[2])] === m[1].toUpperCase()) return m[1].toUpperCase();
    return null;
  }

  /* Três estados: Sim = 1, Não = 0, Não informado = null. undefined = valor não reconhecido (preservar e sinalizar). */
  function triEstado(v) {
    if (v === null || v === undefined || v === "") return null;
    if (v === true || v === 1) return 1;
    if (v === false || v === 0) return 0;
    var k = chave(v);
    if (k === "") return null;
    if (k === "1" || k === "sim" || k === "s" || k === "true" || k === "yes") return 1;
    if (k === "0" || k === "nao" || k === "n" || k === "false" || k === "no") return 0;
    if (k === "nao informado" || k === "ni" || k === "null") return null;
    return undefined;
  }

  /* Datas: apresentação dd/mm/aaaa, armazenamento ISO aaaa-mm-dd, sem passar por Date (evita deslocamento de fuso). */
  function isoParaBR(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || "")); return m ? m[3] + "/" + m[2] + "/" + m[1] : "";
  }
  function brParaISO(txt) {
    var t = String(txt == null ? "" : txt).trim(); if (!t) return "";
    var m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/.exec(t); if (!m) return null;
    var d = +m[1], mo = +m[2], a = +m[3]; if (mo < 1 || mo > 12 || d < 1 || a < 1900 || a > 2200) return null;
    var dm = [31, (a % 4 === 0 && a % 100 !== 0) || a % 400 === 0 ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1]; if (d > dm) return null;
    return a + "-" + String(mo).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  }

  /* Migração versionada e idempotente da ficha. Nunca reescreve classificações usadas em modelos (padrão, conservação, tipologia):
     apenas acrescenta identificadores estáveis. Valores não reconhecidos são preservados e listados em A.revisar. */
  function migrar(A) {
    if (!A || typeof A !== "object") return { mudou: false, revisar: [] };
    if (A.ficha_v >= VERSAO) return { mudou: false, revisar: A.revisar || [] };
    var revisar = [];
    var t = tipologiaId(A.tipologia);
    if (t === "") A.tipologia_id = A.tipologia_id || "";
    else if (t) A.tipologia_id = t;
    else { A.tipologia_id = "outro"; if (!A.tipologia_outro) A.tipologia_outro = String(A.tipologia); revisar.push("tipologia"); }
    var p = padraoId(A.padrao);
    if (p === "") A.padrao_id = A.padrao_id || "";
    else if (p) A.padrao_id = p;
    else { A.padrao_id = "personalizado"; revisar.push("padrao"); }
    var c = conservacaoCod(A.conservacao);
    if (c === "") A.conservacao_cod = A.conservacao_cod || "";
    else if (c) A.conservacao_cod = c;
    else { A.conservacao_cod = ""; revisar.push("conservacao"); }
    BINARIAS.forEach(function (b) {
      var k = b[0]; if (!(k in A)) return;
      var e = triEstado(A[k]);
      if (e === undefined) revisar.push(k); else A[k] = e;
    });
    A.ficha_v = VERSAO; A.revisar = revisar;
    return { mudou: true, revisar: revisar };
  }

  function campoVisivel(tipologia, campo) { return (NAO_APLICA[tipologia] || []).indexOf(campo) < 0; }

  var api = {
    VERSAO: VERSAO, TIPOLOGIAS: TIPOLOGIAS, PADROES: PADROES, CONSERVACAO: CONSERVACAO, TOPOGRAFIAS: TOPOGRAFIAS, BINARIAS: BINARIAS, UFS: UFS, NAO_APLICA: NAO_APLICA,
    chave: chave, tipologiaId: tipologiaId, padraoId: padraoId, conservacaoCod: conservacaoCod, triEstado: triEstado,
    isoParaBR: isoParaBR, brParaISO: brParaISO, migrar: migrar, campoVisivel: campoVisivel
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.FichaV8 = api;
})(typeof window !== "undefined" ? window : globalThis);
