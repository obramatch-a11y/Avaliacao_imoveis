const test = require("node:test"),
  a = require("node:assert/strict");
const {
  header,
  bdi,
  abc,
  services,
  scenario,
  decompose,
} = require("../static/analitico.js");
const rates = { AC: "2", S: "0,5", G: "0,5", R: "1", DF: "1", L: "5", I: "10" };
const accepted = services([
  {
    desc: "Ensaio",
    qty: 2,
    accepted: "01",
    options: [{ code: "01", unit: "m", price: 50, ok: true }],
  },
  {
    desc: "Teste",
    qty: 1,
    accepted: "02",
    options: [{ code: "02", unit: "m", price: 20, ok: true }],
  },
]);
const graph =
  header +
  "\n01;auxiliar;03;Auxiliar;un;2;\n03;material;09;Material;kg;2,5;10\n02;material;09;Material;kg;2;10";
test("BDI multiplicativo", () => {
  a.ok(Math.abs(bdi(rates) - ((1.04 * 1.01 * 1.05) / 0.9 - 1)) < 1e-12);
  a.equal(bdi(Object.fromEntries(Object.keys(rates).map((k) => [k, "0"]))), 0);
});
for (const val of ["100", "110", "-1", "", null, "não definido"]) {
  test("BDI recusa tributo inválido " + val, () =>
    a.throws(() => bdi({ ...rates, I: val })),
  );
}
test("BDI diferenciado por linha mantém demais preços", () => {
  const res = scenario(accepted, {
    ...rates,
    title: "Teste",
    basis: "Hipótese",
    scope: "1",
  });
  a.equal(res.priced[0].addition, 0);
  a.ok(Math.abs(res.total - (100 + 20 * (1 + bdi(rates)))) < 1e-10);
});
test("BDI exige escopo disponível e justificativa", () => {
  a.throws(() => scenario(accepted, { ...rates, title: "A", scope: "*" }));
  a.throws(() =>
    scenario(accepted, { ...rates, title: "A", basis: "B", scope: "2" }),
  );
});
test("Pareto por custo, com limites inclusivos pelo início da faixa", () => {
  const rows = abc([5, 15, 80].map((total) => ({ total })));
  a.deepEqual(
    rows.map((x) => [x.group, x.acc]),
    [
      ["A", 80],
      ["B", 95],
      ["C", 100],
    ],
  );
  a.deepEqual(
    abc(accepted, 90, 95).map((x) => x.group),
    ["A", "A"],
  );
  a.throws(() => abc(accepted, 95, 90));
});
test("exclui pendências", () =>
  a.equal(
    services([{ options: [] }, { accepted: "3", rejected: true, options: [] }])
      .length,
    0,
  ));
test("auxiliares e recursos compartilhados sem somar subtotais duas vezes", () => {
  const { resources, breakdown, pending } = decompose(graph, accepted);
  a.equal(resources.length, 1);
  a.equal(resources[0].qty, 12);
  a.equal(resources[0].total, 120);
  a.deepEqual(
    breakdown.map((x) => x.difference),
    [0, 0],
  );
  a.deepEqual(pending, []);
});
test("identifica composição ausente e divergência", () => {
  const res = decompose(header + "\n01;equipamento;1;Teste;h;1;20", accepted);
  a.deepEqual(res.pending, ["02"]);
  a.equal(res.breakdown[0].difference, -60);
});
test("recusa ciclo direto e indireto", () => {
  a.throws(
    () => decompose(header + "\n01;auxiliar;01;Direta;m;1;", accepted),
    /circular/,
  );
  a.throws(
    () =>
      decompose(
        header + "\n01;auxiliar;02;B;m;1;\n02;auxiliar;01;A;m;1;",
        accepted,
      ),
    /circular/,
  );
});
test("recusa preço ausente e preço sobre auxiliar", () => {
  a.throws(() => decompose(graph.replace("2,5;10", "2,5;"), accepted), /preço/);
  a.throws(
    () => decompose(graph.replace(";2;\n", ";2;10\n"), accepted),
    /auxiliar/,
  );
});
test("recusa preço conflitante e duplicidade", () => {
  a.throws(() => decompose(graph + "0", accepted), /conflitantes/);
  a.throws(
    () => decompose(graph + "\n02;material;09;Material;kg;2;10", accepted),
    /duplicado/,
  );
});
test("recusa auxiliar sem origem", () =>
  a.throws(
    () => decompose(header + "\n01;auxiliar;03;B;m;2;", accepted),
    /Falta/,
  ));

require("node:test")("Abas de orçamento parcial, sem preço inventado", () => {
  const { sheets } = require("../static/analitico.js"),
    assert = require("node:assert/strict");
  const lines = [
    { desc: "Sem preço", options: [] },
    {
      desc: "Ensaio",
      accepted: "X",
      qty: 2,
      options: [{ code: "X", unit: "m", ok: true, price: 3 }],
    },
  ];
  const tabs = sheets({ lines });
  assert.equal(tabs.find((t) => t.nome === "ABC de serviços").linhas[0][5], 6);
  assert.equal(tabs.find((t) => t.nome === "Pendências").linhas.length, 1);
});
