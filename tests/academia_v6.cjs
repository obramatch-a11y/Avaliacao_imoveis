const assert=require("node:assert/strict"),test=require("node:test");
const M=require("../static/motor-v6.js"),P=require("../static/professor.js");
test("limites exatos, abaixo e acima",()=>{
 for(const [v,g] of [[30,3],[40,2],[50,1]]){
  for(const d of [-1,0,1])assert.equal(M.precision(100000,80000,80000+v*1000+d).level,g-(d>0));
 }
 assert.equal(M.precision(1,2,3),null);
 assert.equal(M.precision(100,90,110,95),null);
});
test("mínimos e condições adicionais",()=>{
 const samples=[["111111","121222","232333"],["1111","1212","2323"],["111","221","322"],["111111111","121112221","333333332"],["111","221","332"]];
 samples.forEach((r,m)=>r.forEach((s,j)=>{
  const v=[...s].map(Number);
  assert.equal(M.grade(m,v,true).level,j+1);
  if(j===2)assert.equal(M.grade(m,v,false).level,2);
  v[0]=null;assert.equal(M.grade(m,v,true),null);
 }));
 assert.equal(M.grade(0,[3,3,3,1,3,3],true).level,1);
 assert.equal(M.grade(3,[2,3,2,2,2,3,3,3,2],true).level,3);
 assert.equal(M.grade(4,[0,3,3],true).level,0);
});
test("recuperação, evidência e revisão",()=>{
 assert.equal(P.score(true,false,null).pass,false);
 assert.equal(P.score(true,true,null).pass,true);
 for(const [n,c,p] of [[7,true,false],[7.1,false,false],[7.1,true,true]])assert.equal(M.score(Array(7).fill(n),c).pass,p);
 let r;
 for(const d of [1,3,7,15,30,30]){r=M.schedule(r,true,0);assert.equal(r.due,d*86400000)}
 assert.equal(M.schedule(r,false,0).step,0);
});
