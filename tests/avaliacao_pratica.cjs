const assert=require("node:assert/strict"),test=require("node:test");
const A=require("../static/avaliacao-pratica.js");
test("10 aulas × 40 sementes: 2 cálculos, 2 múltipla escolha, 2 V/F; uma só alternativa certa",()=>{
  assert.equal(A.AULAS.length,10);
  for(let i=0;i<10;i++)for(let s=1;s<=40;s++){
    const qs=A.prova(i,s);assert.equal(qs.length,6);
    const n=t=>qs.filter(q=>q.tipo===t).length;assert.deepEqual([n("calc"),n("mc"),n("vf")],[2,2,2],"aula "+i);
    for(const q of qs){
      if(q.tipo==="calc"){assert.ok(Number.isFinite(q.resposta),i+" "+q.pede);assert.ok(q.passos.length>=2)}
      if(q.tipo==="mc"){assert.equal(q.opcoes.filter(o=>o[1]).length,1);q.opcoes.forEach(o=>assert.ok(o[2].length>15))}
      if(q.tipo==="vf")assert.ok(typeof q.certo==="boolean"&&q.porque.length>15);
    }
  }
});
test("gabarito vale 10; resposta arredondada como na correção é aceita; tudo errado reprova",()=>{
  for(let i=0;i<10;i++)for(let s=1;s<=20;s++){
    const qs=A.prova(i,s);
    const certo=qs.map(q=>q.tipo==="calc"?A.mostra(q):q.tipo==="mc"?q.opcoes.findIndex(o=>o[1]):(q.certo?"V":"F"));
    const c=A.corrigir(qs,certo);assert.equal(c.nota,10,"aula "+i+" semente "+s);assert.ok(c.aprovado);
    const errado=qs.map(q=>q.tipo==="calc"?String(q.resposta*1.5+1):q.tipo==="mc"?q.opcoes.findIndex(o=>!o[1]):(q.certo?"F":"V"));
    assert.equal(A.corrigir(qs,errado).acertos,0);
    const cinco=certo.slice();cinco[0]=errado[0];assert.ok(A.corrigir(qs,cinco).aprovado);
    const quatro=cinco.slice();quatro[2]=errado[2];assert.ok(!A.corrigir(qs,quatro).aprovado);
  }
});
test("números mudam com a semente; alternativas embaralhadas",()=>{
  const a=A.prova(0,1)[0].resposta,b=A.prova(0,2)[0].resposta,c=A.prova(0,3)[0].resposta;
  assert.ok(new Set([a,b,c]).size>1);
});
