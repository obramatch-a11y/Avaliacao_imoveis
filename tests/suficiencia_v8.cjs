const test = require("node:test"), assert = require("node:assert/strict");
const S = require("../static/suficiencia-v8.js");

test("mínimos por grau seguem 3(k+1), 4(k+1) e 6(k+1)", () => {
  assert.deepEqual(S.minimos(2), { I: 9, II: 12, III: 18 });
  assert.deepEqual(S.minimos(0), { I: 3, II: 4, III: 6 });
});
test("déficit e grau quantitativo; mínimo não declara enquadramento", () => {
  const r = S.resumo({ cadastradas: 20, validas: 15, usadas: 12, k: 2 });
  assert.equal(r.grauQuantitativo, "II"); assert.deepEqual(r.deficit, { I: 0, II: 0, III: 6 });
  assert.equal(S.resumo({ cadastradas: 0, validas: 0, usadas: 0, k: 1 }).grauQuantitativo, null);
});
test("bloqueios com motivo e ação", () => {
  const ok = { cadastradas: 10, usadas: 8, temDependente: true, k: 2 };
  assert.equal(S.bloqueio(ok), null);
  assert.equal(S.bloqueio({ ...ok, cadastradas: 0, usadas: 0 }).codigo, "vazia");
  assert.equal(S.bloqueio({ ...ok, usadas: 0 }).codigo, "sem_uso");
  assert.equal(S.bloqueio({ ...ok, temDependente: false }).acao, "variaveis");
  assert.equal(S.bloqueio({ ...ok, k: 0 }).codigo, "sem_independente");
  assert.equal(S.bloqueio({ ...ok, usadas: 3, k: 2 }).codigo, "sem_gl");
});
