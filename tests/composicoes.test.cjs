const test = require("node:test"), a = require("node:assert/strict");
const { entradaDoFormulario, linhasDaBase, paraExportacao } = require("../static/composicoes.js");
const linha = (o = {}) => ({ tipo: "material", codigo: " 7271 ", descricao: " Bloco ", unidade: "UN", coeficiente: "27,21", custo: "1.234,50", fonte: "SINAPI", ...o });
const f = { codigo: " X ", descricao: " Alvenaria ", unidade: "m2", justificativa: " por projeto ", regra: "" };
test("formulário: números brasileiros viram decimais em texto, sem perder casas", () => {
  const e = entradaDoFormulario(f, [linha()], null);
  a.equal(e.itens[0].coeficiente, "27.21"); a.equal(e.itens[0].custo_unitario, "1234.50");
  a.equal(e.origem, "propria"); a.equal(e.regra, "truncar_parcela"); a.equal(e.codigo, "X"); a.equal(e.justificativa, "por projeto");
  a.equal(e.base, undefined);
});
test("custo em branco fica nulo, nunca zero; coeficiente em branco fica nulo para o servidor recusar", () => {
  const e = entradaDoFormulario(f, [linha({ custo: "  ", coeficiente: "" })], null);
  a.equal(e.itens[0].custo_unitario, null); a.equal(e.itens[0].coeficiente, null);
});
test("com base a origem é adaptada e a base segue junto", () => {
  const base = { codigo: "103322", itens: [] };
  const e = entradaDoFormulario(f, [linha()], base);
  a.equal(e.origem, "adaptada"); a.equal(e.base, base);
});
test("linhasDaBase usa vírgula decimal e mantém fonte e tipo", () => {
  const r = linhasDaBase({ itens: [{ tipo: "auxiliar", codigo: "87292", descricao: "Argamassa", unidade: "M3", coeficiente: 0.0163, custo_unitario: 567.89, fonte: "SINAPI 2026-11 PE SD" }, { tipo: "material", descricao: "x", unidade: "UN", coeficiente: 2, custo_unitario: null }] });
  a.equal(r[0].coeficiente, "0,0163"); a.equal(r[0].custo, "567,89"); a.equal(r[0].fonte, "SINAPI 2026-11 PE SD");
  a.equal(r[1].custo, ""); a.equal(r[1].codigo, "");
});
const comp = (id, custo, incompleta = false, cod = "") => ({ id, entrada: { codigo: cod, descricao: id }, resultado: { custo_unitario: custo, incompleta } });
test("exportação: só serviços vinculados, índice por composição e sem duplicar", () => {
  const lines = [{ composicao: "b" }, {}, { composicao: "b" }, { composicao: "a" }];
  const r = paraExportacao(lines, [comp("a", 10, false, "A1"), comp("b", 20)]);
  a.equal(r.composicoes.length, 2);
  a.deepEqual(r.servicos[0], { composicao: 0, custo_unitario: 20, codigo: "CP-1" });
  a.equal(r.servicos[1], null);
  a.equal(r.servicos[2].composicao, 0);
  a.deepEqual(r.servicos[3], { composicao: 1, custo_unitario: 10, codigo: "A1" });
});
test("composição incompleta exporta custo nulo; vínculo órfão ou sem resultado é ignorado", () => {
  const r = paraExportacao([{ composicao: "a" }, { composicao: "zzz" }, { composicao: "c" }], [comp("a", null, true), { id: "c", entrada: {} }]);
  a.equal(r.servicos[0].custo_unitario, null); a.equal(r.servicos[1], null); a.equal(r.servicos[2], null); a.equal(r.composicoes.length, 1);
});
