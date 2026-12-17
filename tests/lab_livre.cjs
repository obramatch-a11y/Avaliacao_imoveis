const assert=require("node:assert/strict"),test=require("node:test");
const L=require("../static/lab-livre.js");
test("parse aceita vírgula, ponto e milhar pt-BR; recusa texto e vazio",()=>{
  assert.equal(L.parse("1.234,5"),1234.5);assert.equal(L.parse("62,5"),62.5);assert.equal(L.parse("62.5"),62.5);
  assert.equal(L.parse("1.234.567"),1234567);assert.equal(L.parse(""),null);assert.equal(L.parse("abc"),null);assert.equal(L.parse(null),null);
});
test("exemplo tem linhas completas e dentro dos limites",()=>{
  const e=L.exemplo();assert.ok(e.linhas.length>=6&&e.linhas.length<=60&&e.nomes.length<=4);
  e.linhas.forEach(r=>{assert.equal(r.length,e.nomes.length+1);r.forEach(c=>assert.notEqual(L.parse(c),null))});
});
