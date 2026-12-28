/* Imóvel avaliando (V8): ficha técnica em seções, listas controladas e controles de três estados.
   Substitui apenas a tela; os dados continuam em IE.P.avaliando com os identificadores antigos. */
(function (IE, F) {
  "use strict";
  if (!IE || !F) return;
  var u = IE.u, esc = u.esc, num = u.num;
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Migra a ficha ao abrir o projeto (idempotente; não apaga nem reclassifica nada). */
  var abrirOriginal = IE.abrir;
  IE.abrir = function (id) {
    var ok = abrirOriginal.apply(this, arguments);
    if (ok && IE.P && IE.P.avaliando) { var r = F.migrar(IE.P.avaliando); if (r.mudou) { try { IE.salvar(); } catch (e) {} } }
    return ok;
  };

  var SECOES_NUM = ["area_privativa", "area_construida", "area_comum", "area_total", "area_territorial", "fracao_ideal", "testada", "profundidade", "pavimentos", "andar", "quartos", "suites", "banheiros", "vagas", "idade", "idade_real", "latitude", "longitude", "condominio", "iptu"];

  function opcoes(lista, atualId, extras) {
    var h = lista.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === atualId ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join("");
    (extras || []).forEach(function (x) { h += '<option value="@' + esc(x) + '"' + ("@" + x === atualId ? " selected" : "") + ">" + esc(x) + " (valor existente)</option>"; });
    return h;
  }

  IE.mod.avaliando = function (v) {
    var P = IE.P, A = P.avaliando; A.extras = A.extras || {}; F.migrar(A);
    var tip = A.tipologia_id || "";
    var obsCat = function (campo) {
      var vs = {}, lista = P.amostras || [];
      for (var i = 0; i < lista.length; i++) { var x = lista[i][campo]; if (x != null && String(x).trim() !== "") vs[String(x).trim()] = 1; }
      return Object.keys(vs).slice(0, 30);
    };
    function visivel(k) { return F.campoVisivel(tip, k) ? "" : " hidden"; }
    function txt(k, rot, o) {
      o = o || {};
      return '<label class="f" data-campo="' + k + '"' + visivel(k) + ">" + rot + '<input data-k="' + k + '"' + (o.num ? ' inputmode="decimal" data-num="1"' : "") + (o.max ? ' maxlength="' + o.max + '"' : "") + ' value="' + esc(A[k] == null ? "" : A[k]) + '" placeholder="' + esc(o.ph || "") + '" autocomplete="off">' + (o.dica ? '<small class="dica">' + o.dica + "</small>" : "") + '<span class="erro" role="alert" hidden></span></label>';
    }
    function data(k, rot, iso) {
      return '<label class="f"' + ">" + rot + '<input data-data="' + k + '" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" value="' + esc(F.isoParaBR(iso)) + '" autocomplete="off"><span class="erro" role="alert" hidden></span></label>';
    }
    function tri(k, rot) {
      var e = F.triEstado(A[k]); if (e === undefined) e = null;
      var cod = e === 1 ? "1" : e === 0 ? "0" : "vazio", nm = "tri-" + k;
      var r = function (val, lab) { return '<label class="opt"><input type="radio" name="' + nm + '" value="' + val + '"' + (cod === val ? " checked" : "") + ">" + lab + "</label>"; };
      return '<fieldset class="tri" data-tri="' + k + '"><legend>' + rot + "</legend>" + r("1", "Sim") + r("0", "Não") + r("vazio", "Não informado") + '<small class="cod">Código no modelo: <b>' + (e === 1 ? "1" : e === 0 ? "0" : "vazio") + "</b></small></fieldset>";
    }
    var cidadePesq = (P.params_originais && P.params_originais.cidade) || "", ufPesq = (P.params_originais && P.params_originais.uf) || "";
    var cidadeAv = A.cidade == null ? "" : A.cidade, ufAv = A.uf == null ? "" : A.uf;
    var sugestao = (cidadePesq && (!cidadeAv || (cidadePesq !== cidadeAv))) || (ufPesq && (!ufAv || ufPesq !== ufAv))
      ? '<p class="note" id="sugCidade">Pesquisa de mercado deste projeto: <b>' + esc(cidadePesq) + (ufPesq ? "/" + esc(ufPesq) : "") + '</b>. <button type="button" class="btn sm" id="usaCidade">Usar esses dados</button></p>' : "";

    var padraoExtras = [], pId = A.padrao_id || "";
    if (A.padrao && (pId === "personalizado" || !pId) && !F.padraoId(A.padrao)) padraoExtras.push(String(A.padrao));
    var padraoSel = padraoExtras.length ? "@" + padraoExtras[0] : pId;
    var obsPad = obsCat("padrao").filter(function (c) { return F.padraoId(c) === null && padraoExtras.indexOf(c) < 0; });
    var consExtras = [], cCod = A.conservacao_cod || "";
    if (!cCod && A.conservacao) consExtras.push(String(A.conservacao));
    var consSel = consExtras.length ? "@" + consExtras[0] : cCod;
    var tipExtra = (tip === "outro" && A.tipologia && F.tipologiaId(A.tipologia) === null) ? [] : [];

    var h = '<h2>Imóvel avaliando</h2><p class="note">Preencha o que souber. O modelo só precisa das características que ele usa. Campo vazio fica como não informado.</p>' +
      ((A.revisar || []).length ? '<div class="warnbox" role="status">Valores existentes não reconhecidos foram preservados e precisam de revisão: <b>' + (A.revisar || []).map(function (k) { return esc(k.replace(/_/g, " ")); }).join(", ") + ".</b></div>" : "") +
      '<nav class="ficha-nav" aria-label="Seções da ficha"><a href="#fi-ident">Identificação</a><a href="#fi-fis">Características físicas</a><a href="#fi-pad">Padrão e conservação</a><a href="#fi-bin">Itens (sim ou não)</a><a href="#fi-doc">Documentação</a><a href="#fi-foto">Fotografias</a></nav>' +

      '<section class="card ficha" id="fi-ident"><h3>Identificação e localização</h3>' + sugestao + '<div class="grid2">' +
      txt("identificacao", "Identificação do imóvel", { ph: "Ex.: Apartamento 302, Ed. Aurora" }) +
      '<label class="f">Tipologia<select data-tip>' + '<option value=""' + (tip ? "" : " selected") + ">Selecione</option>" + opcoes(F.TIPOLOGIAS, tip, tipExtra) + "</select></label>" +
      '<label class="f" data-campo="tipologia_outro"' + (tip === "outro" ? "" : " hidden") + ">Especifique a tipologia<input data-k=\"tipologia_outro\" value=\"" + esc(A.tipologia_outro || "") + "\"></label>" +
      txt("endereco", "Endereço (logradouro)") + txt("numero", "Número", { max: 12 }) + txt("complemento", "Complemento") + txt("bairro", "Bairro") +
      '<label class="f">Cidade<input data-k="cidade" value="' + esc(cidadeAv) + '" autocomplete="off"></label>' +
      '<label class="f">UF<select data-k="uf"><option value="">Selecione</option>' + F.UFS.map(function (s) { return '<option' + (s === ufAv ? " selected" : "") + ">" + s + "</option>"; }).join("") + "</select></label>" +
      txt("cep", "CEP", { ph: "00000-000", max: 9 }) +
      txt("latitude", "Latitude (graus decimais)", { ph: "-8,1234", num: true }) + txt("longitude", "Longitude (graus decimais)", { ph: "-34,9012", num: true }) +
      '<label class="f">Finalidade da avaliação<input data-p="finalidade_trabalho" value="' + esc(P.finalidade_trabalho || "") + '" placeholder="Ex.: garantia, compra e venda, perícia"></label>' +
      data("data_ref", "Data de referência da avaliação", P.data_ref) + data("data_vistoria", "Data da vistoria", A.data_vistoria) +
      "</div></section>" +

      '<section class="card ficha" id="fi-fis"><h3>Características físicas</h3><div class="grid2">' +
      txt("area_privativa", "Área privativa (m²)", { num: true }) + txt("area_construida", "Área construída (m²)", { num: true }) + txt("area_comum", "Área comum (m²)", { num: true }) + txt("area_total", "Área total (m²)", { num: true }) +
      txt("area_territorial", "Área do terreno (m²)", { num: true }) + txt("fracao_ideal", "Fração ideal", { num: true, ph: "0,0125" }) + txt("testada", "Testada (m)", { num: true }) + txt("profundidade", "Profundidade (m)", { num: true }) +
      '<label class="f" data-campo="topografia"' + visivel("topografia") + ">Topografia<select data-k=\"topografia\"><option value=\"\">Não informado</option>" + F.TOPOGRAFIAS.filter(function (t) { return t[0] !== "nao_informado"; }).map(function (t) { return '<option value="' + t[1] + '"' + (A.topografia === t[1] ? " selected" : "") + ">" + t[1] + "</option>"; }).join("") + "</select></label>" +
      txt("pavimentos", "Número de pavimentos", { num: true }) + txt("andar", "Andar", { num: true }) + txt("quartos", "Quartos", { num: true }) + txt("suites", "Suítes", { num: true }) + txt("banheiros", "Banheiros", { num: true }) + txt("vagas", "Vagas de garagem", { num: true }) +
      txt("idade", "Idade aparente (anos)", { num: true }) + txt("idade_real", "Idade real (anos), se conhecida", { num: true }) +
      txt("condominio", "Condomínio (R$)", { num: true }) + txt("iptu", "IPTU (R$)", { num: true }) +
      '</div><label class="f" style="margin-top:8px">Características específicas<textarea rows="2" data-k="caracteristicas">' + esc(A.caracteristicas || "") + "</textarea></label></section>" +

      '<details class="card ficha" id="fi-pad"><summary><h3>Padrão construtivo e estado de conservação</h3></summary><div class="grid2">' +
      '<label class="f" data-campo="padrao"' + visivel("padrao") + '>Padrão construtivo<select data-pad><option value=""' + (padraoSel ? "" : " selected") + ">Não informado</option>" + opcoes(F.PADROES.filter(function (p) { return p[0] !== "nao_informado"; }), padraoSel, padraoExtras.concat(obsPad)) + "</select>" +
      '<small class="dica">Classificação do segmento de mercado definida por você; não é escala obrigatória da ABNT e não vira número no modelo sem codificação explícita.</small></label>' +
      '<label class="f" data-campo="padrao_custom"' + (pId === "personalizado" && !padraoExtras.length ? "" : " hidden") + ">Descreva o padrão<input data-k=\"padrao\" data-padcustom value=\"" + esc(pId === "personalizado" ? A.padrao || "" : "") + "\"></label>" +
      '<label class="f" data-campo="conservacao"' + visivel("conservacao") + '>Estado de conservação<select data-cons><option value=""' + (consSel ? "" : " selected") + ">Não informado</option>" + opcoes(F.CONSERVACAO.map(function (c) { return [c[0], c[0] + " — " + c[1]]; }), consSel, consExtras) + "</select>" +
      '<small class="dica">Classificação do estado (rótulos do método de Ross-Heidecke). Não equivale a coeficiente de depreciação, idade aparente, vida útil nem valor residual; o coeficiente só entra no método evolutivo, com fonte e versão da tabela.</small></label>' +
      "</div></details>" +

      '<details class="card ficha" id="fi-bin"><summary><h3>Elevador, piscina e outros itens</h3></summary><p class="note">Escolha Sim, Não ou Não informado. O código usado na modelagem aparece abaixo de cada controle (Sim = 1, Não = 0, Não informado = vazio, que nunca é convertido em zero).</p><div class="tri-grade">' +
      F.BINARIAS.map(function (b) { return tri(b[0], b[1]); }).join("") + "</div></details>" +

      '<details class="card ficha" id="fi-doc"><summary><h3>Documentação imobiliária</h3></summary><p class="note">Todos os campos são opcionais; preencha conforme a finalidade e a documentação disponível.</p><div class="grid2">' +
      txt("matricula", "Número da matrícula") + txt("cartorio", "Cartório de Registro de Imóveis") + txt("inscricao_imobiliaria", "Inscrição imobiliária") + txt("id_cadastral", "Identificação cadastral") + txt("fonte_informacoes", "Fonte das informações") +
      '</div><label class="f" style="margin-top:8px">Observações documentais<textarea rows="2" data-k="obs_documentais">' + esc(A.obs_documentais || "") + "</textarea></label></details>";

    var extras = P.variaveis.filter(function (x) { return x.origem !== "coleta" && x.tipo !== "derivada"; });
    if (extras.length) h += '<section class="card ficha"><h3>Variáveis personalizadas</h3><div class="grid2">' + extras.map(function (x) { return '<label class="f">' + esc(x.nome) + (x.unidade ? " (" + esc(x.unidade) + ")" : "") + '<input data-x="' + esc(x.campo) + '" value="' + esc(A.extras[x.campo] == null ? "" : A.extras[x.campo]) + '"></label>'; }).join("") + "</div></section>";
    h += '<details class="card ficha" id="fi-foto"><summary><h3>Fotografias do avaliando</h3></summary><div id="fotosV8"></div><details class="fv-links"><summary>Links externos de fotografias (opcional)</summary><p class="note">Um link por linha. Os arquivos acima são preferíveis: funcionam sem internet.</p><textarea rows="3" data-k="fotos_txt" style="width:100%;border:1px solid var(--line-2);border-radius:7px;background:var(--surface);padding:6px">' + esc((A.fotos || []).join("\n")) + "</textarea></details></details>";
    v.innerHTML = '<div class="page">' + h + "</div>";

    var fv = $$("#fotosV8", v)[0]; if (window.FotosV8 && fv) window.FotosV8.montar(fv, A, function () { IE.salvar(); }, function (k) { P.historico_projeto.push({ t: u.agora(), tipo: "avaliando", nota: k }); }, u.toast);
    function registrar(k) { P.historico_projeto.push({ t: u.agora(), tipo: "avaliando", nota: k }); IE.salvar(); }
    function erro(el, msg) { var s = el.parentNode.querySelector(".erro"); if (!s) return; s.hidden = !msg; s.textContent = msg || ""; el.setAttribute("aria-invalid", msg ? "true" : "false"); }
    function aplicarTipologia() {
      tip = A.tipologia_id || "";
      $$("[data-campo]", v).forEach(function (l) { var k = l.dataset.campo; if (k === "tipologia_outro" || k === "padrao_custom") return; l.hidden = !F.campoVisivel(tip, k); });
      var o = $$('[data-campo="tipologia_outro"]', v)[0]; if (o) o.hidden = tip !== "outro";
    }

    $$("input[data-k],textarea[data-k],select[data-k]", v).forEach(function (i) {
      i.addEventListener("change", function () {
        var k = i.dataset.k;
        if (k === "fotos_txt") { A.fotos = i.value.split("\n").map(function (x) { return x.trim(); }).filter(Boolean); registrar(k); return; }
        if (i.dataset.num) { var t = i.value.trim(); if (t && num(t) == null) { erro(i, "Informe um número válido (use vírgula ou ponto)."); return; } erro(i, ""); }
        if (k === "cep" && i.value.trim() && !/^\d{5}-?\d{3}$/.test(i.value.trim())) { erro(i, "CEP no formato 00000-000."); return; } else if (k === "cep") erro(i, "");
        if (i.dataset.padcustom != null) return;
        A[k] = i.value; registrar(k);
      });
    });
    $$("input[data-p]", v).forEach(function (i) { i.addEventListener("change", function () { P[i.dataset.p] = i.value; registrar(i.dataset.p); }); });
    $$("input[data-data]", v).forEach(function (i) {
      i.addEventListener("change", function () {
        var iso = F.brParaISO(i.value);
        if (iso === null) { erro(i, "Data inválida. Use dd/mm/aaaa."); return; }
        erro(i, ""); var k = i.dataset.data;
        if (k === "data_ref") { if (iso) P.data_ref = iso; else { erro(i, "A data de referência é necessária para a avaliação."); return; } } else A[k] = iso;
        registrar(k);
      });
    });
    $$("input[data-x]", v).forEach(function (i) { i.addEventListener("change", function () { A.extras[i.dataset.x] = i.value; IE.salvar(); }); });
    $$("fieldset[data-tri]", v).forEach(function (f) {
      f.addEventListener("change", function (e) {
        var val = e.target.value, k = f.dataset.tri;
        A[k] = val === "1" ? 1 : val === "0" ? 0 : null;
        f.querySelector(".cod b").textContent = val === "vazio" ? "vazio" : val;
        registrar(k);
      });
    });
    var selTip = $$("[data-tip]", v)[0];
    selTip.addEventListener("change", function () {
      var id = selTip.value; A.tipologia_id = id;
      var rot = F.TIPOLOGIAS.filter(function (t) { return t[0] === id; })[0];
      if (id && id !== "outro") { A.tipologia = rot[1]; } else if (id === "outro") { A.tipologia = A.tipologia_outro || ""; } else A.tipologia = "";
      aplicarTipologia(); registrar("tipologia");
    });
    var outroT = $$('[data-k="tipologia_outro"]', v)[0];
    if (outroT) outroT.addEventListener("change", function () { A.tipologia_outro = outroT.value; if (A.tipologia_id === "outro") A.tipologia = outroT.value; });
    var selPad = $$("[data-pad]", v)[0], campoPad = $$('[data-campo="padrao_custom"]', v)[0], inPad = $$("[data-padcustom]", v)[0];
    selPad.addEventListener("change", function () {
      var val = selPad.value;
      if (val.charAt(0) === "@") { A.padrao = val.slice(1); A.padrao_id = F.padraoId(A.padrao) || "personalizado"; campoPad.hidden = true; }
      else if (val === "personalizado") { A.padrao_id = "personalizado"; A.padrao = inPad.value; campoPad.hidden = false; inPad.focus(); }
      else if (!val) { A.padrao_id = ""; A.padrao = ""; campoPad.hidden = true; }
      else { var p = F.PADROES.filter(function (x) { return x[0] === val; })[0]; A.padrao_id = val; A.padrao = p[1]; campoPad.hidden = true; }
      registrar("padrao");
    });
    inPad.addEventListener("change", function () { A.padrao = inPad.value; A.padrao_id = "personalizado"; registrar("padrao"); });
    var selCons = $$("[data-cons]", v)[0];
    selCons.addEventListener("change", function () {
      var val = selCons.value;
      if (val.charAt(0) === "@") { A.conservacao = val.slice(1); A.conservacao_cod = F.conservacaoCod(A.conservacao) || ""; }
      else if (!val) { A.conservacao_cod = ""; A.conservacao = ""; }
      else { var c = F.CONSERVACAO.filter(function (x) { return x[0] === val; })[0]; A.conservacao_cod = val; A.conservacao = c[1]; }
      registrar("conservacao");
    });
    var bt = $$("#usaCidade", v)[0];
    if (bt) bt.addEventListener("click", function () {
      if (cidadePesq) A.cidade = cidadePesq; if (ufPesq) A.uf = ufPesq; registrar("cidade"); IE.mod.avaliando(v);
    });
    $$(".ficha-nav a", v).forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); var alvo = v.querySelector(a.getAttribute("href")); if (alvo && alvo.tagName === "DETAILS") alvo.open = true; if (alvo) alvo.scrollIntoView({ block: "start" }); }); });
  };
})(window.IE, window.FichaV8);
