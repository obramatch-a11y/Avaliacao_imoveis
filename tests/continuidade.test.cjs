const test = require("node:test"), a = require("node:assert/strict");
const {adoption,assess} = require("../static/revisao-urbana.js");
const {percurso,percursoAluno,foco,score} = require("../static/professor.js");
const find = require("../static/correspondencia.js");
test("arredondamento, arbítrio, limites e ausência de base",()=>{
  for(const sign of [1,-1]){
    a.deepEqual(adoption(100,"arredondamento",100+sign).issues,[]);
    a.ok(adoption(100,"arredondamento",100+sign*1.001).issues.length);
    a.deepEqual(adoption(100,"arbitrio",100+sign*15,"ensaio").issues,[]);
    a.ok(adoption(100,"arbitrio",100+sign*15.001,"ensaio").issues.length);
  }
  a.ok(adoption(100,"arbitrio","99,5").issues.length);
  a.ok(adoption(null,"central").issues.length);
  a.ok(adoption(100,"arbitrio","10.000,00","x").issues.length);
  a.equal(adoption(100,"central",152).value,100);
});
test("soma suficiente não compensa falta de item obrigatório",()=>{
  const g=items=>assess(items,[true,true,true,true],"ok",false).gaps;
  a.equal(g([2,3,2,3,3,3])[2].length,0);
  a.ok(g([3,2,3,3,3,3])[2].length);
  a.ok(g([3,2,2,2,1,2])[1].length);
  a.equal(g([1,2,1,2,2,2])[1].length,0);
});
test("recuperação, revisão, próxima aula e plano de 16 módulos",()=>{
  a.equal(percurso.length,16);
  a.equal(percurso.reduce((n,x)=>n+x[0],0),420);
  a.equal(new Set(percurso.map(x=>x[1])).size,10);
  const h=[{...score(true,true,null,0),id:"m01"},{...score(false,true,null,20),id:"m02"}];
  a.equal(percursoAluno(h,9e8).id,"m02");
  a.match(foco(h,"m02"),/cálculo/);
  h.push({...score(true,true,null,9e8),id:"m02"});
  a.equal(percursoAluno(h,9e8).id,"m01");
  a.equal(percursoAluno(h,30).id,"m01b");
  a.match(foco([{id:"m01",a:true,b:false}],"m01"),/interpretação/);
});
test("histórico não prevalece sobre ação, unidade ou ambiente incompatível",()=>{
  const item={desc:"remover pintura interna",unit:"m2"};
  const refs=["pintura interna","remoção de pintura externa","remoção de pintura em paredes internas"].map((desc,i)=>({code:String(i+1),unit:"m2",desc,price:12}));
  for (const code of ["1","2"]){
    const r=find(item,refs,5,{aprendidos:{[find.chaveAprendida(item.desc,item.unit)]:code}});
    a.equal(r[0].code,"3");
    a.equal(r.find(x=>x.code===code).reviewable,false);
  }
});
test("intervalos admissíveis, interseção e domínio",()=>{
  const {admissible}=require("../static/revisao-urbana.js");
  a.deepEqual(admissible(adoption(100,"central"),[79,105]),[85,105]);
  const [lo,hi]=admissible(adoption(100,"arbitrio",110,"teste"),[92,102]);
  a.equal(lo,105); a.ok(Math.abs(hi-115)<1e-10);
  a.equal(admissible(adoption(100,"central"),[null,null]),null);
  a.equal(admissible(adoption(100,"arbitrio",120,"teste"),[95,105]),null);
});
test("limites publicados são conferidos separadamente",()=>{
  const {published}=require("../static/revisao-urbana.js");
  a.equal(published([100,200],"",""),null);
  a.deepEqual(published([100,200],"99","202").issues,[]);
  a.equal(published([100,200],"98,99","202,01").issues.length,2);
  a.ok(published([100,101],"101","100").issues.includes("Limites invertidos."));
  a.ok(published([100,200],"100","").issues.length);
});
test("piloto distingue tentativas, tempo e carga planejada sem texto livre",()=>{
  const {pilot}=require("../static/professor.js");
  const r=pilot({tempos:{m01:65000},history:[{id:"m01",...score(false,true),reason:"privado"},{id:"m01",...score(true,true)}]});
  a.equal(r.reduce((s,m)=>s+m.horasPlanejadas,0),420);
  a.equal(new Set(r.map(m=>m.casoProposto)).size,10);
  a.equal(r[0].aulas[0].primeiraAprovacao,2);
  a.equal(r[0].aulas[0].errosCalculo,1);
  a.equal(r[0].aulas[0].tempoSalvoMs,65000);
  a.equal(r[0].aulas[1].ultimaAprovada,null);
  a.ok(!JSON.stringify(r).includes("privado"));
});
test("zeros decimais não alteram medidas nem autorizam aceite automático",()=>{
  const refs=["1,2","12","1,02"].map((v,i)=>({code:String(i+1),desc:"Tubo de aço "+v+" mm",unit:"m",price:2}));
  const top=find({desc:"Tubo de aço 1,200 mm",unit:"m"},refs);
  a.equal(top[0].code,"1");
  a.match(top[0].reason,/Conferir escopo/);
  a.match(top[1].reason,/Especificações/);
});
test("especificações no fim do pedido não são etiquetas de esquadria",()=>{
  for(const prefix of ["DN","FCK","PN"]){
    const refs=["20","25"].map(code=>({code,desc:"Serviço "+prefix+code,unit:"m",price:2}));
    const r=find({desc:"Serviço "+prefix+"25",unit:"m"},refs);
    a.equal(r[0].code,"25");
    a.equal(r[0].ok,true);
  }
});
