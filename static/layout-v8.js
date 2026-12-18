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
