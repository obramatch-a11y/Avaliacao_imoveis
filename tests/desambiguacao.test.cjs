// Desambiguação da busca SINAPI: termos que separam candidatos e refino pela escolha do usuário.
const test = require("node:test");
const assert = require("node:assert");
const B = require("../static/correspondencia.js");

const refs = [
  { code: "1", desc: "EMBOÇO OU MASSA ÚNICA EM ARGAMASSA TRAÇO 1:2:8, PREPARO MECÂNICO, APLICADA MANUALMENTE EM PAREDES INTERNAS", unit: "M2", price: 30 },
  { code: "2", desc: "EMBOÇO OU MASSA ÚNICA EM ARGAMASSA TRAÇO 1:2:8, PREPARO MECÂNICO, APLICADA COM PROJETOR EM PAREDES INTERNAS", unit: "M2", price: 28 },
  { code: "3", desc: "EMBOÇO OU MASSA ÚNICA EM ARGAMASSA TRAÇO 1:2:8, PREPARO MANUAL, APLICADA MANUALMENTE EM FACHADA", unit: "M2", price: 35 },
];

test("termos que separam vêm só do que distingue os candidatos e não repetem o pedido", () => {
  const ts = B.termosQueSeparam({ desc: "emboço massa única 1:2:8", unit: "M2" }, refs);
  const termos = ts.map((t) => t.termo);
  assert.ok(termos.includes("manualmente") && termos.includes("fachada") && ts.length <= 6);
  assert.ok(!termos.includes("emboco") && !termos.includes("argamassa"));   // comuns a todos ou já no pedido
  assert.ok(ts.every((t) => t.candidatos.length < 3));
});

test("escolher um termo refaz a busca e põe o candidato certo em primeiro", () => {
  const item = { desc: "emboço massa única 1:2:8", unit: "M2" };
  assert.equal(B.refinar(item, refs, "projetor")[0].code, "2");
  assert.equal(B.refinar(item, refs, "fachada")[0].code, "3");
});

test("candidato único não gera pergunta; limite de candidatos respeitado", () => {
  assert.deepEqual(B.termosQueSeparam({ desc: "algo inexistente xyz", unit: "M2" }, refs), []);
  assert.ok(B({ desc: "emboço massa única", unit: "M2" }, refs, 2).length <= 2);
});
