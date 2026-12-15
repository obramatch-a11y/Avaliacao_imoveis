// Base ouro derivada (P03). A estrutura sempre é verificada; a medição exige as referências reais em BUSCA_REFS
// (gerar com scripts/base_ouro_busca.py). Pisos mínimos = medição de 15/12/2026 menos folga, para pegar regressão.
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs");
const ouro = JSON.parse(fs.readFileSync(__dirname + "/fixtures/busca_ouro.json"));
test("base ouro: ≥300 pares, códigos únicos, rotulagem declarada derivada", () => {
  assert.ok(ouro.pares.length >= 300);
  assert.equal(new Set(ouro.pares.map((p) => p.esperado)).size, ouro.pares.length);
  assert.match(ouro.meta.rotulagem, /derivada/);
  assert.match(ouro.meta.zip_sha256, /^[0-9a-f]{64}$/);
  for (const p of ouro.pares) assert.ok(p.consulta && p.unidade && /^\d+$/.test(p.esperado));
});
test("medição top-1/top-5 com as referências reais", { skip: !process.env.BUSCA_REFS }, () => {
  const find = require("../static/correspondencia.js");
  const refs = JSON.parse(fs.readFileSync(process.env.BUSCA_REFS)).map(([code, desc, unit, group, price]) => ({ code, desc, unit, group, price }));
  let t1 = 0, t5 = 0;
  for (const p of ouro.pares) {
    const pos = find({ desc: p.consulta, unit: p.unidade }, refs).findIndex((x) => x.code === p.esperado) + 1;
    if (pos === 1) t1++; if (pos) t5++;
  }
  assert.ok(t1 / ouro.pares.length >= 0.87, "top-1 " + t1);
  assert.ok(t5 / ouro.pares.length >= 0.96, "top-5 " + t5);
});
