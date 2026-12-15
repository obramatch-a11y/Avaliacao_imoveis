const {
  read,
  match,
  totals,
  number,
  factors,
} = require("../static/oficina.js");
const test = require("node:test"),
  a = require("node:assert/strict");
const base = "Código;Descrição;Unidade;Preço;Situação\n",
  line = "001;Teste 10 cm;m²;1.200,10;Ativo";
const header = "Descrição;Unidade;Quantidade\n",
  item = "Teste 10 cm;m2;2";
const ref = read(base + line, true),
  l = read(header + item)[0];
test("código e decimal", () => {
  a.equal(ref[0].code, "001");
  a.equal(ref[0].price, 1200.1);
});
for (const x of ["", "0", "-1", "1.2", "NaN"])
  test("quantidade " + x, () => a.throws(() => read(header + "Teste;m;" + x)));
test("cabeçalho", () =>
  a.throws(() => read(header.replace("Unidade", "Outro") + item)));
test("duplicatas", () => a.throws(() => read(header + item + "\n" + item)));
test("subtotal", () => a.throws(() => read(header + "Subtotal;m;1")));
test("código inexistente", () =>
  a.deepEqual(match({ ...l, code: "2" }, ref), []));
for (const [x, y] of [
  ["m²", "m³"],
  ["Ativo", "Descontinuado"],
  ["1.200,10", ""],
  ["10 cm", "20 cm"],
  [" 10 cm", ""],
]) {
  test("bloqueia " + x + " → " + y, () =>
    a.equal(match(l, read(base + line.replace(x, y), true))[0].ok, false),
  );
}
test("confirmação", () => {
  const r = { ...l, options: match(l, ref) };
  a.equal(totals([r]).provisional, 2400.2);
  a.equal(totals([r]).direct, 0);
  r.accepted = "001";
  a.equal(totals([r]).direct, 2400.2);
  a.equal(totals([r]).provisional, 0);
});
test("FC", () =>
  a.equal(
    factors([8, 10, 12].map((market) => ({ market, land: 2, build: 8 })))
      .median,
    1,
  ));
test("competência incompatível", () =>
  a.throws(() =>
    read("Competência;" + base.replace("\n", "\n2026-03;") + line, true, {
      month: "2026-04",
    }),
  ));
