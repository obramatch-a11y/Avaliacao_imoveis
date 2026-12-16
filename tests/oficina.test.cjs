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

test("comparar versões do orçamento", () => {
  const { compararVersoes } = require("../static/oficina.js");
  const L = (desc, qty, code, price, extra = {}) => ({ stage: "E", desc, unit: "m2", qty, accepted: code, options: code ? [{ code, price, ok: true }] : [], ...extra });
  const antes = { uf: "PE", month: "2026-10", regime: "SD", lines: [L("Reboco", 10, "1", 30), L("Pintura", 20, "2", 15), L("Piso", 5, "3", 80)] };
  const depois = { uf: "PE", month: "2026-11", regime: "SD", lines: [L("Reboco", 12, "1", 30), L("Pintura", 20, "9", 18), L("Forro", 4, "4", 50)] };
  const c = compararVersoes(antes, depois);
  a.equal(c.total_antes, 300 + 300 + 400);
  a.equal(c.total_depois, 360 + 360 + 200);
  a.equal(c.delta, -80);
  a.equal(c.base_diferente, true);
  const por = Object.fromEntries(c.linhas.map((x) => [x.desc, x]));
  a.deepEqual(por.Reboco.mudancas, ["quantidade 10 → 12"]);
  a.deepEqual(por.Pintura.mudancas, ["código 2 → 9"]);
  a.equal(por.Forro.tipo, "incluido");
  a.equal(por.Piso.tipo, "removido");
  a.equal(c.linhas.reduce((s, x) => s + x.delta, 0), c.delta);   // as linhas explicam toda a diferença
});
