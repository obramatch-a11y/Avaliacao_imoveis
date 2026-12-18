/* V8 — rótulos de coluna para o modo cartão das tabelas (data-th). Não altera conteúdo nem dados. */
(function () {
  "use strict";
  function anotar(raiz) {
    (raiz || document).querySelectorAll("table.t-cards").forEach(function (t) {
      var cab = Array.prototype.map.call(t.querySelectorAll("thead th"), function (th) { return th.textContent.trim(); });
      t.querySelectorAll("tbody tr").forEach(function (tr) {
        Array.prototype.forEach.call(tr.children, function (td, i) { if (!td.hasAttribute("data-th")) td.setAttribute("data-th", cab[i] || ""); });
      });
    });
  }
  var timer = null, alvo = document.getElementById("view");
  if (!alvo) return;
  new MutationObserver(function () { clearTimeout(timer); timer = setTimeout(function () { anotar(alvo); }, 30); }).observe(alvo, { childList: true, subtree: true });
  anotar(alvo);
})();

/* V8 — seletor de arquivo em português. O input nativo continua presente (formato, seleção múltipla e erros preservados);
   apenas a apresentação é substituída por um botão e um texto de situação acessíveis. */
(function () {
  "use strict";
  function melhorar(inp) {
    if (inp.dataset.fx || inp.hidden || inp.closest("label.btn")) return;
    inp.dataset.fx = "1";
    var id = "fx" + Math.random().toString(36).slice(2, 8);
    var caixa = document.createElement("span"); caixa.className = "fx";
    var bt = document.createElement("button"); bt.type = "button"; bt.className = "btn"; bt.textContent = inp.multiple ? "Selecionar arquivos" : "Selecionar arquivo";
    var nome = document.createElement("span"); nome.className = "fx-nome"; nome.id = id; nome.setAttribute("aria-live", "polite"); nome.textContent = inp.multiple ? "Nenhum arquivo selecionado" : "Nenhum arquivo selecionado";
    bt.setAttribute("aria-describedby", id);
    var rot = inp.getAttribute("aria-label") || (inp.labels && inp.labels[0] && inp.labels[0].firstChild && inp.labels[0].firstChild.textContent.trim());
    if (rot) bt.setAttribute("aria-label", (inp.multiple ? "Selecionar arquivos: " : "Selecionar arquivo: ") + rot);
    caixa.append(bt, nome);
    inp.classList.add("fx-input"); inp.tabIndex = -1; inp.setAttribute("aria-hidden", "true");
    inp.after(caixa); caixa.prepend(inp);
    bt.addEventListener("click", function () { inp.click(); });
    function atualizar() {
      var n = inp.files ? inp.files.length : 0;
      nome.textContent = n === 0 ? "Nenhum arquivo selecionado" : n === 1 ? inp.files[0].name : n + " arquivos selecionados";
    }
    inp.addEventListener("change", atualizar);
    inp.addEventListener("input", atualizar);
    new MutationObserver(atualizar).observe(inp, { attributes: true });
    inp.form && inp.form.addEventListener("reset", function () { setTimeout(atualizar, 0); });
  }
  function varrer() { document.querySelectorAll('input[type=file]').forEach(melhorar); }
  var t2 = null;
  new MutationObserver(function () { clearTimeout(t2); t2 = setTimeout(varrer, 30); }).observe(document.body, { childList: true, subtree: true });
  varrer();
  /* Programaticamente limpo (ex.: value = "") não dispara evento; revalida ao ganhar foco de volta. */
  document.addEventListener("focusin", function () { document.querySelectorAll("input.fx-input").forEach(function (i) { i.dispatchEvent(new Event("input")); }); });
})();
