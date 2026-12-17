const a=require("node:assert/strict"),test=require("node:test");
const C=require("../static/curriculo.js"),P=require("../static/professor.js"),CI=require("../static/casos-integrais.js");
test("14 módulos estáveis somando 420 h",()=>{
  a.equal(C.modulos.length,14);a.equal(C.horas,420);
  a.deepEqual(C.modulos.map(m=>m.id),Array.from({length:14},(_,i)=>"AV"+String(i+1).padStart(2,"0")));
  for(const m of C.modulos)a.ok(C.doModulo(m.id).length>0,m.id);
});
test("nenhuma lição dos 16 módulos antigos fica sem destino",()=>{
  for(let i=1;i<=16;i++)for(const s of ["","b"]){const k="m"+String(i).padStart(2,"0")+s;a.ok(C.modulo(k),k)}
  for(let i=0;i<10;i++){a.ok(C.modulo("u"+i));a.ok(C.modulo("s"+i));a.ok(C.modulo("c"+i))}
  for(let i=0;i<9;i++)a.ok(C.modulo("lab"+i));
  a.equal(CI.cases.length,10);
});
test("histórico antigo continua lido sem migração destrutiva",()=>{
  const old=[{id:"m14",pass:true},{id:"m16b",pass:false},{id:"m16b",pass:true}];
  const p=C.progresso({professor:old});
  a.equal(p.find(m=>m.id==="AV11").aprovadas,1);a.equal(p.find(m=>m.id==="AV14").aprovadas,1);
  const r=P.percursoAluno(old);a.equal(r.passed,2);
});
