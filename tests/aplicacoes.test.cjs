const test = require("node:test"), assert = require("node:assert/strict");
const {exercise,anexo}=require("../static/casos-v5.js");
test("16 aplicações com resultado independente e nova tentativa",async()=>{
 const {aplicacao}=await import("../static/licoes-v5/aplicacoes.mjs");
 [10,75,6,25,12,8000,57600,10000,.99,546000,42000,15,2210,480,80000,21500].forEach((valor,i)=>{
   const aula=aplicacao(i+1);
   assert.ok(Math.abs(Object.values(aula.calculate(aula.parameters.map(x=>x[1])))[0]-valor)<1e-6);
   assert.throws(()=>aula.calculate([0,0]));
   assert.notEqual(aula.task(0).result,aula.task(1).result);
   for(let n=0;n<17;n++) assert.ok(Number.isFinite(aula.task(n).result));
 });
});
test("40 anexos reagem aos cenários",()=>{
 for(let id=1;id<=10;id++) for(let k=0;k<4;k++){
   const html=anexo(exercise(id,k));
   assert.doesNotMatch(html,/NaN|undefined|Infinity/);
   assert.match(html,/Antes de entregar/);
 }
});
