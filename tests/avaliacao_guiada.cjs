const assert=require("node:assert/strict"),test=require("node:test");
const A=require("../static/avaliacao-pratica.js");require("../static/avaliacao-guiada.js");
const G="guiado",ids=["media","desvio","erroPadrao","gl","distT","confianca","bicaudal","pvalor","ic","coef","residuo","epCoef","tCoef","r2","anova"];
test("10 aulas do caso guiado × 40 sementes: 2 cálculos, 2 múltipla escolha, 2 V/F; uma só alternativa certa",()=>{
  assert.equal(A.bancos[G].length,10);
  for(let i=0;i<10;i++)for(let s=1;s<=40;s++){
    const qs=A.prova(i,s,G);assert.equal(qs.length,6);
    const n=t=>qs.filter(q=>q.tipo===t).length;assert.deepEqual([n("calc"),n("mc"),n("vf")],[2,2,2],"aula "+i);
    for(const q of qs){
      if(q.termo)assert.ok(ids.includes(q.termo),"termo "+q.termo);
      if(q.tipo==="calc"){assert.ok(Number.isFinite(q.resposta),i+" "+q.pede);assert.ok(q.passos.length>=2);assert.ok(!/NaN|undefined|Infinity/.test(JSON.stringify(q)),i+" "+JSON.stringify(q).slice(0,200))}
      if(q.tipo==="mc"){assert.equal(q.opcoes.length,4);assert.equal(q.opcoes.filter(o=>o[1]).length,1,"aula "+i);q.opcoes.forEach(o=>assert.ok(o[2].length>15,o[2]))}
      if(q.tipo==="vf")assert.ok(typeof q.certo==="boolean"&&q.porque.length>15);
    }
    assert.ok(!/NaN|undefined/.test(JSON.stringify(qs)),"aula "+i+" semente "+s);
  }
});
test("gabarito vale 10; tudo errado reprova; 5 de 6 aprova e 4 de 6 reprova",()=>{
  for(let i=0;i<10;i++)for(let s=1;s<=20;s++){
    const qs=A.prova(i,s,G);
    const certo=qs.map(q=>q.tipo==="calc"?A.mostra(q):q.tipo==="mc"?q.opcoes.findIndex(o=>o[1]):(q.certo?"V":"F"));
    const c=A.corrigir(qs,certo);assert.equal(c.nota,10,"aula "+i+" semente "+s+" "+JSON.stringify(c.res));assert.ok(c.aprovado);
    const errado=qs.map(q=>q.tipo==="calc"?String(q.resposta*1.5+7):q.tipo==="mc"?q.opcoes.findIndex(o=>!o[1]):(q.certo?"F":"V"));
    assert.equal(A.corrigir(qs,errado).acertos,0,"aula "+i);
    const cinco=certo.slice();cinco[0]=errado[0];assert.ok(A.corrigir(qs,cinco).aprovado);
    const quatro=cinco.slice();quatro[1]=errado[1];assert.ok(!A.corrigir(qs,quatro).aprovado);
  }
});
test("números mudam com a semente; o banco da estatística continua intacto",()=>{
  for(const i of [0,2,4,7]){const v=[1,2,3,4].map(s=>A.prova(i,s,G)[0].resposta);assert.ok(new Set(v).size>1,"aula "+i)}
  assert.equal(A.prova(0,1)[0].tipo,"calc");assert.equal(A.AULAS.length,10);
});
test("classificação de precisão e pontuação seguem os limites das aulas do caso",()=>{
  for(let s=1;s<=60;s++){
    const q=A.prova(7,s,G)[2],pm=Number(/é (\d+)%\./.exec(q.enunciado)[1]);
    const esperado=pm<=30?"Grau III":pm<=40?"Grau II":pm<=50?"Grau I":"Sem classificação";
    assert.ok(q.opcoes.find(o=>o[1])[0].startsWith(esperado),pm+" "+q.opcoes.find(o=>o[1])[0]);
  }
});
