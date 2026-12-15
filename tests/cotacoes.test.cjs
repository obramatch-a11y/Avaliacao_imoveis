const test = require("node:test"), a = require("node:assert/strict");
const { analisar } = require("../static/cotacoes.js");
const hoje = "2026-12-15";
const c = (f, p, d = "2026-12-01", extra = {}) => ({ fornecedor: f, preco: p, data: d, ...extra });
test("três cotações válidas: menor, mediana e média", () => {
  const r = analisar([c("A", 10), c("B", 12), c("C", 14)], hoje);
  a.equal(r.validas, 3); a.equal(r.menor.fornecedor, "A"); a.equal(r.mediana, 12); a.equal(r.media, 12);
  a.equal(r.sugestao_adotavel, true); a.deepEqual(r.avisos, []);
});
test("menos de três avisa e não sugere adoção", () => {
  const r = analisar([c("A", 10), c("B", 12)], hoje);
  a.equal(r.sugestao_adotavel, false); a.match(r.avisos[0], /mínimo recomendado/);
});
test("preço zero, ausente ou texto é descartado, nunca vira zero", () => {
  const r = analisar([c("A", 0), c("B", null), c("C", "12"), c("D", 9)], hoje);
  a.equal(r.validas, 1); a.equal(r.descartadas.length, 3); a.equal(r.menor.preco, 9);
  a.ok(r.descartadas.every((d) => d.motivos.includes("preço ausente ou inválido")));
});
test("cotação vencida, futura, sem data e sem fornecedor", () => {
  const r = analisar([c("A", 10, "2026-12-01", { validade: "2026-12-10" }), c("B", 10, "2027-01-01"), { fornecedor: "C", preco: 10 }, c("", 10)], hoje);
  a.equal(r.validas, 0); a.equal(r.menor, null); a.equal(r.mediana, null);
  const m = r.descartadas.map((d) => d.motivos.join());
  a.match(m[0], /vencida/); a.match(m[1], /futuro/); a.match(m[2], /data da cotação ausente/); a.match(m[3], /fornecedor/);
});
test("frete misturado e menor preço muito abaixo da mediana geram aviso", () => {
  const r = analisar([c("A", 5, "2026-12-01", { frete_incluso: true }), c("B", 12), c("C", 13)], hoje);
  a.ok(r.avisos.some((x) => /frete/.test(x))); a.ok(r.avisos.some((x) => /30%/.test(x)));
});
test("mediana com número par e data de hoje obrigatória", () => {
  a.equal(analisar([c("A", 10), c("B", 20), c("C", 30), c("D", 40)], hoje).mediana, 25);
  a.throws(() => analisar([], "15/12/2026"));
});
