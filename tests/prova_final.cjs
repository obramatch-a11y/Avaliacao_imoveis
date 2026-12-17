const test=require("node:test"),assert=require("node:assert");
const A=require("../static/avaliacao-pratica.js"),P=require("../static/avaliacao-professor.js"),F=require("../static/prova-final.js"),C=require("../static/curriculo.js");
require("../static/avaliacao-guiada.js");require("../static/avaliacao-normas.js");
async function prepara(){const ap=await import("../static/licoes-v5/aplicacoes.mjs"),L={};
 for(let n=1;n<=16;n++){const id="m"+String(n).padStart(2,"0");L[id]=(await import("../static/licoes-v5/"+id+".mjs")).lesson;L[id+"b"]=ap.aplicacao(n)}
 const pit=Object.values(L).map(l=>l.pitfall);for(const [id,l] of Object.entries(L))P.registrar(id,l,pit)}
test("14 módulos têm prova final de 12 questões (4+4+4) com gabarito que aprova",async()=>{
 await prepara();
 assert.equal(C.modulos.length,14);
 for(const m of C.modulos){
  assert.ok(F.fontes(m.id).length>=2,m.id+" precisa de ao menos 2 fontes");
  const nome=F.registrar(m.id);assert.equal(nome,"final:"+m.id);
  for(let s=1;s<=25;s++){const qs=A.prova(0,s,nome);
   assert.equal(qs.length,12,m.id+" seed "+s);
   for(const t of ["calc","mc","vf"])assert.equal(qs.filter(q=>q.tipo===t).length,4,m.id+" "+t);
   assert.ok(!/NaN|undefined/.test(JSON.stringify(qs)));
   assert.deepEqual(JSON.stringify(A.prova(0,s,nome)),JSON.stringify(qs),"determinística");
   const gab={};qs.forEach((q,i)=>gab[i]=q.tipo==="calc"?q.resposta.toFixed(4).replace(".",","):q.tipo==="mc"?q.opcoes.findIndex(o=>o[1]):q.certo?"V":"F");
   const c=A.corrigir(qs,gab);assert.equal(c.acertos,12);assert.ok(c.aprovado);
   const e8={...gab};for(let k=0;k<4;k++)e8[k]=k%2?"zzz":"";
   assert.ok(!A.corrigir(qs,e8).aprovado,"8/12 reprova")}}
});
test("9 de 12 aprova e 8 de 12 não",async()=>{
 await prepara();const nome=F.registrar("AV05"),qs=A.prova(0,3,nome);
 const gab={};qs.forEach((q,i)=>gab[i]=q.tipo==="calc"?q.resposta.toFixed(4).replace(".",","):q.tipo==="mc"?q.opcoes.findIndex(o=>o[1]):q.certo?"V":"F");
 const errar=n=>{const r={...gab};for(let k=0;k<n;k++){const q=qs[k];r[k]=q.tipo==="calc"?"-999":q.tipo==="mc"?q.opcoes.findIndex(o=>!o[1]):q.certo?"F":"V"}return A.corrigir(qs,r)};
 assert.ok(errar(3).aprovado);assert.ok(!errar(4).aprovado);
});
