const test = require("node:test"), a = require("node:assert/strict");
const { classeRegime, registro, serie, series, historico, backendMemoria } = require("../static/cub-historico.js");
const B = (mes, v, o = {}) => ({ uf: "PE", mes, projetos: { "R8-N": v, "R8-B": v - 100 }, fonte: "Sinduscon-PE", regime: "Sem desoneração", url: "https://www.sindusconpe.com.br/cub/download/91/cubSemDeson", ...o });
const H = () => historico(backendMemoria());
test("classe do regime: sem, com e indefinido nunca se confundem", () => {
  a.equal(classeRegime("Sem desoneração"), "sem_desoneracao");
  a.equal(classeRegime("SEM DESONERACAO"), "sem_desoneracao");
  a.equal(classeRegime("Com desoneração"), "com_desoneracao");
  a.equal(classeRegime("Normal (boletim AL)"), "indefinido");
  a.equal(classeRegime(""), "indefinido");
});
test("registro valida UF, mês, projeto, valor, fonte e https", () => {
  a.throws(() => registro(B("2026-13", 1), "R8-N"), /Competência/);
  a.throws(() => registro(B("2026-04", 1, { uf: "P" }), "R8-N"), /UF/);
  a.throws(() => registro(B("2026-04", 1), "R9-N"), /valor positivo/);
  a.throws(() => registro(B("2026-04", 0), "R8-N"), /valor positivo/);
  a.throws(() => registro(B("2026-04", NaN), "R8-N"), /valor positivo/);
  a.throws(() => registro(B("2026-04", 5, { url: "http://x" }), "R8-N"), /https/);
  a.throws(() => registro(B("2026-04", 5, { fonte: "" }), "R8-N"), /fonte/);
  const r = registro(B("2026-04", 2182.65, { sha256: "A".repeat(64) }), "R8-N");
  a.equal(r.chave, "PE|2026-04|R8-N|sem_desoneracao|Sinduscon-PE"); a.equal(r.sha256, "a".repeat(64)); a.equal(r.conferido, false);
  a.equal(registro(B("2026-04", 5, { sha256: "xyz" }), "R8-N").sha256, null);
});
test("série: variação mensal e de 12 meses só com mês vizinho exato; lacuna não é interpolada", async () => {
  const h = H();
  for (const [m, v] of [["2025-04", 2000], ["2026-01", 2100], ["2026-03", 2200], ["2026-04", 2310]]) await h.guardar(B(m, v), "R8-N");
  const [s] = await h.series();
  const p = Object.fromEntries(s.pontos.map((x) => [x.mes, x]));
  a.equal(p["2025-04"].mensal, null); a.equal(p["2026-01"].mensal, null);       // mês anterior ausente
  a.equal(p["2026-03"].mensal, null);                                            // fev/2026 ausente
  a.equal(p["2026-04"].mensal, 5);                                               // 2310/2200 - 1 = 5 %
  a.equal(p["2026-04"].doze_meses, 15.5);                                        // 2310/2000 - 1
  a.deepEqual(s.lacunas, [{ depois_de: "2025-04", antes_de: "2026-01", meses_ausentes: 8 }, { depois_de: "2026-01", antes_de: "2026-03", meses_ausentes: 1 }]);
});
test("regimes e fontes diferentes viram séries separadas; serie() recusa mistura", async () => {
  const h = H();
  await h.guardar(B("2026-04", 2000), "R8-N");
  await h.guardar(B("2026-04", 1900, { regime: "Com desoneração" }), "R8-N");
  await h.guardar(B("2026-04", 2050, { fonte: "CBIC" }), "R8-N");
  const ss = await h.series();
  a.equal(ss.length, 3); a.deepEqual(ss.map((x) => x.regime_classe).sort(), ["com_desoneracao", "sem_desoneracao", "sem_desoneracao"]);
  a.throws(() => serie([registro(B("2026-03", 1), "R8-N"), registro(B("2026-04", 1, { regime: "Com desoneração" }), "R8-N")]), /mistura/);
});
test("conflito não sobrescreve; igual é idempotente; substituir guarda o histórico", async () => {
  const h = H();
  a.equal((await h.guardar(B("2026-04", 2000), "R8-N")).status, "salvo");
  a.equal((await h.guardar(B("2026-04", 2000), "R8-N")).status, "ja_existia");
  const c = await h.guardar(B("2026-04", 2001), "R8-N");
  a.equal(c.status, "conflito"); a.equal(c.registro.valor, 2000); a.equal(c.novo.valor, 2001);
  a.equal((await h.series())[0].pontos[0].valor, 2000);
  const s = await h.guardar(B("2026-04", 2001), "R8-N", { substituir: true });
  a.equal(s.status, "substituido"); a.equal(s.registro.substitui.valor, 2000);
  const sha = await h.guardar(B("2026-04", 2001, { sha256: "b".repeat(64) }), "R8-N");
  a.equal(sha.status, "conflito");                                               // mesmo valor, mas outro arquivo
});
test("conferir marca humano; registro novo nasce não conferido", async () => {
  const h = H();
  const { registro: r } = await h.guardar(B("2026-04", 2000), "R8-N");
  a.equal(r.conferido, false);
  a.equal((await h.conferir(r.chave, true)).conferido, true);
  a.equal((await h.series())[0].pontos[0].conferido, true);
  await a.rejects(h.conferir("nao|existe", true), /não encontrado/);
});
test("exportar e importar: ida e volta, rejeita lixo e não sobrescreve conflito", async () => {
  const h1 = H();
  for (const [m, v] of [["2026-03", 2200], ["2026-04", 2310]]) await h1.guardar(B(m, v, { sha256: "c".repeat(64) }), "R8-N");
  const { registro: r } = await h1.guardar(B("2026-02", 2100), "R8-N"); await h1.conferir(r.chave, true);
  const txt = await h1.exportar();
  const h2 = H();
  const res = await h2.importar(txt);
  a.deepEqual([res.salvos, res.conflitos, res.rejeitados.length], [3, 0, 0]);
  a.deepEqual(await h2.series(), await h1.series());
  const h3 = H(); await h3.guardar(B("2026-04", 9999, { sha256: "c".repeat(64) }), "R8-N");
  const r3 = await h3.importar(txt); a.equal(r3.conflitos, 1); a.equal((await h3.series())[0].pontos.at(-1).valor, 9999);
  const ruim = JSON.stringify({ tipo: "om-cub-historico", registros: [{ uf: "PE", mes: "2026-04", projeto: "R8-N", valor: -1, fonte: "x", url: "https://x" }, { uf: "PE" }] });
  const r4 = await H().importar(ruim); a.equal(r4.salvos, 0); a.equal(r4.rejeitados.length, 2);
  await a.rejects(H().importar("{"), /inválido/); await a.rejects(H().importar('{"tipo":"outro"}'), /Não é/);
});
test("grupos por projeto: R8-N e R8-B do mesmo boletim geram duas séries", async () => {
  const h = H(); await h.guardar(B("2026-04", 2000), "R8-N"); await h.guardar(B("2026-04", 2000), "R8-B");
  a.deepEqual((await h.series()).map((s) => s.projeto), ["R8-B", "R8-N"]);
});
