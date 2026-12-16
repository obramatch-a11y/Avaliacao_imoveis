// Mede top-1 e top-5 da busca (static/correspondencia.js) contra a base ouro derivada.
// Uso: node scripts/avaliar_busca_ouro.cjs refs.json pares.json [saida.json]
const fs = require("fs"), find = require("../static/correspondencia.js");
const refs = JSON.parse(fs.readFileSync(process.argv[2])).map(([code, desc, unit, group, price]) => ({ code, desc, unit, group, price }));
const ouro = JSON.parse(fs.readFileSync(process.argv[3]));
const por = {}, falhas = [];
const soma = (k, f) => { const o = (por[k] ||= { n: 0, top1: 0, top5: 0 }); o.n++; if (f.pos === 1) o.top1++; if (f.pos) o.top5++; };
for (const p of ouro.pares) {
  const top = find({ desc: p.consulta, unit: p.unidade }, refs);
  const pos = top.findIndex((x) => x.code === p.esperado) + 1;
  soma(p.estilo, { pos }); soma("TOTAL", { pos });
  if (pos !== 1) falhas.push({ consulta: p.consulta, esperado: p.esperado, posicao: pos || null, primeiro: top[0]?.code });
}
for (const o of Object.values(por)) { o.top1_pct = +(100 * o.top1 / o.n).toFixed(1); o.top5_pct = +(100 * o.top5 / o.n).toFixed(1); }
const saida = { meta: ouro.meta, resultado: por, falhas_amostra: falhas.slice(0, 15) };
if (process.argv[4]) fs.writeFileSync(process.argv[4], JSON.stringify(saida, null, 1));
console.log(JSON.stringify(por, null, 1));
