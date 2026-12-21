(()=>{
"use strict";
const $=id=>document.getElementById(id), lessons=window.aulas, key="obramatch.estudo.urbano.v1";
const PRATICA=!!(window.AvaliacaoPratica&&window.AvaliacaoPratica.bancos&&window.AvaliacaoPratica.bancos.guiado);
let state={i:0,answers:{},notes:{}};
try{
  const saved=JSON.parse(localStorage.getItem(key));
  if(saved && Number.isInteger(saved.i)&& lessons[saved.i] && saved.answers && saved.notes)state=saved;
}catch{}
function save(){
  try{localStorage.setItem(key,JSON.stringify(state));$("storage").textContent="Respostas e notas salvas neste navegador. Baixe uma cópia para guardar."}
  catch{$("storage").textContent="Gravação local indisponível. Baixe o caderno antes de sair."}
}
state.drafts ||= {};
state.attempts ||= [];
state.stars=state.stars||{};
const solved=i=>state.answers[i]===lessons[i].certa;
const number=i=>String(i+1).padStart(2,"0");
function progress(){
  let n=0;
  $("choose").replaceChildren();$("modules").replaceChildren();
  lessons.forEach((l,i)=>{
    const ok=solved(i);if(ok)n++;
    const b=document.createElement("button");
    b.innerHTML="<i>"+(ok?"✓":number(i))+"</i>"+(state.stars[i]?"★ ":"")+l.nome;
    if(ok)b.className="done";
    if(i===state.i)b.setAttribute("aria-current","step");
    b.onclick=()=>go(i);$("modules").append(b);
    $("choose").add(new Option((ok?"✓ ":"")+number(i)+" · "+(state.stars[i]?"★ ":"")+l.nome,i,false,i===state.i));
  });
  $("progress").max=lessons.length;$("progress").value=n;
  $("count").textContent=n+" de "+lessons.length;
  const pending=lessons.filter((l,i)=>!solved(i)).map(l=>l.nome);
  $("review").textContent=pending.length?"Para revisar · "+pending.join(" • "):"Você foi aprovado nas dez avaliações práticas. Agora justifique o resultado com suas palavras.";
  const pendingDraft=state.i in state.drafts;
  $("next").disabled=!solved(state.i)||pendingDraft;
  $("mark").disabled=!pendingDraft;
  $("next").textContent=n===lessons.length&&state.i===lessons.length-1?"Revisar caderno":state.i===lessons.length-1?"Revisar pendências":"Continuar para a próxima aula →";
}
function feedback(){
  const l=lessons[state.i],draft=state.i in state.drafts,a=state.drafts[state.i]??state.answers[state.i],ok=solved(state.i);
  document.querySelectorAll(".answers button").forEach((b,i)=>{
    b.className=a===i?(draft?"selected":ok?"correct":"wrong"):"";
    b.setAttribute("aria-pressed",String(i===a));
  });
  $("feedback").className=ok?"good":"retry";
  $("feedback").textContent=draft?"Resposta selecionada. Clique em Corrigir.":l.porque[a]?(ok?(PRATICA?"Etapa aprovada. Confira a nota na avaliação prática. ":"Você foi aprovado nesta etapa. Nota 10/10. "):"Nota 0/10. Vamos reforçar os assuntos que precisam de mais atenção. ")+l.porque[a]:"";
  progress();
}
function go(i,scroll=true){
  state.i=i;
  const l=lessons[i], act={tabela:"Conferir ofertas",fora:"Simular 130 m²",sem10:"Simular sem a oferta 10",base:"Calcular cenário inicial"};
  $("lesson").innerHTML='<div class="navrow"><span class="tag">Aula '+number(i)+' / '+lessons.length+'</span><a href="#practice" class="jump">Laboratório ↓</a></div><h2>'+l.titulo+'</h2><p>'+l.texto+'</p>'+
  '<div class="rule"><b>NBR 14653 · '+l.fonte+'</b><p>'+l.regra+'</p></div>'+
  '<div class="case"><b>Exemplo comentado</b><p>'+l.exemplo+'</p></div>'+
  '<div class="task"><b>Agora é sua vez</b><p>'+l.pratica+'</p>'+
  (l.acao?'<button id="try">'+act[l.acao]+'</button> ':'')+
  (l.solucao?'<details><summary>Conferir raciocínio</summary><p>'+l.solucao+'</p></details>':'')+
  '<button id="star"></button> <button id="write">Anotar</button></div>'+(PRATICA?'<div id="pg"></div><button id="mark" hidden></button><button id="revise" hidden></button><div id="feedback" role="status" hidden></div>':'<h3>'+l.pergunta+'</h3><div class="answers"></div><p>1 questão · acerto vale 10 · aprovação acima de 7. Esta prática não certifica competência profissional.</p><button id="mark" class="primary">Corrigir e ver minha nota</button> <button id="revise">Revisar conteúdo</button><div id="feedback" role="status"></div>')+
  '<div class="navrow"><button id="prev" '+(i===0?"disabled":"")+'>Anterior</button><button class="primary" id="next"></button></div><small>Para consultar outras aulas, use o índice. O progresso conta as questões resolvidas corretamente.</small>';
  function star(){
    $("star").textContent=state.stars[i]?"Remover dos favoritos":"Favoritar aula";
    $("star").setAttribute("aria-pressed",!!state.stars[i]);
  }
  star();$("star").onclick=()=>{state.stars[i]=!state.stars[i];star();progress();save()};
  $("notes").value=state.notes[i]||"";
  if(!PRATICA)l.op.forEach((answer,j)=>{
    const b=document.createElement("button");b.textContent="ABC"[j]+" · "+answer;
    b.onclick=()=>{state.drafts[i]=j;feedback();save();$("feedback").scrollIntoView({block:"nearest"})};
    document.querySelector(".answers").append(b);
  });
  $("revise").onclick=()=>$("lesson").scrollIntoView();
  if(PRATICA)$("pg").append(window.AvaliacaoPratica.montar($("pg"),i,state,save,()=>{
    state.answers[i]=l.certa;delete state.drafts[i];state.attempts.push({i,choice:l.certa,at:Date.now(),grade:state.pratica[i].nota,pratica:true});
    window.OMVideos?.outcome("u"+i,true);feedback();save()},"guiado"));
  $("mark").onclick=()=>{
    if(!(i in state.drafts))return;
    const choice=state.drafts[i];
    state.answers[i]=choice;
    delete state.drafts[i];
    window.OMVideos?.outcome("u"+i,solved(i));
    state.attempts.push({i,choice,at:Date.now(),grade:solved(i)?10:0});
    feedback();save();$("feedback").scrollIntoView({block:"nearest"});
  };
  $("prev").onclick=()=>go(i-1);
  $("write").onclick=()=>{$("notes").closest("details").open=true;$("notes").focus()};
  $("next").onclick=()=>{
    if(i<lessons.length-1)return go(i+1);
    const missing=lessons.findIndex((l,j)=>!solved(j));
    if(missing<0)$("write").click();else go(missing);
  };
  if(l.acao)$("try").onclick=()=>{
    window.Academia?.ir("simulador",false);
    if(l.acao==="tabela"){$("comparables").open=true;$("comparables").scrollIntoView();return}
    $("area").value=l.acao==="fora"?130:82;$("vagas").value=1;$("idade").value=8;$("omit").value=l.acao==="sem10"?"10":"";
    $("area").dispatchEvent(new Event("input",{bubbles:true}));
    document.querySelector("#practice form").requestSubmit();
    $("inputs").scrollIntoView();
  };
  window.OMVideos?.mount($("lesson"),"u"+i);
  feedback();save();
  if(scroll){$("lesson").focus({preventScroll:true});$("guide").scrollIntoView()}
}
$("choose").onchange=e=>go(Number(e.target.value));
$("notes").oninput=()=>{state.notes[state.i]=$("notes").value;save()};
$("exportNotes").onclick=()=>{
  const txt=lessons.map((l,i)=>[number(i)+" · "+l.nome,l.fonte,l.pergunta,l.op[state.answers[i]]||"Sem resposta",l.porque[state.answers[i]]||"",solved(i)?"Resolvida":"Pendente",state.notes[i]||""].join("\n")).join("\n\n");
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["ObraMatch Avalia · Estudo fictício · Partes 1:2019 e 2:2011\n\n",txt],{type:"text/plain;charset=utf-8"}));a.download="caderno-avaliacao-urbana.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
go(state.i,false);
})();
