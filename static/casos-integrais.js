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
async function corrigir(i,answer,fetchFn=typeof fetch==="function"?fetch:null,extra={}){
  if(!fetchFn)return {offline:true,message:"Sem conexão com o servidor."};
  let r;
  try{
    r=await fetchFn("/api/academia/casos/"+i+"/corrigir",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({numbers:(answer.numbers||[]).map(v=>v==null?null:String(v)),decisions:(answer.decisions||[]).map(v=>Number.isInteger(v)?v:null),
        justification:String(answer.justification??""),defense:String(answer.defense??""),level:extra.level||"supervisionado",seed:extra.seed||0})});
  }catch{return {offline:true,message:"Sem conexão com o servidor."}}
  if(r.status===429)return {offline:true,message:"Muitas correções em pouco tempo. Aguarde alguns minutos e tente de novo."};
  if(!r.ok)return {offline:true,message:"O servidor não conseguiu corrigir agora (erro "+r.status+"). Seu rascunho está salvo."};
  try{return await r.json()}catch{return {offline:true,message:"Resposta inesperada do servidor. Seu rascunho está salvo."}}
}
const csv=(i,v=cases[i])=>"\ufeff"+[v.columns,...v.rows].map(r=>r.map(v=>{
  const s=typeof v==="number"?String(v).replace(".",","):String(v);
  return /[;"\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s}).join(";")).join("\r\n");
/* Base do caso no formato que o importador do Avalia reconhece pelo nome da coluna. Só casos com preço e área. */
const avaliaCsv=(i,v=cases[i])=>{
  const col=v.columns.map(h=>/^pre[cç]o/i.test(h)?"Preço total":/^[aá]rea (privativa|m²)/i.test(h)?"Área privativa":/^(dado|lote|id)$/i.test(h)?"ID":h);
  return col.includes("Preço total")&&col.includes("Área privativa")?csv(i,{columns:col,rows:v.rows}):null};
const api={cases,corrigir,number,csv,laudo,avaliaCsv};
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
/* Nível guiado é treino com a solução à vista: não conta como aprovação. Registros antigos, sem nível, valem como supervisionado. */
const approved=i=>state.cases[i]?.history?.some(h=>h.pass&&h.nivel!=="guiado");
const independente=i=>state.cases[i]?.history?.some(h=>h.pass&&h.nivel==="independente");
const variants={};
const NIVEIS=[["guiado","Guiado","Dicas e planilha com o passo a passo. Não conta como aprovação."],["supervisionado","Supervisionado","Corrige e explica cada erro. Conta como aprovação."],["independente","Independente","Valores novos, sem dicas na devolutiva. Precisa de internet."]];
const novaSemente=()=>1+Math.floor(Math.random()*999999);
async function carregarVariante(i,seed){
  const k=i+":"+seed;if(variants[k])return variants[k];
  const r=await fetch("/api/academia/casos/"+i+"/variante?semente="+seed);
  if(!r.ok)throw Error("variante");
  return variants[k]=await r.json();
}
function sketch(c,i){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 320 150");svg.setAttribute("role","img");svg.setAttribute("aria-label","Ilustração esquemática fictícia: "+c.sketch.join(", "));
  c.sketch.forEach((t,k)=>{const r=document.createElementNS(ns,"rect"),x=4+(k%2)*156,y=4+Math.floor(k/2)*73;
    for(const [a,v] of Object.entries({x,y,width:152,height:69,fill:"#eff5ff",stroke:"#0a3d91"}))r.setAttribute(a,v);
    const tx=document.createElementNS(ns,"text");tx.setAttribute("x",x+76);tx.setAttribute("y",y+39);tx.setAttribute("text-anchor","middle");tx.setAttribute("font-size","13");tx.textContent=t;svg.append(r,tx)});
  return svg;
}
function render(aviso){
  const i=state.i,base=cases[i];
  const rec=state.cases[i]||={draft:{numbers:[],decisions:[],justification:"",defense:"",laudo:[]},history:[]};
  const nivel=rec.nivel||"supervisionado";
  if(nivel==="independente"){
    if(!rec.seed)rec.seed=novaSemente();
    if(!variants[i+":"+rec.seed]){
      root.replaceChildren(el("h2","Dez casos profissionais"),el("p","Carregando a versão independente do caso…"));
      carregarVariante(i,rec.seed).then(()=>render(),()=>{rec.nivel="supervisionado";save();render("O nível independente precisa de internet. Voltamos ao supervisionado.")});
      return;
    }
  }
  const c=nivel==="independente"?variants[i+":"+rec.seed]:base;
  rec.draftInd||={numbers:[],decisions:[],justification:"",defense:"",laudo:[]};
  root.replaceChildren(el("h2","Dez casos profissionais"),el("p","Tudo aqui é fictício e simulado. Concluir não comprova experiência profissional, habilitação nem substitui revisão humana.","aviso"));
  const select=el("select");select.id="casoIntegral";select.setAttribute("aria-label","Escolher caso");
  cases.forEach((x,k)=>select.add(new Option((approved(k)?"✓ ":"")+(k+1)+" · "+x.title,k,false,k===i)));
  select.onchange=()=>{state.i=+select.value;save();render()};
  const count=cases.filter((_,k)=>approved(k)).length,ind=cases.filter((_,k)=>independente(k)).length;
  root.append(el("p",count+" de 10 casos aprovados"+(ind?" · "+ind+" no nível independente":"")),select,el("h3",c.title+" · "+c.method));
  if(aviso)root.append(el("p",aviso,"aviso"));
  const niv=el("div",null,"niveis");niv.setAttribute("role","group");niv.setAttribute("aria-label","Nível do caso");
  NIVEIS.forEach(([id,nome])=>{const b=el("button",nome);b.type="button";b.dataset.nivel=id;b.setAttribute("aria-pressed",id===nivel);
    b.onclick=()=>{if(id===nivel)return;rec.nivel=id;if(id==="independente"&&!rec.seed)rec.seed=novaSemente();save();render()};niv.append(b)});
  root.append(niv,el("small",NIVEIS.find(x=>x[0]===nivel)[2]+(nivel==="independente"?" Versão "+rec.seed+".":"")));
  if(nivel==="independente"){const nv=el("button","Gerar outra versão");nv.type="button";nv.onclick=()=>{rec.seed=novaSemente();rec.draftInd={numbers:[],decisions:[],justification:"",defense:"",laudo:[]};save();render()};root.append(nv)}
  const dl=el("dl");
  for(const [t,v] of [["Solicitação",c.request],["Finalidade",c.purpose],["Documentação",c.docs],["Imóvel",c.property],["Restrições",c.restrictions],["Fundamentação de referência",c.norm+". Confira o texto vigente."],["Problema a resolver",c.problem]])dl.append(el("dt",t),el("dd",v));
  root.append(dl,sketch(c,i),el("small","Ilustração esquemática, sem escala. Não é fotografia."));
  const wrap=el("div",null,"rolar"),table=el("table");
  [c.columns,...c.rows].forEach((r,k)=>{const tr=el("tr");r.forEach(v=>tr.append(el(k?"td":"th",typeof v==="number"?v.toLocaleString("pt-BR"):v)));table.append(tr)});
  wrap.append(table);
  const get=el("button","Baixar base (CSV para Excel)");get.type="button";get.onclick=()=>download("caso-"+(i+1)+"-ficticio.csv","text/csv;charset=utf-8",csv(i,c));
  const xl=el("a","Baixar planilha Excel"+(nivel==="guiado"?" com o passo a passo":""),"botao");
  xl.href="/api/academia/casos/"+i+"/planilha?nivel="+nivel+(nivel==="independente"?"&semente="+rec.seed:"");xl.download="caso-"+(i+1)+"-"+nivel+"-ficticio.xlsx";
  root.append(wrap,get,xl);
  const ac=avaliaCsv(i,c);
  if(ac){const av=el("button","Abrir esta base no Avalia");av.type="button";
    av.title="Cria um projeto novo e fictício no Avalia com estes dados. Seus projetos existentes não são alterados.";
    av.onclick=()=>{try{localStorage.setItem("obramatch.avalia.handoff.v1",JSON.stringify({nome:"Caso "+(i+1)+" · "+c.title+" (fictício)",csv:ac,origem:"Academia, caso "+(i+1)+(nivel==="independente"?", versão "+rec.seed:""),t:Date.now()}));location.href="/base#base"}catch(e){av.textContent="Sem gravação neste navegador. Baixe o CSV e use Importar planilha no Avalia."}};
    root.append(av)}
  const form=el("form"),out=el("div",null,"resultado");out.setAttribute("role","status");
  const d=nivel==='independente'?rec.draftInd:rec.draft;
  const changed=()=>{out.textContent=save()?"Rascunho salvo. Corrija para atualizar a nota.":"Sem gravação neste navegador. Baixe o laudo antes de sair."};
  const field=(label,node,value,set)=>{const l=el("label",label);node.value=value??"";node.oninput=()=>{set(node.value);changed()};l.append(node);form.append(l);return node};
  c.numbers.forEach(([label,hint],k)=>{const n=field(label,el("input"),d.numbers[k],v=>d.numbers[k]=v);n.name="n"+k;n.inputMode="decimal";if(nivel==="guiado")n.parentElement.append(el("small","Dica: "+hint))});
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
    out.replaceChildren(el("strong","Nota "+h.points+"/10 · "+(h.pass?(h.nivel==="guiado"?"correto no guiado, ainda sem aprovação":"aprovado"):h.critical?"reprovado por erro crítico":"refaça")));
    h.errors.forEach(e=>out.append(el("p",e)));
    if(h.pass){
      if(h.reference)out.append(el("p","Resultados de referência: "+h.reference.map(n=>n[0]+" = "+Number(n[1]).toLocaleString("pt-BR")).join(" · ")));
      if(h.nivel==="guiado"){const t=el("button","Tentar no nível supervisionado");t.type="button";t.onclick=()=>{rec.nivel="supervisionado";save();render();root.scrollIntoView()};out.append(el("p","O nível guiado treina com a solução à vista. A aprovação vem do supervisionado ou do independente."),t)}
      else if(i<9){const n=el("button","Ir para o próximo caso");n.type="button";n.onclick=()=>{state.i=i+1;save();render();root.scrollIntoView()};out.append(n)}
    }else out.append(el("p","Revise os pontos acima, ajuste suas respostas e corrija novamente. As tentativas ficam no histórico."));
    if(rec.history.length>1)out.append(el("small",rec.history.length+" tentativas registradas."));
  }
  let busy=false;
  form.onsubmit=async ev=>{ev.preventDefault();
    if(busy)return;busy=true;send.disabled=true;out.textContent="Corrigindo no servidor…";
    let g;try{g=await corrigir(i,d,undefined,{level:nivel,seed:nivel==="independente"?rec.seed:0})}finally{busy=false;send.disabled=false}
    if(g.offline){out.textContent=g.message+" A correção precisa de internet; o rascunho continua salvo neste navegador.";return}
    if(!g.complete){out.textContent=g.message;return}
    rec.history.push({at:Date.now(),nivel,seed:nivel==="independente"?rec.seed:undefined,points:g.points,critical:g.critical,pass:g.pass,errors:g.errors,reference:g.pass?g.reference:undefined});
    const ok=save();report(rec.history.at(-1));
    if(!ok)out.append(el("p","Não foi possível salvar a tentativa neste navegador."));
    if(g.pass&&nivel!=="guiado")select.options[i].textContent="✓ "+(i+1)+" · "+base.title;
    document.dispatchEvent(new Event("academia:progresso"));
  };
  root.append(form);
  if(rec.history.length){report(rec.history.at(-1))}
}
render();
document.addEventListener("academia:abrir-caso",e=>{if(cases[e.detail]){state.i=e.detail;save();render()}});
})();
