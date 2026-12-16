(() => {
  const root = document.querySelector("#oficinaCub");
  if (!root) return;
  const form = root.querySelector("form");
  const output = root.querySelector("output");
  form.onsubmit = event => {
    event.preventDefault();
    const area = form.elements.areaEq.valueAsNumber;
    const extra = form.elements.extras.valueAsNumber;
    const custo = 2575.15 * area + extra;
    const fmt = n => n.toLocaleString("pt-BR", {style:"currency", currency:"BRL"});
    const correto = Math.abs(form.elements.resposta.valueAsNumber - custo) < 0.005;
    output.textContent = (correto ? "Correto. " : "Revise as unidades. ") +
      fmt(2575.15) + "/m² × " + area.toLocaleString("pt-BR") + " m² + " + fmt(extra) +
      " = " + fmt(custo) + ". No Excel, use =ARRED(2575,15*A2+B2;2), com área em A2 e extras em B2. " +
      "Antes de avançar, identifique quais parcelas já estão no CUB e justifique a área equivalente.";
  };
})();
