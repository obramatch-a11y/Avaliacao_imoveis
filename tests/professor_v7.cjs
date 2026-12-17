const test=require("node:test");
const assert=require("node:assert/strict");
const {respostaBR,score}=require("../static/professor.js");
test("Valores monetários, variação negativa e separadores brasileiros",()=>{
 assert.equal(respostaBR("R$ 1.200,50","m01"),1200.5);
 assert.equal(respostaBR("-2,94%","m01b"),-2.94);
 assert.equal(respostaBR("0.125","m08"),0.125);
 for(const v of ["1.2,3","50%","NaN","0x10","R$","1e4"])assert.throws(()=>respostaBR(v,"m01"));
 assert.throws(()=>respostaBR("R$ 50","m15"));
});
test("500 tentativas sem quartis fora de ordem ou Cook inválido",async()=>{
 const q=(await import("../static/licoes-v5/m05.mjs")).lesson;
 const cook=(await import("../static/licoes-v5/m08.mjs")).lesson;
 const a=(await import("../static/licoes-v5/aplicacoes.mjs")).aplicacao(1);
 for(let i=0;i<500;i++){
   const vals=q.task(i).prompt.split(": ")[1].split(". Informe")[0].split("; ").map(x=>Number(x.replace(".","")));
   assert.equal(vals.length,8);
   assert.deepEqual(vals,[...vals].sort((x,y)=>x-y));
   assert.equal(q.task(i).result,vals[1]*.25+vals[2]*.75);
   const d=cook.task(i).result;
   assert.ok(d>0&&Number.isFinite(d));
   assert.ok(Math.abs(respostaBR(a.task(i).result.toFixed(2)+"%","m01b")-a.task(i).result)<.005001);
 }
});
test("Revisão configurada só avança no vencimento",()=>{
 const dias=[2,4,8,16,32],day=86400000;
 const a=score(true,true,null,0,dias);
 assert.equal(a.due,2*day);
 assert.equal(score(true,true,a,day,dias).due,a.due);
 assert.equal(score(true,true,a,a.due,dias).due,6*day);
});
