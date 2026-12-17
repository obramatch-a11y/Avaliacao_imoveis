/* Avaliação prática de fixação para cada lição do Professor (m01 a m16 e as 16 aplicações), mesmo formato das demais:
   2 cálculos (as duas variantes da própria prática da lição, com números diferentes), 2 múltipla escolha e 2 verdadeiro ou falso.
   Tudo vem dos campos já escritos na lição (task, formula, excel, pitfall, report, remedy, simple); nada é inventado aqui.
   Treino, sem nota oficial: a nota que vale continua sendo a "Prática independente" da lição. */
(()=>{
"use strict";
const AP=typeof module!=="undefined"?require("./avaliacao-pratica.js"):window.AvaliacaoPratica;
const {C,M,V,int}=AP.H;
const emb=(r,l)=>{const a=l.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const unicas=ops=>{const v=new Set();return ops.filter(o=>!v.has(o[0])&&v.add(o[0]))};
/* gerador de 6 questões para uma lição `l`; `outros` = lista de erros frequentes de outras lições (distratores) */
function gerador(l,outros){
  return r=>{
    const v1=int(r,0,30),v2=v1+int(r,1,9),t1=l.task(v1),t2=l.task(v2);
    const calc=(t,v)=>C(t.prompt+" Informe o resultado com até duas casas decimais, sem separador de milhar.","Qual o resultado?",t.result,
      [t.steps,"Fórmula da aula: "+l.formula,"Excel: "+l.excel],{tolAbs:0.005,dec:2,formula:l.formula});
    const mc1=M(t1.critical,unicas([
      [t1.right,true,"É a conduta defensável. "+l.report],
      ...t1.wrong.map(w=>[w,false,"Não se sustenta. "+l.summary]),
      [l.pitfall,false,"É justamente o erro frequente desta aula. "+l.remedy]
    ]));
    const dist=emb(r,[...new Set(outros.filter(x=>x&&x!==l.pitfall))]).slice(0,3);
    const mc2=M("Em “"+l.title+"”, qual destas é o erro mais frequente?",[
      [l.pitfall,true,"É o erro frequente desta aula. Como evitar: "+l.remedy],
      ...dist.map(x=>[x,false,"Esse erro pertence a outra lição. Aqui o erro frequente é: "+l.pitfall])
    ]);
    const vf1=V("Nesta aula: "+l.simple,true,"É o resumo da aula. "+l.summary);
    const vf2=V("Em “"+l.title+"”, a prática recomendada é: "+l.pitfall,false,"É o erro frequente, não a prática recomendada. Faça assim: "+l.report);
    return[calc(t1,v1),calc(t2,v2),mc1,mc2,vf1,vf2];
  };
}
function registrar(id,l,outros){const nome="prof:"+id;AP.bancos[nome]=[gerador(l,outros)];return nome}
const api={gerador,registrar};
if(typeof module!=="undefined"){module.exports=api;return}
AP.registrarLicao=registrar;
/* carrega as 32 lições uma vez, para ter o pool de erros frequentes */
let cache=null;
AP.carregarLicoes=()=>cache||(cache=(async()=>{
  const out={},ap=await import("/static/licoes-v5/aplicacoes.mjs");
  for(let n=1;n<=16;n++){const id="m"+String(n).padStart(2,"0");out[id]=(await import("/static/licoes-v5/"+id+".mjs")).lesson;out[id+"b"]=ap.aplicacao(n)}
  return out})().catch(e=>{cache=null;throw e}));
})();
