const test = require("node:test"),
  assert = require("node:assert/strict");
const find = require("../static/correspondencia.js");
const refs = [
  "Concreto FCK 25 MPa",
  "Concreto FCK 30 MPa",
  "Massa única em parede",
  "Alvenaria de bloco cerâmico",
  "Pintura acrílica em paredes",
  "Piso em porcelanato 60x60 cm",
].map((desc, i) => ({
  desc,
  code: String(i + 1),
  unit: i < 2 ? "M3" : "M2",
  price: 1,
}));
for (const [desc, unit, expected] of [
  ["conc. fck 25mpa", "m³", "1"],
  ["Concreto FCK 30 MPa", "m3", "2"],
  ["pint. acr. paredes", "m2", "5"],
  ["porcelanatto 60x60 cm", "m²", "6"],
  ["reboco de parede", "m2", "3"],
]) {
  test(desc, () => assert.equal(find({ desc, unit }, refs)[0].code, expected));
}
for (const [desc, unit] of [
  ["Concreto FCK 20 MPa", "m3"],
  ["Pintura acrílica em paredes", "m3"],
  ["Alvenaria de bloco cerâmico", "m2"],
  ["Piso em porcelanato 80x80 cm", "m²"],
  ["emboço", "m²"],
]) {
  test("abstenção · " + desc, () =>
    assert.ok(!find({ desc, unit }, refs).some((x) => x.ok)),
  );
}
