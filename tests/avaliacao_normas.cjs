const assert=require("node:assert/strict"),test=require("node:test");
const A=require("../static/avaliacao-pratica.js");require("../static/avaliacao-normas.js");
const G="normas";
test("6 aulas de normas × 40 sementes: 2 cálculos, 2 múltipla escolha, 2 V/F; uma só alternativa certa",()=>{
  assert.equal(A.bancos[G].length,6);
  for(let i=0;i<6;i++)for(let s=1;s<=40;s++){
    const qs=A.prova(i,s,G);assert.equal(qs.length,6);
    const n=t=>qs.filter(q=>q.tipo===t).length;assert.deepEqual([n("calc"),n("mc"),n("vf")],[2,2,2],"aula "+i);
    for(const q of qs){
      if(q.tipo==="calc"){assert.ok(Number.isFinite(q.resposta),i+" "+q.pede);assert.ok(q.passos.length>=2)}
      if(q.tipo==="mc"){assert.equal(q.opcoes.length,4);assert.equal(q.opcoes.filter(o=>o[1]).length,1,"aula "+i);q.opcoes.forEach(o=>assert.ok(o[2].length>15,o[2]))}
      if(q.tipo==="vf")assert.ok(typeof q.certo==="boolean"&&q.porque.length>15);
    }
    assert.ok(!/NaN|undefined/.test(JSON.stringify(qs)),"aula "+i+" semente "+s);
  }
});
test("gabarito vale 10; tudo errado reprova; 5 de 6 aprova e 4 de 6 reprova",()=>{
  for(let i=0;i<6;i++)for(let s=1;s<=20;s++){
    const qs=A.prova(i,s,G);
    const certo=qs.map(q=>q.tipo==="calc"?A.mostra(q):q.tipo==="mc"?q.opcoes.findIndex(o=>o[1]):(q.certo?"V":"F"));
    const c=A.corrigir(qs,certo);assert.equal(c.nota,10,"aula "+i+" semente "+s+" "+JSON.stringify(c.res));
    const errado=qs.map(q=>q.tipo==="calc"?String(q.resposta*1.5+7):q.tipo==="mc"?q.opcoes.findIndex(o=>!o[1]):(q.certo?"F":"V"));
    assert.equal(A.corrigir(qs,errado).acertos,0,"aula "+i);
    const cinco=certo.slice();cinco[0]=errado[0];assert.ok(A.corrigir(qs,cinco).aprovado);
    const quatro=cinco.slice();quatro[1]=errado[1];assert.ok(!A.corrigir(qs,quatro).aprovado);
  }
});
test("limites usados nas contas: 1% de arredondamento e 15% de arbítrio",()=>{
  for(let s=1;s<=30;s++){
    const q2=A.prova(2,s,G),t=/R\$ ([\d.]+)\./.exec(q2[1].enunciado),E=Number(t[1].replaceAll(".",""));
    assert.ok(Math.abs(q2[1].resposta-E*1.01)<1e-6);
    const q4=A.prova(4,s,G),E4=Number(/sustentam R\$ ([\d.]+)\./.exec(q4[1].enunciado)[1].replaceAll(".",""));
    assert.ok(Math.abs(q4[1].resposta-E4*1.15)<1e-6);
  }
});
