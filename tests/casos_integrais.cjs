const assert=require("node:assert/strict"),test=require("node:test");
const C=require("../static/casos-integrais.js"),J=require("../static/jornada.js");
const text="x".repeat(80);
const right=i=>({justification:text,defense:text,numbers:C.cases[i].numbers.map(n=>n[1].toLocaleString("pt-BR")),decisions:C.cases[i].decisions.map(d=>d.right)});
// Gabarito recalculado à mão, independente das expressões do módulo.
const manual=[[5250,430500],[4200,588000],[875,315000],[8200,820000],[337500,393500],[336000,654480],[5,364000],[4690,427450],[73920,924000],[598500,5]];
test("dez casos completos com gabarito conferido",()=>{
  assert.equal(C.cases.length,10);
  C.cases.forEach((c,i)=>{
    c.numbers.forEach((n,k)=>assert.ok(Math.abs(n[1]-manual[i][k])<1e-6,c.title+" "+n[1]));
    for(const k of ["request","purpose","docs","property","restrictions","problem","norm"])assert.ok(c[k],c.title+k);
    assert.equal(c.decisions.length,3);assert.ok(c.decisions.some(d=>d.critical));
    assert.equal(C.grade(i,right(i)).points,10);assert.equal(C.grade(i,right(i)).pass,true);
    assert.ok(C.csv(i).split("\r\n").length===c.rows.length+1);
  });
});
test("erro crítico reprova mesmo com nota 8",()=>{
  C.cases.forEach((c,i)=>{
    const a=right(i),k=c.decisions.findIndex(d=>d.critical);a.decisions[k]=(c.decisions[k].right+1)%3;
    const g=C.grade(i,a);assert.equal(g.points,8);assert.equal(g.pass,false);
  });
});
test("oito pontos sem erro crítico aprova; seis não; incompleto não pontua",()=>{
  const a=right(0);a.numbers[0]="1";assert.equal(C.grade(0,a).pass,true);
  a.numbers[1]="1";assert.equal(C.grade(0,a).pass,false);
  assert.equal(C.grade(0,{...right(0),defense:""}).complete,false);
});
test("formato numérico brasileiro",()=>{
  assert.equal(C.number("R$ 430.500,00"),430500);assert.equal(C.number("5%"),5);
  assert.ok(Number.isNaN(C.number("430,500.00")));assert.ok(Number.isNaN(C.number("")));
});
test("competências não confundem leitura com domínio",()=>{
  assert.ok(J.evaluate({}).every(x=>x.status===0));
  const read=J.evaluate({guided:{answers:{0:1}},right:[1]})[0];assert.equal(read.status,2);
  const done=J.evaluate({integral:{cases:{0:{history:[{pass:true}]}}}})[0];assert.equal(done.status,3);
  const redo=J.evaluate({integral:{cases:{0:{history:[{pass:true},{pass:false}]}}}});
  assert.equal(redo[0].status,4);assert.equal(J.next(redo).caso,0);
});
