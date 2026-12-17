const assert = require("node:assert/strict"),
  test = require("node:test");
const { exercise, grade, worksheet } = require("../static/casos-v5.js");
const { execFileSync } = require("node:child_process");
for (let id = 1; id <= 10; id++)
  test("Simulação " + id + " · cenários, nota crítica e CSV", () => {
    const seen = new Set();
    for (let k = 0; k < 4; k++) {
      const c = exercise(id, k);
      seen.add(c.expected);
      assert.ok(Number.isFinite(c.expected) && c.expected > 0);
      assert.match(worksheet(c), /SIMULAÇÃO ACADÊMICA/);
      assert.equal(grade(c, c.expected, c.wrong).score, 7);
      assert.equal(grade(c, c.expected, c.wrong).pass, false);
      assert.equal(grade(c, c.expected + 1, c.correct).pass, false);
      assert.equal(grade(c, +c.expected.toFixed(2), c.correct).pass, true);
    }
    assert.equal(seen.size, 4);
  });
test("Doze cálculos de controle comparados ao motor profissional", () => {
  const cases = [3, 7, 10].flatMap((id) =>
    [0, 1, 2, 3].map((k) => exercise(id, k)),
  );
  const result = JSON.parse(
    execFileSync(
      "python",
      [
        "-c",
        "import json,sys; from app import custos;print(json.dumps([getattr(custos,api)(payload)[key] for api,payload,key in json.load(sys.stdin)]))",
      ],
      {
        input: JSON.stringify(cases.map((c) => c.endpoint)),
        cwd: require("node:path").join(__dirname, ".."),
      },
    ),
  );
  result.forEach((n, i) => assert.ok(Math.abs(n - cases[i].expected) < 1e-6));
});
test("piloto separa cenário, tentativa inicial e repetição sem dados do parecer",()=>{
  const {recordAttempt}=require("../static/casos-v5.js");
  const log=[];
  for(let id=1;id<=10;id++)for(let v=0;v<4;v++){
    const c=exercise(id,v);
    recordAttempt(log,id,v,grade(c,c.expected,c.wrong),[false,false]);
    recordAttempt(log,id,v,grade(c,c.expected,c.correct),[true,true]);
  }
  assert.equal(log.filter(x=>!x.aposCorrecao&&x.notaObjetiva===7).length,40);
  assert.equal(log.filter(x=>x.aposCorrecao&&x.notaObjetiva===10).length,40);
  assert.ok(log.every(x=>Object.values(x).every(v=>typeof v!=="string")));
});
