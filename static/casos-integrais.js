/* Dez casos integrais. Todos os clientes, imóveis, preços e documentos são FICTÍCIOS.
   Os enunciados vêm de casos-integrais-dados.js. A correção é feita no servidor (POST /api/academia/casos/{i}/corrigir):
   o gabarito não existe neste arquivo nem no navegador. */
(()=>{
"use strict";
const dados=typeof module!=="undefined"?require("./casos-integrais-dados.js"):window.CasosIntegraisDados;
const cases=dados.cases,laudo=dados.laudo;
function number(text){
  const s=String(text??"").trim().replace(/^R\$\s*/,"").replace(/\s*%$/,"");
  if(!/^(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/.test(s))return NaN;
  return Number(s.replace(/\./g,"").replace(",","."));
}
/* Cinco itens de 2 pontos. Aprovação acima de 7 e sem erro crítico, decidida pelo servidor. */
async function corrigir(i,answer,fetchFn=typeof fetch==="function"?fetch:null){
  if(!fetchFn)return {offline:true,message:"Sem conexão com o servidor."};
  let r;
  try{
    r=await fetchFn("/api/academia/casos/"+i+"/corrigir",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({numbers:(answer.numbers||[]).map(v=>v==null?null:String(v)),decisions:(answer.decisions||[]).map(v=>Number.isInteger(v)?v:null),
        justification:String(answer.justification??""),defense:String(answer.defense??"")})});
  }catch{return {offline:true,message:"Sem conexão com o servidor."}}
  if(r.status===429)return {offline:true,message:"Muitas correções em pouco tempo. Aguarde alguns minutos e tente de novo."};
  if(!r.ok)return {offline:true,message:"O servidor não conseguiu corrigir agora (erro "+r.status+"). Seu rascunho está salvo."};
  try{return await r.json()}catch{return {offline:true,message:"Resposta inesperada do servidor. Seu rascunho está salvo."}}
}
const csv=i=>"\ufeff"+[cases[i].columns,...cases[i].rows].map(r=>r.map(v=>{
  const s=typeof v==="number"?String(v).replace(".",","):String(v);
  return /[;"\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s}).join(";")).join("\r\n");
const api={cases,corrigir,number,csv,laudo};
if(typeof module!=="undefined"){module.exports=api;return}
window.CasosIntegrais=api;
const root=document.querySelector("#casosIntegrais");
if(!root)return;
const key="obramatch.casos.integrais.v1";
let state={i:0,cases:{}},locked=false;
try{const s=JSON.parse(localStorage.getItem(key));if(s&&s.cases&&cases[s.i])state=s}catch{locked=true}
const save=()=>{try{if(locked)throw 0;localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}};
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
function download(name,type,content){const a=el("a");a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
const approved=i=>state.cases[i]?.history?.some(h=>h.pass);
function sketch(c,i){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 320 150");svg.setAttribute("role","img");svg.setAttribute("aria-label","Ilustração esquemática fictícia: "+c.sketch.join(", "));
  c.sketch.forEach((t,k)=>{const r=document.createElementNS(ns,"rect"),x=4+(k%2)*156,y=4+Math.floor(k/2)*73;
    for(const [a,v] of Object.entries({x,y,width:152,height:69,fill:"#eff5ff",stroke:"#0a3d91"}))r.setAttribute(a,v);
    const tx=document.createElementNS(ns,"text");tx.setAttribute("x",x+76);tx.setAttribute("y",y+39);tx.setAttribute("text-anchor","middle");tx.setAttribute("font-size","13");tx.textContent=t;svg.append(r,tx)});
  return svg;
}
function render(){
  const i=state.i,c=cases[i];
  const rec=state.cases[i]||={draft:{numbers:[],decisions:[],justification:"",defense:"",laudo:[]},history:[]};
  root.replaceChildren(el("h2","Dez casos profissionais"),el("p","Tudo aqui é fictício e simulado. Concluir não comprova experiência profissional, habilitação nem substitui revisão humana.","aviso"));
  const select=el("select");select.id="casoIntegral";select.setAttribute("aria-label","Escolher caso");
  cases.forEach((x,k)=>select.add(new Option((approved(k)?"✓ ":"")+(k+1)+" · "+x.title,k,false,k===i)));
  select.onchange=()=>{state.i=+select.value;save();render()};
  const count=cases.filter((_,k)=>approved(k)).length;
  root.append(el("p",count+" de 10 casos aprovados"),select,el("h3",c.title+" · "+c.method));
  const dl=el("dl");
  for(const [t,v] of [["Solicitação",c.request],["Finalidade",c.purpose],["Documentação",c.docs],["Imóvel",c.property],["Restrições",c.restrictions],["Fundamentação de referência",c.norm+". Confira o texto vigente."],["Problema a resolver",c.problem]])dl.append(el("dt",t),el("dd",v));
  root.append(dl,sketch(c,i),el("small","Ilustração esquemática, sem escala. Não é fotografia."));
  const wrap=el("div",null,"rolar"),table=el("table");
  [c.columns,...c.rows].forEach((r,k)=>{const tr=el("tr");r.forEach(v=>tr.append(el(k?"td":"th",typeof v==="number"?v.toLocaleString("pt-BR"):v)));table.append(tr)});
  wrap.append(table);
  const get=el("button","Baixar base (CSV para Excel)");get.type="button";get.onclick=()=>download("caso-"+(i+1)+"-ficticio.csv","text/csv;charset=utf-8",csv(i));
  root.append(wrap,get);
  const form=el("form"),out=el("div",null,"resultado");out.setAttribute("role","status");
  const d=rec.draft;
  const changed=()=>{out.textContent=save()?"Rascunho salvo. Corrija para atualizar a nota.":"Sem gravação neste navegador. Baixe o laudo antes de sair."};
  const field=(label,node,value,set)=>{const l=el("label",label);node.value=value??"";node.oninput=()=>{set(node.value);changed()};l.append(node);form.append(l);return node};
  c.numbers.forEach(([label],k)=>{const n=field(label,el("input"),d.numbers[k],v=>d.numbers[k]=v);n.name="n"+k;n.inputMode="decimal"});
  c.decisions.forEach((q,k)=>{const f=el("fieldset");f.append(el("legend",q.q));
    /* ordem exibida varia por caso, para a posição não entregar a resposta */
    q.options.map((_,n)=>(n+i+2*k)%3).forEach(j=>{const text=q.options[j],l=el("label",null,"opcao"),r=el("input");r.type="radio";r.name="d"+k;r.value=j;r.checked=d.decisions[k]===j;r.onchange=()=>{d.decisions[k]=j;changed()};l.append(r,document.createTextNode(" "+text));f.append(l)});form.append(f)});
  field("Justificativa técnica",el("textarea"),d.justification,v=>d.justification=v).name="justification";
  field("Defesa da conclusão: o que faria você mudar de opinião?",el("textarea"),d.defense,v=>d.defense=v).name="defense";
  const model=el("details");model.append(el("summary","Modelo de laudo do caso"));
  laudo.forEach((t,k)=>{const l=el("label",t),a=el("textarea");a.value=d.laudo[k]??"";a.oninput=()=>{d.laudo[k]=a.value;changed()};l.append(a);model.append(l)});
  const exp=el("button","Baixar laudo simulado (.txt)");exp.type="button";
  exp.onclick=()=>download("laudo-simulado-caso-"+(i+1)+".txt","text/plain;charset=utf-8",["LAUDO SIMULADO · DADOS FICTÍCIOS · SEM VALIDADE PROFISSIONAL","Caso "+(i+1)+" · "+c.title,"",...laudo.flatMap((t,k)=>[t,d.laudo[k]||"(não preenchido)",""]),"Justificativa",d.justification,"","Defesa",d.defense].join("\n"));
  model.append(exp);
  const send=el("button","Corrigir e ver minha nota","primary");
  form.append(model,el("p","5 itens de 2 pontos. Aprovação com mais de 7 e sem erro crítico. Justificativa e defesa são obrigatórias, mas seu mérito não é corrigido automaticamente."),send,out);
  function report(h){
    out.replaceChildren(el("strong","Nota "+h.points+"/10 · "+(h.pass?"aprovado":h.critical?"reprovado por erro crítico":"refaça")));
    h.errors.forEach(e=>out.append(el("p",e)));
    if(h.pass){
      if(h.reference)out.append(el("p","Resultados de referência: "+h.reference.map(n=>n[0]+" = "+Number(n[1]).toLocaleString("pt-BR")).join(" · ")));
      if(i<9){const n=el("button","Ir para o próximo caso");n.type="button";n.onclick=()=>{state.i=i+1;save();render();root.scrollIntoView()};out.append(n)}
    }else out.append(el("p","Revise os pontos acima, ajuste suas respostas e corrija novamente. As tentativas ficam no histórico."));
    if(rec.history.length>1)out.append(el("small",rec.history.length+" tentativas registradas."));
  }
  let busy=false;
  form.onsubmit=async ev=>{ev.preventDefault();
    if(busy)return;busy=true;send.disabled=true;out.textContent="Corrigindo no servidor…";
    let g;try{g=await corrigir(i,d)}finally{busy=false;send.disabled=false}
    if(g.offline){out.textContent=g.message+" A correção independente precisa de internet; o rascunho continua salvo neste navegador.";return}
    if(!g.complete){out.textContent=g.message;return}
    rec.history.push({at:Date.now(),points:g.points,critical:g.critical,pass:g.pass,errors:g.errors,reference:g.pass?g.reference:undefined});
    const ok=save();report(rec.history.at(-1));
    if(!ok)out.append(el("p","Não foi possível salvar a tentativa neste navegador."));
    if(g.pass)select.options[i].textContent="✓ "+(i+1)+" · "+c.title;
    document.dispatchEvent(new Event("academia:progresso"));
  };
  root.append(form);
  if(rec.history.length){report(rec.history.at(-1))}
}
render();
document.addEventListener("academia:abrir-caso",e=>{if(cases[e.detail]){state.i=e.detail;save();render()}});
})();
