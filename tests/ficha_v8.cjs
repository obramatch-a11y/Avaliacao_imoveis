const test = require("node:test"), assert = require("node:assert/strict");
const F = require("../static/ficha-v8.js");

test("tipologia: equivalências inequívocas e preservação do desconhecido", () => {
  assert.equal(F.tipologiaId("APARTAMENTO"), "apartamento");
  assert.equal(F.tipologiaId("Casa de condomínio"), "casa_condominio");
  assert.equal(F.tipologiaId("Galpão"), "galpao");
  assert.equal(F.tipologiaId(""), "");
  assert.equal(F.tipologiaId("flat de temporada"), null);
});

test("três estados: Sim=1, Não=0, não informado=null; ausência nunca vira zero", () => {
  for (const v of ["sim", "Sim", "1", 1, true]) assert.equal(F.triEstado(v), 1);
  for (const v of ["não", "Nao", "nao", "0", 0, false]) assert.equal(F.triEstado(v), 0);
  for (const v of ["", null, undefined, "Não informado"]) assert.equal(F.triEstado(v), null);
  assert.equal(F.triEstado("talvez"), undefined);
});

test("migração é idempotente, não reescreve padrão/conservação e sinaliza o desconhecido", () => {
  const A = { tipologia: "Apartamento", padrao: "medio", conservacao: "regular", elevador: "1", piscina: "Nao", varanda: "", vista_mar: "talvez" };
  const r1 = F.migrar(A);
  assert.equal(r1.mudou, true);
  assert.equal(A.tipologia, "Apartamento"); assert.equal(A.tipologia_id, "apartamento");
  assert.equal(A.padrao, "medio"); assert.equal(A.padrao_id, "personalizado");
  assert.equal(A.conservacao, "regular"); assert.equal(A.conservacao_cod, "C");
  assert.equal(A.elevador, 1); assert.equal(A.piscina, 0); assert.equal(A.varanda, null);
  assert.equal(A.vista_mar, "talvez");
  assert.deepEqual(A.revisar.sort(), ["padrao", "vista_mar"]);
  const copia = JSON.stringify(A);
  const r2 = F.migrar(A);
  assert.equal(r2.mudou, false); assert.equal(JSON.stringify(A), copia);
});

test("projeto antigo sem campos novos continua válido", () => {
  const A = { endereco: "Rua X", area_privativa: "80" };
  F.migrar(A);
  assert.equal(A.area_privativa, "80"); assert.equal(A.tipologia_id, ""); assert.equal(A.padrao_id, "");
});

test("datas: dd/mm/aaaa ↔ ISO sem deslocamento de fuso e com validação de calendário", () => {
  assert.equal(F.isoParaBR("2026-12-17"), "17/12/2026");
  assert.equal(F.brParaISO("17/12/2026"), "2026-12-17");
  assert.equal(F.brParaISO("1/2/2026"), "2026-02-01");
  assert.equal(F.brParaISO("29/02/2025"), null);
  assert.equal(F.brParaISO("29/02/2024"), "2024-02-29");
  assert.equal(F.brParaISO("31/04/2026"), null);
  assert.equal(F.brParaISO(""), "");
  assert.equal(F.brParaISO("abc"), null);
});

test("conservação A–I sem coeficientes inventados; campos ocultos por tipologia", () => {
  assert.equal(F.CONSERVACAO.length, 9);
  assert.ok(F.CONSERVACAO.every(([, nome]) => !/\d/.test(nome)));
  assert.equal(F.campoVisivel("terreno_urbano", "quartos"), false);
  assert.equal(F.campoVisivel("apartamento", "quartos"), true);
  assert.equal(F.conservacaoCod("C — Regular"), "C");
});
