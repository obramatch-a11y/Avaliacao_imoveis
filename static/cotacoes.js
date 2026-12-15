// Cotações de fornecedores (P04). Funções puras: não buscam preço, não inventam preço e não escolhem sozinhas.
(() => {
  "use strict";
  const MIN_COTACOES = 3; // regra de prática de orçamentação pública; o usuário pode registrar menos e o aviso permanece
  const mediana = (v) => {
    const s = [...v].sort((a, b) => a - b), m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  };
  const dia = (x) => (/^\d{4}-\d{2}-\d{2}$/.test(x || "") && !Number.isNaN(Date.parse(x)) ? x : null);
  /** cot: [{fornecedor, preco, data, validade?, frete_incluso?, observacao?}]. Preço ≤ 0, ausente ou não numérico é descartado e listado. */
  function analisar(cot, hoje) {
    const ref = dia(hoje);
    if (!ref) throw new Error("Informe a data de hoje (AAAA-MM-DD).");
    const validas = [], descartadas = [];
    for (const c of cot || []) {
      const motivos = [];
      if (!String(c?.fornecedor ?? "").trim()) motivos.push("fornecedor não identificado");
      if (typeof c?.preco !== "number" || !Number.isFinite(c.preco) || c.preco <= 0) motivos.push("preço ausente ou inválido");
      if (!dia(c?.data)) motivos.push("data da cotação ausente");
      else if (c.data > ref) motivos.push("data da cotação no futuro");
      if (c?.validade && (!dia(c.validade) || c.validade < ref)) motivos.push("cotação vencida ou validade inválida");
      (motivos.length ? descartadas.push({ ...c, motivos }) : validas.push(c));
    }
    const precos = validas.map((c) => c.preco);
    const avisos = [];
    if (validas.length < MIN_COTACOES) avisos.push(`Apenas ${validas.length} cotação(ões) válida(s); o mínimo recomendado é ${MIN_COTACOES}.`);
    if (new Set(validas.map((c) => c.frete_incluso === true)).size > 1) avisos.push("Cotações misturam preço com e sem frete: comparar só depois de padronizar.");
    const menor = validas.length ? validas.reduce((a, b) => (b.preco < a.preco ? b : a)) : null;
    const med = precos.length ? mediana(precos) : null;
    if (precos.length >= 3 && menor.preco < 0.7 * med) avisos.push("O menor preço está mais de 30% abaixo da mediana: confirmar escopo e condições antes de adotar.");
    return {
      validas: validas.length, descartadas, avisos,
      menor: menor && { fornecedor: menor.fornecedor, preco: menor.preco },
      mediana: med, media: precos.length ? precos.reduce((a, b) => a + b, 0) / precos.length : null,
      sugestao_adotavel: validas.length >= MIN_COTACOES, // sugestão nunca é adoção: quem adota é o orçamentista, com justificativa
    };
  }
  const api = { analisar, MIN_COTACOES };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.cotacoes = api;
})();
