"use strict";
(()=>{
const {nomes,criar}=window.cursoCasos;
const $=id=>document.getElementById(id);
const key="obramatch.residencia.v1";
let state={index:0,cases:nomes.map(()=>({history:[],answers:[],text:"",graded:false}))};
try{
  const data=JSON.parse(localStorage.getItem(key));
  if(data?.cases?.length===4 && data.cases.every(r=>Array.isArray(r.history)&&Array.isArray(r.answers)) && nomes[data.index]) state=data;
}catch{}
function save(){
  try{localStorage.setItem(key,JSON.stringify(state));$("storage").textContent="Progresso salvo neste navegador."}
  catch{$("storage").textContent="Sem armazenamento local. Baixe o caderno antes de sair."}
}
const passed=r=>r.history.some(h=>h.grade>7);
function nav(){
  const total=state.cases.filter(passed).length;
  $("progress").value=total;$("count").textContent=total+" de 4";
  $("modules").replaceChildren();$("choose").replaceChildren();
  nomes.forEach((n,i)=>{
    const locked=i>0&&!passed(state.cases[i-1]),done=passed(state.cases[i]);
    const b=document.createElement("button");
    b.innerHTML="<i>"+(done?"✓":"0"+(i+1))+"</i>"+n;
    b.disabled=locked;b.onclick=()=>openCase(i);
    if(done)b.className="done";
    if(i===state.index)b.setAttribute("aria-current","step");
    $("modules").append(b);
    const opt=new Option((done?"✓ ":"")+(i+1)+" · "+n,i,false,i===state.index);
    opt.disabled=locked;$("choose").add(opt);
  });
}
function numeric(s){
  const str=String(s).trim().replace(/^R\$\s*/,"").replace(/%$/,"").trim();
  if(!/^[+-]?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(str))return NaN;
  return Number(str.replace(/\./g,"").replace(",","."));
}
function correct(q,v){return q.opcoes?q.valor===Number(v):Math.abs(numeric(v)-q.valor)<0.005}
function printAnswer(q,value){return q.opcoes?q.opcoes[value]:String(value)}
function openCase(i,scroll=true){
  if(i>0&&!passed(state.cases[i-1]))return;
  state.index=i;nav();save();
  const r=state.cases[i], attempt=r.history.length-(r.graded?1:0),lesson=criar(i,attempt);
  $("brief").innerHTML='<div class="tag">Caso 0'+(i+1)+' · Tentativa '+(attempt+1)+'</div><h2>'+lesson.titulo+'</h2><b>'+lesson.local+'</b><p>'+lesson.teoria+'</p><div class="rule"><b>Como analisar</b><p>'+lesson.exemplo+'</p><small>'+lesson.fonte+'</small></div><div class="case"><b>Dossiê fictício</b><p>'+lesson.dados+'</p></div>';
  $("exam").innerHTML='<article><h2>Avaliação do módulo</h2><p>São 5 questões de 2 pontos. A aprovação exige mais de 7. Use vírgula para decimais e ponto para milhares.</p><div id="questions"></div><label><b>'+lesson.redacao+'</b><textarea id="draft" rows="5" required maxlength="5000" placeholder="Escreva sua justificativa antes de consultar a referência."></textarea></label><small>Resposta obrigatória para autoavaliação. Somente as cinco questões recebem nota.</small><p id="error" role="alert"></p><button class="primary" type="submit">Entregar e conferir respostas</button></article>';
  $("draft").value=r.text;
  $("draft").oninput=()=>{r.text=$("draft").value;save()};
  lesson.perguntas.forEach((q,j)=>{
    const fs=document.createElement("fieldset");
    fs.innerHTML="<legend>"+(j+1)+". "+q.titulo+"</legend>";
    if(q.opcoes)q.opcoes.forEach((op,k)=>{
      const l=document.createElement("label");l.className="choice";
      const b=document.createElement("input");b.type="radio";b.name="q"+j;b.value=k;b.required=true;
      b.checked=String(r.answers[j])===String(k);
      b.onchange=()=>{r.answers[j]=b.value;save()};l.append(b,op);fs.append(l);
    });
    else{
      const b=document.createElement("input");b.type="text";b.inputMode="decimal";b.required=true;b.name="q"+j;b.setAttribute("aria-label",q.titulo);
      b.placeholder="Resposta numérica";b.value=r.answers[j]??"";
      b.oninput=()=>{b.setCustomValidity("");r.answers[j]=b.value;save()};fs.append(b);
    }
    if(r.graded){
      fs.disabled=true;
      const ok=correct(q,r.answers[j]),review=document.createElement("div");
      review.className="review"+(ok?" ok":"");
      const label=document.createElement("b");
      label.textContent=ok?"Correto · 2 pontos":"Rever · 0 pontos";
      review.append(label,"Resposta esperada: "+(q.opcoes?q.opcoes[q.valor].replace(/\.$/,""):q.valor.toLocaleString("pt-BR"))+". "+q.motivo);
      fs.append(review);
    }
    $("questions").append(fs);
  });
  $("exam").onsubmit=e=>{
    e.preventDefault();if(r.graded)return;
    const answers=lesson.perguntas.map((q,j)=>new FormData(e.target).get("q"+j));
    for(const [j,q] of lesson.perguntas.entries()){
      if(!q.opcoes&&!Number.isFinite(numeric(answers[j]))){
        const field=e.target.elements["q"+j];field.setCustomValidity("Informe um número. Use vírgula para decimais.");field.reportValidity();return;
      }
    }
    if(!$("draft").value.trim()){$("error").textContent="Registre sua justificativa."; $("draft").focus();return}
    r.answers=answers;r.text=$("draft").value;
    const grade=lesson.perguntas.filter((q,j)=>correct(q,answers[j])).length*2;
    r.history.push({grade,answers:answers.slice(),text:r.text,date:new Date().toLocaleString("pt-BR")});
    r.graded=true;openCase(i,false);$("result").focus();$("result").scrollIntoView();
  };
  $("result").replaceChildren();
  if(r.graded){
    const grade=r.history.at(-1).grade,ok=grade>7;
    $("draft").disabled=true;$("exam").querySelector("button").hidden=true;
    $("result").innerHTML='<article><div class="tag">'+(ok?"Aprovado no exercício":"Revisão necessária")+'</div><h2>'+grade+' de 10 pontos</h2><p>'+(ok?(i===3?"Você completou os quatro módulos. Revise a minuta e baixe o caderno para registrar seu percurso.":"Você já pode iniciar o próximo caso."):"Leia as correções e refaça o exercício com outros números.")+'</p><button id="return">Ver correções por questão</button><h3>Sua justificativa</h3><p id="mine"></p><div class="rule"><b>Referência para autoavaliação</b><p>'+lesson.referencia+'</p></div><p>Compare seu texto com a referência. Você identificou a evidência, explicou a limitação e justificou a próxima decisão?</p><div class="navrow"><button id="advance" class="primary">'+(ok?(i===3?"Baixar caderno completo":"Próximo caso →"):"Nova tentativa")+'</button><button id="paper">Imprimir revisão</button></div></article>';
    $("mine").textContent=r.text;
    $("return").onclick=()=>(document.querySelector(".review:not(.ok)")||document.querySelector(".review"))?.closest("fieldset").scrollIntoView();
    $("advance").onclick=()=>{
      if(ok){if(i===3)$("download").click();else openCase(i+1);return}
      r.graded=false;r.answers=[];r.text="";openCase(i);
    };
    $("paper").onclick=()=>window.print();
  }
  $("history").textContent="";
  state.cases.forEach((mod,k)=>mod.history.forEach((h,j)=>{
    const p=document.createElement("p");p.textContent=nomes[k]+" · tentativa "+(j+1)+" · "+h.grade+"/10 · "+h.date;$("history").append(p);
  }));
  if(!$("history").childElementCount)$("history").textContent="Ainda não há tentativas entregues.";
  if(scroll){$("guide").focus({preventScroll:true});$("guide").scrollIntoView()}
}
$("download").onclick=()=>{
  const out=["ObraMatch Avalia · Residência prática · Dados fictícios","Exercício didático, sem habilitação profissional. A redação é autoavaliada."];
  state.cases.forEach((r,i)=>{
    const attempts=r.history.slice();
    if(!r.graded&&(r.text||r.answers.length))attempts.push({answers:r.answers,text:r.text});
    attempts.forEach((h,j)=>{
      const l=criar(i,j);
      out.push("",nomes[i]+" · "+(h.date||"Rascunho"),l.fonte,l.dados);
      l.perguntas.forEach((q,k)=>{
        out.push(q.titulo,"Resposta: "+(h.answers[k]==null?"Pendente":printAnswer(q,h.answers[k])));
        if(h.date)out.push((correct(q,h.answers[k])?"Correto. ":"Rever. ")+q.motivo);
      });
      out.push("Minha justificativa",h.text);
      if(h.date)out.push("Referência",l.referencia,"Nota objetiva: "+h.grade+"/10");
    });
  });
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([out.join("\n")],{type:"text/plain;charset=utf-8"}));a.download="residencia-avalia.txt";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
};
$("choose").onchange=e=>openCase(Number(e.target.value));
openCase(state.index,false);
})();
