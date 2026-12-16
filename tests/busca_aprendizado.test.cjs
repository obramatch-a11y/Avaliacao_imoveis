// Aprendizado por confirmação: a descrição confirmada antes traz o código confirmado em primeiro.
const test = require("node:test"), assert = require("node:assert");
const find = require("../static/correspondencia.js");
const refs = [
  { code: "1", desc: "PINTURA LATEX ACRILICA PREMIUM, APLICACAO MANUAL EM PAREDES, DUAS DEMAOS", unit: "M2", price: 20 },
  { code: "2", desc: "PINTURA LATEX ACRILICA ECONOMICA, APLICACAO MANUAL EM PAREDES, DUAS DEMAOS", unit: "M2", price: 15 },
  { code: "3", desc: "CHAPISCO APLICADO EM ALVENARIAS E ESTRUTURAS DE CONCRETO INTERNAS", unit: "M2", price: 5 },
];
test("sem aprendizado, segue a similaridade", () => {
  const r = find({ desc: "pintura acrilica parede", unit: "m2" }, refs);
  assert.ok(r.length >= 2);
});
test("código confirmado antes vem em primeiro, com aviso", () => {
  const chave = find.chaveAprendida("pintura acrilica parede", "m2");
  const r = find({ desc: "Pintura acrílica  parede", unit: "M2" }, refs, 5, { aprendidos: { [chave]: "2" } });
  assert.strictEqual(r[0].code, "2");
  assert.match(r[0].reason, /já confirmou/);
});
test("aprendizado de outra unidade não vale", () => {
  const chave = find.chaveAprendida("pintura acrilica parede", "un");
  const r = find({ desc: "pintura acrilica parede", unit: "m2" }, refs, 5, { aprendidos: { [chave]: "3" } });
  assert.notStrictEqual(r[0].code, "3");
});
test("uso no PNCP só desempata", () => {
  const a = find({ desc: "pintura latex acrilica aplicacao manual paredes duas demaos", unit: "m2" }, refs);
  const b = find({ desc: "pintura latex acrilica aplicacao manual paredes duas demaos", unit: "m2" }, refs, 5, { uso: { 2: 50 } });
  assert.ok(Math.abs(a[0].score - b[0].score) < 1e-9);
});
