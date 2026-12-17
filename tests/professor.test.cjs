const test = require("node:test");
const a = require("node:assert/strict");
const {
  identity,
  keyFor,
  seal,
  unseal,
  score,
  decimal,
  reply,
} = require("../static/professor.js");
test("isolamento de cadernos, chave e integridade", async () => {
  const id = await identity("A"),
    other = await identity("B"),
    salt = "salt";
  const k = await keyFor("passphrase", id, salt),
    second = await keyFor("passphrase", other, salt),
    bad = await keyFor("other", id, salt);
  const content = { student: "Aluno", notes: "erro de interpretação" };
  const b = await seal(k, salt, content);
  a.ok(!b.includes(content.notes));
  a.deepEqual(await unseal(k, b), content);
  await a.rejects(unseal(second, b));
  await a.rejects(unseal(bad, b));
  const changed = JSON.parse(b);
  changed.cipher = "0," + changed.cipher;
  await a.rejects(unseal(k, JSON.stringify(changed)));
});
test("nota 7, erro essencial e recuperação", () => {
  const wrong = score(true, false, null, 0);
  a.equal(wrong.grade, 7);
  a.equal(wrong.pass, false);
  a.equal(score(false, true, wrong, 0).pass, false);
  a.equal(score(true, true, wrong, 1).pass, true);
});
test("revisões 1,3,7,15,30 e retorno após erro", () => {
  let x = null;
  for (const d of [1, 3, 7, 15, 30]) {
    const time = x?.due || 0;
    x = score(true, true, x, time);
    a.equal((x.due - time) / 86400000, d);
    a.equal(score(true, true, x, time + 1).due, x.due);
  }
  a.equal(score(false, true, x, x.due).level, 0);
});
test("entrada decimal em pt-BR", () => {
  a.equal(decimal("3,5"), 3.5);
  a.throws(() => decimal(""));
  a.throws(() => decimal("1.200,50"));
});
for (const [id, expected] of [
  ["m06", 5213.144954555932],
  ["m10", 449800],
  ["m14", 2240],
  ["m01", 420000],
  ["m02", 30],
  ["m03", 4750],
  ["m04", 23.5],
  ["m05", 6012.5],
  ["m07", 5674.449654019055],
  ["m08", 0.8928571428571429],
  ["m09", 5225],
  ["m11", 477000],
  ["m12", 75],
  ["m13", 7875],
  ["m15", 15.384615384615385],
  ["m16", 410000],
]) {
  test(id + " simulação, tentativas e contexto", async () => {
    const { lesson: l } = await import("../static/licoes-v5/" + id + ".mjs");
    const r = l.calculate(l.parameters.map((x) => x[1]));
    a.ok(Math.abs(Object.values(r).at(-1) - expected) < 1e-7);
    a.notEqual(l.task(1).result, l.task(0).result);
    const s = { current: id, history: [] };
    a.match(reply("/corrigir", l, s), /não há tentativa/);
    s.history.push({ id, variant: 0, ...score(true, false, null, 0) });
    a.ok(reply("/corrigir", l, s).includes(l.task(0).right));
    a.ok(
      reply("/minhasdificuldades", l, s).includes("1 erro(s) de interpretação"),
    );
    a.ok(!reply("/prova", l, s).includes(l.task(1).right));
  });
}
test("plano de estudos personalizado e histórico de dúvidas", async () => {
  const { lesson: l } = await import("../static/licoes-v5/m01.mjs");
  const s = { current: "m01", history: [{ id: "m06", a: true, b: false, grade: 7, pass: false, at: 0, due: 0 }], duvidas: [{ id: "m01", pergunta: "Qual índice uso?", at: 0 }], log: [] };
  const plano = reply("/planodeestudos", l, s, 1);
  a.match(plano, /Refaça.*AV06 · Intervalos/);
  a.match(plano, /Próxima aula nova/);
  a.match(reply("/minhasduvidas", l, s, 1), /Qual índice uso/);
});
