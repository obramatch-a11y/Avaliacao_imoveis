const test = require("node:test"), assert = require("node:assert/strict");
const E = require("../static/codigos-alocados.js");
const dados = [["A", 100], ["A", 110], ["B", 500], ["C", 105], ["D", 510], ["E", 900], ["", 1]].map(([cat, y]) => ({ cat, y }));

test("categorias contam amostras e ignoram vazios", () => {
  const c = E.categorias(dados);
  assert.deepEqual(c.map((x) => [x.cat, x.n]), [["A", 2], ["B", 1], ["C", 1], ["D", 1], ["E", 1]]);
  assert.equal(c[0].med, 105);
});
test("sugestão agrupa preços parecidos em códigos consecutivos e crescentes", () => {
  assert.deepEqual(E.sugerir(E.categorias(dados), 3), { A: 1, C: 1, B: 2, D: 2, E: 3 });
  assert.deepEqual(E.sugerir(E.categorias(dados).slice(0, 2), 5), { A: 1, B: 2 });
});
test("escala incompleta, constante ou sem critério não é salva", () => {
  const c = E.categorias(dados.slice(0, 3));
  assert.match(E.conferir(c, { A: 1 }, "x"), /Falta o código de: B/);
  assert.match(E.conferir(c, { A: 1, B: 1 }, "x"), /iguais/);
  assert.match(E.conferir(c, { A: 1, B: 2 }, " "), /critério/);
  assert.match(E.conferir(c, { A: 1, B: 1.5 }, "x"), /inteiros/);
  assert.equal(E.conferir(c, { A: 1, B: 2 }, "x"), "");
  assert.equal(E.conferir(c, { A: 1200.5, B: 900 }, "Censo", true), "");
});
