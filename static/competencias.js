(function(){
"use strict";
const DAY=86400000,KEY="obramatch.academia.competencias.v1";
function parseBR(value,unit=""){
 let s=String(value).trim().replace(/\u00a0/g," ").replace(/^−/,"-");
 if(unit==="%")s=s.replace(/\s*%$/,"");
 if(unit.includes("R$"))s=s.replace(/^R\$\s*/,"");
 if(/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)&&!/^[-+]?0\./.test(s))s=s.replaceAll(".","");
 if(!/^[+-]?\d+(?:[.,]\d+)?$/.test(s))return NaN;
 return Number(s.replace(",","."));
}
function diagnose(n,q){
 if(!Number.isFinite(n))return "Use número finito, vírgula decimal e a unidade solicitada.";
 if(Math.abs(n-q.n)<=q.tol+1e-9)return "Cálculo compatível.";
 if(q.n && Math.abs(n+q.n)<=q.tol)return "Confira o sinal: você encontrou o valor oposto.";
 if(q.u==="%" && (Math.abs(n*100-q.n)<=q.tol||Math.abs(n/100-q.n)<=q.tol))return "Confira se expressou uma fração ou percentual.";
 if(q.u.includes("R$") && (Math.abs(n*1000-q.n)<=q.tol||Math.abs(n/1000-q.n)<=q.tol))return "Confira reais e milhares de reais.";
 return "Revise a fórmula, as unidades e a substituição; não arredonde etapas intermediárias.";
}
function update(prev={},outcome,now=Date.now()){
 const attempts=(prev.attempts||0)+1;
 const record={...prev,attempts,last:now,hints:(prev.hints||0)+(outcome.hints||0)};
 if(outcome.kind==="discursiva"){
   record.self=outcome.rubric;record.status="autoavaliada";record.due=now+DAY;return record;
 }
 record.correct=!!outcome.correct;
 record.status=!outcome.correct?"revisar":outcome.assisted||((prev.status==="assistida"||prev.status==="revisar")&&now<prev.due)?"assistida":"independente";
 const level=record.status==="independente"?Math.min(4,prev.status==="independente"&&now>=prev.due?(prev.level||0)+1:prev.level||0):0;
 record.level=level;record.due=record.status==="independente"&&prev.status==="independente"&&now<prev.due?prev.due:now+[1,3,7,14,30][level]*DAY;
 return record;
}
const api={parseBR,diagnose,update,KEY};
if(typeof module!=="undefined"){module.exports=api;return}
const {topics,levels}=window.CompetenciasDados;
const $=id=>document.getElementById(id);
const el=(tag,text,parent)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(parent)parent.append(e);return e};
const btn=(label,parent,fn,primary=false)=>{const b=el("button",label,parent);b.type="button";if(primary)b.className="primary";b.onclick=fn;return b};
const fmt=n=>n.toLocaleString("pt-BR",{maximumFractionDigits:6});
let state={v:1,topic:topics[0].id,index:0,records:{},exposures:{}};
try{const saved=JSON.parse(localStorage.getItem(KEY)||"null");if(saved?.v===1&&saved.records&&typeof saved.records==="object")state={...state,...saved}}catch{}
if(!state.exposures||typeof state.exposures!=="object")state.exposures={};
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));$("storage").textContent="Progresso de treino salvo neste navegador."}catch{$("storage").textContent="Armazenamento indisponível; o treino continua sem salvar."}};
const requested=new URL(location.href).searchParams.get("tema");
if(topics.some(t=>t.id===requested)&&requested!==state.topic){state.topic=requested;state.index=0}
if(!topics.some(t=>t.id===state.topic))state.topic=topics[0].id;
if(!Number.isInteger(state.index)||state.index<0||state.index>11)state.index=0;
const select=$("tema");
topics.forEach(t=>{const o=el("option",t.title,select);o.value=t.id});
select.value=state.topic;
function navigate(t,i){
 state.topic=t;state.index=i;select.value=t;save();
 const url=new URL(location.href);url.searchParams.set("tema",t);history.replaceState(null,"",url);
 draw();$("atividade").focus({preventScroll:true});$("atividade").scrollIntoView({block:"start"});
}
select.onchange=()=>navigate(select.value,0);
function summary(){
 const records=topics.flatMap(t=>t.items.map((q,i)=>state.records[t.id+":"+i]).filter(Boolean));
 const counters=["independente","assistida","revisar","autoavaliada"].map(s=>records.filter(r=>r.status===s).length);
 $("resumo").textContent=records.length+" de "+topics.reduce((n,t)=>n+t.items.length,0)+" atividades registradas · "+counters[0]+" acertos independentes · "+counters[1]+" com ajuda · "+counters[2]+" a revisar · "+counters[3]+" autoavaliações discursivas.";
 const rev=$("revisar");const pend=topics.flatMap(t=>t.items.map((_,i)=>({id:t.id,i,r:state.records[t.id+":"+i]}))).filter(x=>x.r&&(x.r.status==="revisar"||x.r.due<=Date.now()));
 rev.disabled=!pend.length;rev.textContent=pend.length?"Revisar "+pend.length+" atividade(s)":"Sem revisão vencida";
 rev.onclick=()=>{if(pend.length)navigate(pend[0].id,pend[0].i)};
}
function draw(){
 const t=topics.find(x=>x.id===state.topic),i=state.index,q=t.items[i],key=t.id+":"+i,root=$("atividade");
 root.replaceChildren();summary();
 $("orientacao").textContent=t.intro;
 $("fonte").href=t.source[1];$("fonte").textContent=t.source[0];
 $("aula-origem").href="/static/professor.html?aula="+t.lesson;window.CompetenciasVideos?.mount(t.id);
 $("posicao").textContent=t.module+" · "+levels[Math.floor(i/2)]+" · atividade "+(i+1)+" de "+t.items.length;
 $("mapa").replaceChildren();
 t.items.forEach((_,j)=>{const b=btn(String(j+1),$("mapa"),()=>navigate(t.id,j));b.setAttribute("aria-label","Atividade "+(j+1)+": "+levels[Math.floor(j/2)]+(state.records[t.id+":"+j]?", "+state.records[t.id+":"+j].status:""));b.setAttribute("aria-current",j===i?"step":"false");if(state.records[t.id+":"+j])b.classList.add("registrada")});
 el("h2",q.q,root);
 const previous=state.records[key];if(previous)el("p","Último registro: "+previous.status+" · "+previous.attempts+" tentativa(s).",root);
 let hints=0,checked=false,tries=0,solutionShown=false;
 const wasExposed=()=>Number(state.exposures[key]||0)>Date.now();
 const rememberExposure=()=>{state.exposures[key]=Date.now()+DAY;save()};
 const field=el("div",undefined,root);let inp,options=[],rubric=[];
 if(q.type==="numero"){
   const label=el("label","Sua resposta"+(q.u?" ("+q.u+")":""),field);inp=el("input",undefined,label);inp.inputMode="decimal";inp.autocomplete="off";
   if(Math.floor(i/2)===1)el("p","Procedimento: "+q.formula,field);
 }else if(q.type==="escolha"){
   const offset=(i+topics.indexOf(t))%q.opts.length;
   q.opts.map((_,j)=>(j+offset)%q.opts.length).forEach(idx=>{
     const label=el("label",undefined,field);label.className="opcao";const r=document.createElement("input");r.type="radio";r.name="resposta";r.value=String(idx);label.append(r,document.createTextNode(q.opts[idx]));options.push(r);
   });
 }else{
   const label=el("label","Escreva seu parecer técnico (dados simulados, sem informações pessoais).",field);inp=el("textarea",undefined,label);inp.rows=7;
   el("p","A resposta discursiva não terá correção automática. Compare seu texto com a rubrica e o exemplo comentado.",field);
 }
 const feedback=el("div",undefined,root);feedback.setAttribute("role","status");feedback.className="feedback";
 const controls=el("div",undefined,root);controls.className="controles";
 const log=outcome=>{state.records[key]=update(state.records[key],outcome);save();summary();$("mapa").children[i]?.classList.add("registrada")};
 const showNext=()=>{next.disabled=false;checked=true};
 function correction(){
   if(q.type==="discursiva"){
     if(inp.value.trim().length<20){feedback.textContent="Escreva primeiro uma justificativa com suas próprias palavras.";return}
     if(solutionShown)return;
     solutionShown=true;feedback.replaceChildren();
     el("h3","Exemplo comentado",feedback);el("p",q.sol,feedback);
     el("h3","Rubrica de autoavaliação",feedback);el("p","Marque somente os critérios demonstrados no seu texto; o resultado não equivale a uma avaliação externa.",feedback);
     q.criteria.forEach(c=>{const label=el("label",undefined,feedback);label.className="opcao";const cb=document.createElement("input");cb.type="checkbox";label.append(cb,document.createTextNode(c));rubric.push(cb)});
     const registrar=btn("Registrar minha autoavaliação",feedback,()=>{if(checked)return;log({kind:"discursiva",rubric:rubric.filter(c=>c.checked).length,hints});registrar.disabled=true;primary.disabled=true;showNext();el("p","Autoavaliação registrada; exige revisão humana para comprovar competência.",feedback)},true);return;
   }
   let correct,answer;
   if(q.type==="numero"){
     const n=parseBR(inp.value,q.u);
     if(!Number.isFinite(n)){feedback.textContent="Informe um número válido na unidade pedida.";return}
     correct=Math.abs(n-q.n)<=q.tol+1e-9;answer=fmt(n);feedback.textContent=diagnose(n,q);
     if(!correct)feedback.textContent+=" Resposta fornecida: "+answer+". Use as dicas ou refaça o cálculo.";
   }else{
     const chosen=options.find(r=>r.checked);if(!chosen){feedback.textContent="Selecione uma opção.";return}
     correct=chosen.value==="0";answer=q.opts[Number(chosen.value)];feedback.textContent=(correct?"Decisão adequada. ":"Reveja a decisão. ")+ "Sua resposta: "+answer+". "+q.sol+(correct?"":" Decisão esperada: "+q.opts[0]+".");
   }
   tries++;
   if(correct){
     if(q.type==="numero")feedback.textContent+=" "+q.sol;
     log({kind:q.type,correct:true,assisted:hints>0||tries>1||solutionShown||wasExposed(),hints});
     primary.disabled=true;showNext();
   }else{
     log({kind:q.type,correct:false,assisted:true,hints});hints=0;
     el("p","Tente novamente. Você também pode consultar a resolução.",feedback);
   }
 }
 const primary=btn(q.type==="discursiva"?"Comparar com o professor":"Verificar resposta",controls,correction,true);
 if(q.type!=="discursiva"){
   btn("Pedir dica",controls,()=>{
     if(checked)return;hints++;rememberExposure();
     if(q.type==="numero"){
       const dicas=[t.intro,"Fórmula: "+q.formula,"Separe os valores e confira a unidade indicada.","Substituição e resultado: "+q.sol,"Resultado esperado: "+fmt(q.n)+" "+q.u+". Refaça sem consulta em outra atividade."];
       feedback.textContent=dicas[Math.min(hints-1,4)];if(hints>=4)solutionShown=true;
     }else{feedback.textContent=hints===1?t.intro:"Orientação: "+q.sol;if(hints>=2)solutionShown=true}
   });
   btn("Ver resolução e avançar",controls,()=>{
     if(checked)return;solutionShown=true;rememberExposure();
     feedback.textContent="Resolução: "+q.sol+(q.type==="numero"?" Resultado esperado: "+fmt(q.n)+" "+q.u: " Resposta: "+q.opts[0]);
     log({kind:q.type,correct:false,assisted:true,hints});primary.disabled=true;showNext();
   });
 }
 const next=btn(i<11?"Próxima atividade":"Próximo tema",controls,()=>{
   const nxt=topics[(topics.indexOf(t)+1)%topics.length];navigate(i<11?t.id:nxt.id,i<11?i+1:0)
 });
 next.disabled=true;
 btn("Anterior",controls,()=>navigate(t.id,Math.max(0,i-1))).disabled=i===0;
}
$("exportar").onclick=()=>{const a=document.createElement("a");a.download="obramatch-pratica-competencias.json";a.href=URL.createObjectURL(new Blob([JSON.stringify(state,null,2)],{type:"application/json"}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)};
draw();
})();
