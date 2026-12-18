/* Suficiência amostral e estados educativos (V8).
   Parte pura (testável em Node): contagens e mínimos por grau. Parte de interface: orienta telas vazias e bloqueia ações sem pré-requisito. */
(function (root) {
  "use strict";
  /* Critério quantitativo de regressão linear — ABNT NBR 14653-2:2011, Tabela 1, item 2 (confirme a edição vigente). */
  var MULT = { I: 3, II: 4, III: 6 };

  function minimos(k) { var o = {}; Object.keys(MULT).forEach(function (g) { o[g] = MULT[g] * (k + 1); }); return o; }

  function resumo(c) {
    var k = Math.max(0, c.k | 0), n = Math.max(0, c.usadas | 0), mins = minimos(k), deficit = {}, grau = null;
    Object.keys(mins).forEach(function (g) { deficit[g] = Math.max(0, mins[g] - n); });
    ["III", "II", "I"].some(function (g) { if (n >= mins[g]) { grau = g; return true; } return false; });
    return { cadastradas: c.cadastradas | 0, validas: c.validas | 0, usadas: n, k: k, minimos: mins, deficit: deficit, grauQuantitativo: grau, semGrausDeLiberdade: n <= k + 1 };
  }

  /* Por que a análise estatística não pode rodar agora. Retorna null quando não há bloqueio. */
  function bloqueio(c) {
    if (!c.cadastradas) return { codigo: "vazia", motivo: "Sua base amostral ainda está vazia.", acao: "base" };
    if (!c.usadas) return { codigo: "sem_uso", motivo: "Nenhuma amostra está marcada para a análise.", acao: "base" };
    if (!c.temDependente) return { codigo: "sem_dependente", motivo: "Defina a variável dependente do modelo.", acao: "variaveis" };
    if (!c.k) return { codigo: "sem_independente", motivo: "Escolha ao menos uma variável independente.", acao: "variaveis" };
    if (c.usadas <= c.k + 1) return { codigo: "sem_gl", motivo: "Há " + c.usadas + " amostra(s) para k = " + c.k + ": não existem graus de liberdade para estimar o modelo.", acao: "base" };
    return null;
  }

  var api = { MULT: MULT, minimos: minimos, resumo: resumo, bloqueio: bloqueio };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  root.SufV8 = api;

  var IE = root.IE; if (!IE) return;
  var u = IE.u, esc = u.esc, num = u.num;
  var $ = function (s, r) { return (r || document).querySelector(s); };

  function contagens() {
    var P = IE.P, L = P.amostras || [];
    var validas = L.filter(function (a) { return num(a.valor_total) != null && num(a.area_privativa) > 0; });
    var marcadas = validas.filter(function (a) { return a.usar; });
    var vs = (P.variaveis || []);
    return { cadastradas: L.length, validas: validas.length, usadas: marcadas.length,
      k: vs.filter(function (x) { return x.papel === "independente"; }).length, temDependente: vs.some(function (x) { return x.papel === "dependente"; }) };
  }

  function acaoHtml(b) {
    return b.acao === "variaveis" ? '<a class="btn pri" href="#variaveis">Definir variáveis</a>' : b.codigo === "sem_uso" || b.codigo === "sem_gl" ? '<a class="btn pri" href="#base">Selecionar amostras na base</a>' : "";
  }

  function cartaoVazio(c) {
    var vazia = !c.cadastradas;
    var h = '<section class="card vazio-v8" role="region" aria-label="' + (vazia ? "Base amostral vazia" : "Sem amostras na análise") + '"><h3>' + (vazia ? "Sua base amostral ainda está vazia." : "Nenhuma amostra está marcada para a análise.") + "</h3>" +
      "<p>" + (vazia ? "Adicione elementos de mercado para iniciar a análise e verificar a suficiência dos dados." : "Há " + c.cadastradas + " amostra(s) cadastrada(s), mas nenhuma válida está marcada em <b>Usar</b>. Marque na base amostral as que farão parte do modelo.") + '</p><div class="acoes">' +
      (vazia ? '<button type="button" class="btn pri" data-v8="add">Adicionar amostra</button><button type="button" class="btn" data-v8="imp">Importar planilha</button><a class="btn" href="#pesquisa">Pesquisar imóveis</a>' : '<a class="btn pri" href="#base">Ir para a base amostral</a>') +
      '<button type="button" class="btn" data-v8="ent">Entender a suficiência amostral</button></div></section>';
    return h;
  }

  function explicar() {
    var d = document.getElementById("sufExplica");
    if (!d) {
      d = document.createElement("dialog"); d.id = "sufExplica"; d.setAttribute("aria-labelledby", "sufExT");
      d.innerHTML = '<form method="dialog"><h3 id="sufExT">Suficiência amostral</h3>' +
        "<p><b>n</b> é a quantidade de dados efetivamente utilizados no modelo, depois de descartar amostras sem preço, sem área ou desmarcadas. <b>k</b> é a quantidade de variáveis independentes consideradas.</p>" +
        "<p>Para regressão linear, a quantidade mínima de dados varia com o grau de fundamentação pretendido (ABNT NBR 14653-2:2011, Tabela 1, item 2):</p>" +
        "<ul><li>Grau I: n ≥ 3(k+1)</li><li>Grau II: n ≥ 4(k+1)</li><li>Grau III: n ≥ 6(k+1)</li></ul>" +
        "<p>Atingir o mínimo é condição necessária, mas não suficiente: o enquadramento no grau também depende dos demais itens da norma (variáveis, extrapolação, significância e precisão). Por isso este aplicativo nunca declara o grau apenas pelo tamanho da amostra. Confirme a edição vigente da norma.</p>" +
        '<button class="btn pri">Fechar</button></form>';
      document.body.appendChild(d);
    }
    d.showModal();
  }

  function aoClicar(e) {
    var b = e.target.closest("[data-v8]"); if (!b) return;
    var a = b.dataset.v8;
    if (a === "ent") return explicar();
    if (a === "add") { location.hash = "base"; var t = 0, iv = setInterval(function () { var g = $("#gAdd"); if (g || ++t > 30) { clearInterval(iv); if (g) g.click(); } }, 60); }
    if (a === "imp") { location.hash = "pesquisa"; var t2 = 0, iv2 = setInterval(function () { var g = $("#iArq"); if (g || ++t2 > 30) { clearInterval(iv2); if (g) { g.scrollIntoView({ block: "center" }); g.focus(); } } }, 60); }
  }
  document.addEventListener("click", aoClicar);

  function painelPrevio(el, c) {
    var r = resumo(c), cel = function (g) { var ok = r.deficit[g] === 0; return '<div class="g ' + (ok ? "ok" : "") + '"><span class="note">Grau ' + g + ": " + MULT[g] + "×(k+1)</span><br><b>" + r.minimos[g] + "</b> " + (ok ? "✓" : '<span class="chip bad">faltam ' + r.deficit[g] + "</span>") + "</div>"; };
    el.innerHTML = '<div class="sufi"><div class="g"><span class="note">Cadastradas</span><br><b>' + r.cadastradas + '</b></div><div class="g"><span class="note">Válidas (preço e área)</span><br><b>' + r.validas + '</b></div><div class="g"><span class="note">Marcadas para uso (n)</span><br><b>' + r.usadas + '</b></div><div class="g"><span class="note">Variáveis independentes (k)</span><br><b>' + r.k + "</b></div>" +
      ["I", "II", "III"].map(cel).join("") + "</div>" +
      '<p class="note" style="margin-top:6px">Prévia antes do ajuste. A quantidade efetivamente utilizada será confirmada ao ajustar o modelo (amostras com variáveis ausentes saem da matriz). O mínimo é condição necessária, não suficiente, para o grau de fundamentação; os demais requisitos da NBR 14653-2 também precisam ser atendidos. <button type="button" class="btn sm" data-v8="ent">Entender a suficiência amostral</button></p>';
  }

  function decorar(v, id) {
    var c = contagens(), page = $(".page", v); if (!page) return;
    var bloq = bloqueio(c);
    var antigo = $(".vazio-v8", v); if (antigo) antigo.remove();
    if (bloq && (bloq.codigo === "vazia" || bloq.codigo === "sem_uso")) page.insertAdjacentHTML("afterbegin", cartaoVazio(c));
    if (id === "modelo") {
      var go = $("#moGo", v), suf = $("#moSuf", v);
      var motivo = $("#moMotivo", v);
      if (!motivo && go) { motivo = document.createElement("div"); motivo.id = "moMotivo"; motivo.className = "warnbox"; motivo.setAttribute("role", "status"); go.closest("p").after(motivo); }
      if (go) {
        go.disabled = !!bloq; go.setAttribute("aria-disabled", bloq ? "true" : "false");
        if (bloq) go.setAttribute("aria-describedby", "moMotivo"); else go.removeAttribute("aria-describedby");
        motivo.hidden = !bloq;
        if (bloq) motivo.innerHTML = esc(bloq.motivo) + " " + acaoHtml(bloq);
      }
      if (suf && !$(".sufi", suf) && c.cadastradas) painelPrevio(suf, c);
    }
  }

  var envolve = function (id) {
    var orig = IE.mod[id]; if (!orig || orig._v8) return;
    var nova = function (v) {
      var r = orig.apply(this, arguments);
      try { decorar(v, id); } catch (e) { console.error(e); }
      return r;
    };
    nova._v8 = true; IE.mod[id] = nova;
  };
  ["modelo", "matriz", "exploratoria"].forEach(envolve);
  /* Reavalia bloqueios quando o avaliador muda variáveis ou amostras (um único ouvinte para todas as renderizações). */
  function rever() { setTimeout(function () { var v = $("#view"); if (IE.atual === "modelo" && IE.P && v && $("#moGo", v)) { try { decorar(v, "modelo"); } catch (e) { } } }, 0); }
  document.addEventListener("change", rever); document.addEventListener("click", function (e) { if (e.target.closest("#view .btn")) rever(); });
})(typeof window !== "undefined" ? window : globalThis);
