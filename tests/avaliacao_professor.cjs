const test=require("node:test"),assert=require("node:assert");
const A=require("../static/avaliacao-pratica.js"),P=require("../static/avaliacao-professor.js");
async function licoes(){const ap=await import("../static/licoes-v5/aplicacoes.mjs"),L={};
 for(let n=1;n<=16;n++){const id="m"+String(n).padStart(2,"0");L[id]=(await import("../static/licoes-v5/"+id+".mjs")).lesson;L[id+"b"]=ap.aplicacao(n)}return L}
test("32 lições geram 6 questões consistentes em 20 sementes",async()=>{
 const L=await licoes(),pit=Object.values(L).map(l=>l.pitfall);
 assert.equal(Object.keys(L).length,32);
 for(const [id,l] of Object.entries(L)){const nome=P.registrar(id,l,pit);
  for(let s=1;s<=20;s++){const qs=A.prova(0,s,nome);
   assert.equal(qs.length,6,id);
   assert.equal(qs.filter(q=>q.tipo==="calc").length,2);assert.equal(qs.filter(q=>q.tipo==="mc").length,2);assert.equal(qs.filter(q=>q.tipo==="vf").length,2);
   assert.ok(!/NaN|undefined/.test(JSON.stringify(qs)),id+" "+s);
   for(const q of qs){if(q.tipo==="calc")assert.ok(Number.isFinite(q.resposta));
    if(q.tipo==="mc"){assert.equal(q.opcoes.filter(o=>o[1]).length,1,id+" uma certa");assert.equal(new Set(q.opcoes.map(o=>o[0])).size,q.opcoes.length,id+" opções distintas")}}
   const gab={};qs.forEach((q,i)=>gab[i]=q.tipo==="calc"?q.resposta.toFixed(4).replace(".",","):q.tipo==="mc"?q.opcoes.findIndex(o=>o[1]):q.certo?"V":"F");
   assert.ok(A.corrigir(qs,gab).aprovado,id+" gabarito aprova");
   assert.ok(!A.corrigir(qs,{}).aprovado,id+" vazio reprova")}}
});
