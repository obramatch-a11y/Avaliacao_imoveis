const test=require("node:test"),assert=require("node:assert/strict");
const {topics,levels}=require("../static/competencias-dados.js");
const {parseBR,diagnose,update}=require("../static/competencias.js");
test("doze temas com doze atividades distintas e seis níveis",()=>{
 assert.equal(topics.length,12);assert.equal(levels.length,6);
 assert.equal(new Set(topics.flatMap(t=>t.items.map(q=>q.q))).size,144);
 for(const t of topics){
  assert.equal(t.items.length,12,t.id);
  assert.ok(t.source[1].startsWith("https://"));
  assert.equal(t.items.filter(q=>q.type==="discursiva").length,2);
  for(let i=0;i<t.items.length;i++){
   const q=t.items[i];assert.ok(q.sol.length>15);
   if(q.type==="numero"){assert.ok(Number.isFinite(q.n));assert.ok(q.tol>0);assert.ok(q.formula.length>2);assert.equal(diagnose(q.n,q),"Cálculo compatível.")}
   if(q.type==="escolha")assert.equal(new Set(q.opts).size,3);
   if(q.type==="discursiva")assert.equal(new Set(q.criteria).size,3);
   if(i>=10)assert.equal(q.type,"discursiva");
  }
 }
});
test("gabaritos numéricos confrontados independentemente",()=>{
 const values={
 amostra:[5000,Math.sqrt(((-1)**2+1)/2),4500,900/6000*100],
 regressao:[50+4*85,(200-50)/200*100,100*(1-(1-.8)*20/16),6000/2],
 inferencia:[24-4-1,4000/800,(300/2)/(100/20),-1200/600],
 intervalos:[500-1.5*20,2*40*.5,2*40*Math.sqrt(1.25),120/500*100],
 diagnostico:[560-520,1/.2, (4/4)*.2/.8,4/20],
 validacao:[(10+20)/3,Math.sqrt(500/3),Math.sqrt(1800/18),2*5+200],
 norma:[6*4,4*3,180/600*100,500*1.15],
 custos:[(200+300)*1.04,400-(400-40)*.25,50*.03*400,80*28*1.2],
 vistoria:[4.5*3.2,400*1.08,40/160*100,20-3],
 fatores:[500*.96,5000*1.10*.95,100*(1.10*.9-1),5000*90],
 renda:[4000*12*.9-6000,60/.08,100*50/625,110/1.1],
 defesa:[100*5/520,5800*85,100*50/500,150+280-20],
 };
 for(const t of topics){
  const n=t.items.filter(q=>q.type==="numero");assert.equal(n.length,4,t.id);
  n.forEach((q,i)=>assert.ok(Math.abs(q.n-values[t.id][i])<=q.tol,t.id+" "+q.q));
 }
});
test("parse brasileiro e classificação de erro",()=>{
 assert.equal(parseBR("R$ 1.234,56","R$"),1234.56);
 assert.equal(parseBR("−1",""),-1);
 assert.equal(parseBR("-2",""),-2);
 assert.equal(parseBR("30,5%","%"),30.5);
 assert.ok(Number.isNaN(parseBR("30%","R$")));
 assert.ok(Number.isNaN(parseBR("1,2,3","")));
 assert.match(diagnose(.75,{n:75,tol:.005,u:"%"}),/fração/);
 assert.match(diagnose(-2,{n:2,tol:.005,u:""}),/sinal/);
});
test("autoavaliação, erros, dicas e revisão não são domínio",()=>{
 const at=100000;
 let r=update({}, {kind:"numero",correct:false,hints:1},at);
 assert.equal(r.status,"revisar");assert.equal(r.attempts,1);
 r=update(r,{kind:"numero",correct:true,assisted:false},at+1);
 assert.equal(r.status,"assistida");assert.equal(r.attempts,2);
 const next=update(r,{kind:"numero",correct:true,assisted:false},r.due);
 assert.equal(next.status,"independente");
 const early=update(next,{kind:"numero",correct:true,assisted:false},next.last+2);
 assert.equal(early.due,next.due);
 const late=update(next,{kind:"numero",correct:true,assisted:false},next.due);
 assert.equal(late.level,1);
 assert.equal(update({}, {kind:"discursiva",rubric:3},at).status,"autoavaliada");
});
