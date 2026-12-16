// Mede quanto UMA pergunta de desambiguação recupera do top-1 na base ouro.
// Usuário simulado conservador: entre os termos mostrados (até 6), escolhe o PRIMEIRO que é verdadeiro para o serviço
// dele (consta da descrição do código esperado). Não escolhe o "melhor" termo. Sem termo verdadeiro, nada muda.
// Até RODADAS perguntas (padrão 3): a cada uma o usuário escolhe o primeiro termo verdadeiro e a busca é refeita.
// Uso: node scripts/avaliar_desambiguacao.cjs refs.json pares.json [rodadas]
const fs = require("fs"), B = require("../static/correspondencia.js");
const refs = JSON.parse(fs.readFileSync(process.argv[2])).map(([code, desc, unit, group, price]) => ({ code, desc, unit, group, price }));
const ouro = JSON.parse(fs.readFileSync(process.argv[3]));
const porCodigo = new Map(refs.map((r) => [r.code, r]));
const est = {}, RODADAS = +(process.argv[4] || 3);
for (const p of ouro.pares) {
  if (!porCodigo.has(p.esperado)) continue;
  const item = { desc: p.consulta, unit: p.unidade };
  const top = B(item, refs);
  const o = (est[p.estilo] ||= { n: 0, top1: 0 });
  o.n++;
  if (top[0]?.code === p.esperado) { o.top1++; continue; }
  let atual = item;
  for (let r = 1; r <= RODADAS; r++) {
    const termos = B.termosQueSeparam(atual, refs);
    const verdadeiro = termos.find((t) => t.candidatos.includes(p.esperado));
    if (!verdadeiro) break;
    o["perguntas_" + r] = (o["perguntas_" + r] || 0) + 1;
    atual = { ...atual, desc: atual.desc + " " + verdadeiro.termo };
    if (B(atual, refs)[0]?.code === p.esperado) { o["acerto_ate_" + r] = (o["acerto_ate_" + r] || 0) + 1; break; }
  }
}
const tot = { n: 0, top1: 0 };
for (const o of Object.values(est)) for (const [k, v] of Object.entries(o)) tot[k] = (tot[k] || 0) + v;
est.TOTAL = tot;
for (const o of Object.values(est)) {
  let acum = o.top1;
  o.top1_pct = +(100 * o.top1 / o.n).toFixed(1);
  for (let r = 1; r <= RODADAS; r++) { acum += o["acerto_ate_" + r] || 0; o[`top1_com_ate_${r}_pergunta(s)_pct`] = +(100 * acum / o.n).toFixed(1); }
}
console.log(JSON.stringify(est, null, 1));
