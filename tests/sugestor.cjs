const test = require("node:test"), assert = require("node:assert/strict");
const S = require("../static/sugestor.js");
let s = 7; const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296, gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
const V = (nome, campo, tipo, papel = "ignorar", x = {}) => ({ nome, campo, tipo, papel, transformacao: "nenhuma", ...x });
const niv = { A: 0, B: .02, C: .3, D: .33, E: .62, F: .6 };
const regs = Array.from({ length: 80 }, (_, i) => { const a = 40 + 200 * rnd(), b = "ABCDEF"[Math.floor(rnd() * 6)], vg = Math.floor(rnd() * 4);
  return { id: i + 1, area: a, bairro: i < 3 ? null : b, vagas: vg, sorte: rnd() * 10, padrao: i < 20 ? "x" + (i % 3) : null, piscina: i === 0 ? 1 : 0, y: Math.exp(9 - .3 * Math.log(a) + niv[b] + .06 * vg + .05 * gauss()) }; });
const vars = [V("Preço", "y", "continua", "dependente"), V("Área", "area", "continua", "independente"), V("Bairro", "bairro", "nominal"), V("Vagas", "vagas", "discreta"), V("Sorte", "sorte", "continua"), V("Padrão", "padrao", "nominal"), V("Piscina", "piscina", "dicotomica")];
const busca = (B, op) => { const g = S.procurar(B, op); let r; while (!(r = g.next()).done); return r.value; };

test("falta de dado não derruba a busca: separa imóveis e explica variáveis de fora", () => {
  const B = S.preparar(regs, vars);
  assert.equal(B.y.length, 77); assert.deepEqual(B.semDado, [1, 2, 3]);
  assert.deepEqual(B.C.map((c) => c.nome), ["Área", "Bairro", "Vagas", "Sorte"]);
  assert.match(B.fora.find((f) => f.nome === "Padrão").motivo, /20 de 80/);
  assert.equal(B.fora.find((f) => f.nome === "Piscina").tipo, "rara");
});
test("acha as variáveis verdadeiras, deixa a sorteada fora e melhora o modelo atual", () => {
  const B = S.preparar(regs, vars), r = busca(B), m = S.escolher(r.achados)[0], a = S.atual(B, vars);
  assert.ok(r.testados > 50);
  assert.deepEqual(m.xs.map((x) => x.c.nome).sort(), ["Bairro", "Vagas", "Área"]);
  assert.ok(m.erroPct < 8); assert.ok(m.erroPct < S.validar(B, a, r.S).erroPct / 2);
  const nv = S.aplicar(B, m, vars), b = nv.find((v) => v.nome === "Bairro");
  assert.equal(b.tipo, "ordinal"); assert.equal(b.mapa.A, b.mapa.B); assert.ok(b.mapa.E > b.mapa.C && b.mapa.C > b.mapa.A); assert.ok(b.justificativa);
  assert.equal(nv.find((v) => v.nome === "Sorte").papel, "ignorar"); assert.equal(vars[2].tipo, "nominal");
});
test("dados sem relação não ganham erro bom por causa dos códigos", () => {
  const R = regs.map((r) => ({ ...r, bairro: "b" + (r.id % 25), y: 5000 * Math.exp(.3 * gauss()) })), B = S.preparar(R, vars, { "Área": "nunca", Vagas: "nunca", Sorte: "nunca" }), r = busca(B);
  const e = Math.min(...r.achados.map((m) => m.erroPct)); assert.ok(e > 22, "erro honesto: " + e);
});
test("respeita sempre e nunca", () => {
  const B = S.preparar(regs, vars, { Sorte: "sempre", Bairro: "nunca" }), r = busca(B);
  assert.ok(r.achados.length && r.achados.every((m) => m.xs.some((x) => x.c.nome === "Sorte") && !m.xs.some((x) => x.c.nome === "Bairro")));
});
test("anúncio com zero a mais aparece como suspeito", () => {
  const R = regs.map((r) => (r.id === 40 ? { ...r, y: r.y * 10 } : r)), B = S.preparar(R, vars), r = busca(B), e = S.escolher(r.achados);
  assert.equal(S.suspeitos(B, e)[0].id, 40);
});
test("valor-p confere com a tabela t", () => { assert.ok(Math.abs(S.pT(2.0, 60) - .05003) < 1e-4); assert.ok(Math.abs(S.pT(1.812, 10) - .1) < 2e-4); });
