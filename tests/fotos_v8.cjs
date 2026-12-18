const test = require("node:test"), assert = require("node:assert/strict");
const F = require("../static/fotos-v8.js");
test("escala reduz mantendo proporção e não amplia", () => {
  assert.deepEqual(F.escala(4000, 3000, 1600), { w: 1600, h: 1200 });
  assert.deepEqual(F.escala(3000, 4000, 1600), { w: 1200, h: 1600 });
  assert.deepEqual(F.escala(800, 600, 1600), { w: 800, h: 600 });
});
test("mover reordena e renumera", () => {
  const l = [{ id: "a", ordem: 1 }, { id: "b", ordem: 2 }, { id: "c", ordem: 3 }];
  const r = F.mover(l, "c", -1);
  assert.deepEqual(r.map(x => x.id), ["a", "c", "b"]); assert.deepEqual(r.map(x => x.ordem), [1, 2, 3]);
  assert.equal(F.mover(l, "a", -1), l);
});
test("seleção para o relatório respeita a marcação e a ordem", () => {
  const l = [{ id: "a", ordem: 2, relatorio: true }, { id: "b", ordem: 1, relatorio: false }, { id: "c", ordem: 3 }];
  assert.deepEqual(F.selecionadas(l).map(x => x.id), ["a", "c"]);
});
test("data URL do anexo só aceita JPEG base64", () => {
  assert.ok(F.validaDataUrl("data:image/jpeg;base64,/9j/4AAQ"));
  assert.ok(!F.validaDataUrl("data:text/html;base64,PGI+"));
  assert.ok(!F.validaDataUrl("javascript:alert(1)"));
});
