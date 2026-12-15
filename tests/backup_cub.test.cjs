// Backup do projeto levando o histórico CUB: gera, valida, mescla sem sobrescrever e ignora anexo adulterado.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const vm = require("vm");
const crypto = require("crypto");

function ambiente() {
  const ch = require("../static/cub-historico.js");
  const backend = ch.backendMemoria();
  const store = {};
  const w = {
    crypto: { subtle: crypto.webcrypto.subtle }, TextEncoder,
    cubHistorico: { ...ch, backendIndexedDB: () => backend }, indexedDB: {},
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = String(v)), removeItem: (k) => delete store[k] },
  };
  w.window = w;
  return { w, backend, ch };
}

test("anexoCub, restaurarCub e validar levam o histórico no backup", async () => {
  const { w, backend, ch } = ambiente();
  // extrai só o objeto IE.backup do base-core.js, sem carregar o resto da aplicação
  const src = fs.readFileSync(__dirname + "/../static/base-core.js", "utf8");
  const ini = src.indexOf("IE.backup = {"), fim = src.indexOf("/* compatibilidade: exportação síncrona antiga");
  const IE = { P: { id: "p1", nome: "Teste", amostras: [{ id: 1 }] } };
  const ctx = { IE, IEDB: { LIM: { backup_mb: 50, amostras: 20000 } }, window: w, TextEncoder, agora: () => "2026-12-15T00:00:00Z", Promise, JSON };
  vm.runInNewContext(src.slice(ini, fim), ctx);

  // sem histórico: backup não leva anexo
  let j = JSON.parse(await IE.backup.gerar());
  assert.equal(j.anexos, undefined);

  const hist = ch.historico(backend);
  const bol = { uf: "PE", mes: "2026-11", regime: "Sem desoneração", fonte: "Sinduscon-PE", url: "https://www.sindusconpe.com.br/cub/download/101/cubSemDeson", projetos: { "R8-N": 2264.5 } };
  await hist.guardar(bol, "R8-N");
  j = JSON.parse(await IE.backup.gerar());
  assert.equal(j.anexos.cub_historico.registros.length, 1);
  assert.ok(j.anexos.cub_historico.sha256.length === 64);
  assert.ok(j.integridade.projeto);                       // hash do projeto continua só do projeto

  const r = await IE.backup.validar(JSON.stringify(j));
  assert.equal(r.anexos.cub_historico.registros.length, 1);

  // restaurar num navegador "vazio": salva 1; repetir: já existia; valor diferente: conflito, sem sobrescrever
  const outro = ambiente();
  ctx.window = outro.w; vm.runInNewContext("window = this.window", ctx);
  const IE2 = { P: IE.P };
  const ctx2 = { IE: IE2, IEDB: ctx.IEDB, window: outro.w, TextEncoder, agora: ctx.agora, Promise, JSON };
  vm.runInNewContext(src.slice(ini, fim), ctx2);
  let c = await IE2.backup.restaurarCub(r.anexos.cub_historico);
  assert.deepEqual([c.salvos, c.ja_existiam, c.conflitos], [1, 0, 0]);
  c = await IE2.backup.restaurarCub(r.anexos.cub_historico);
  assert.deepEqual([c.salvos, c.ja_existiam], [0, 1]);
  const mexido = structuredClone(r.anexos.cub_historico);
  mexido.registros[0].valor = 9999;
  c = await IE2.backup.restaurarCub(mexido);
  assert.match(c.erro, /soma divergente/);                // adulterado: ignorado
  mexido.sha256 = crypto.createHash("sha256").update(JSON.stringify(mexido.registros)).digest("hex");
  c = await IE2.backup.restaurarCub(mexido);
  assert.equal(c.conflitos, 1);                           // íntegro mas diferente: conflito, não sobrescreve
  const atual = await outro.ch.historico(outro.backend).series();
  assert.equal(atual[0].pontos[0].valor, 2264.5);
});
