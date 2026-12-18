const test=require("node:test"),assert=require("node:assert/strict");
const data=require("../static/professor-roteiros.js"),curr=require("../static/curriculo.js");
test("32 roteiros profissionais distintos e cálculos válidos",async()=>{
 const ids=Object.keys(curr.atividades).filter(k=>/^m\d\d(b)?$/.test(k));
 assert.deepEqual(Object.keys(data).sort(),ids.sort());
 assert.equal(new Set(Object.values(data).flat()).size,96);
 const {aplicacao}=await import("../static/licoes-v5/aplicacoes.mjs");
 for(const id of ids){
  const l=id.endsWith("b")?aplicacao(Number(id.slice(1,3))):(await import("../static/licoes-v5/"+id+".mjs")).lesson;
  assert.ok(data[id].every(t=>t.length>55),id);
  assert.ok(Object.values(l.calculate(l.parameters.map(p=>p[1]))).length,id);
  for(let i=0;i<5;i++)assert.ok(Number.isFinite(l.task(i).result),id);
 }
});
