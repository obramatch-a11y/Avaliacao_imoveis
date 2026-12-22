/* Painel de competências. Lê o que as atividades gravaram. Não grava nada. */
(()=>{
"use strict";
/* [competência, aulas do caso guiado, aulas de estatística, casos integrais, oficinas] */
const skills=[
 ["Planejar uma avaliação",[0],[],[0],[]],
 ["Pesquisar o mercado",[1],[],[2,3],[1]],
 ["Construir a base amostral",[1,3],[0],[6],[0]],
 ["Selecionar metodologias",[2],[],[4,5,8],[2,3,4]],
 ["Desenvolver modelos",[4],[2,3],[7],[7]],
 ["Interpretar gráficos e indicadores",[5,7],[1,4,5,9],[7],[5]],
 ["Identificar modelos inadequados",[6],[6,7,8],[7],[8]],
 ["Fundamentar decisões",[8],[],[1,9],[5]],
 ["Estimar valores",[],[2],[0,1,5,8],[1,3,4]],
 ["Elaborar laudos",[9],[],[9],[6]],
 ["Defender conclusões",[9],[],[9],[6]]
];
const names=["Não estudado","Estudado","Compreendido","Demonstrado em prática","Precisa revisar"];
function evaluate(data,now=Date.now()){
  const {guided={},stats={},v6={},integral={},right=[]}=data;
  return skills.map(([name,g,s,c,l])=>{
    const quiz=[...g.map(i=>guided.answers?.[i]==null?null:guided.answers[i]===right[i]),
      ...s.map(i=>stats.answers?.[i]==null?null:stats.answers[i]===1-i%2)];
    const ultima=i=>(integral.cases?.[i]?.history||[]).filter(h=>h.nivel!=="guiado").at(-1);
    const last=c.map(ultima).filter(Boolean);
    const labs=l.map(i=>(v6.history||[]).filter(h=>h.lab===i).at(-1)).filter(Boolean);
    const due=l.some(i=>v6.reviews?.[i]?.due<=now);
    let status=0;
    if(quiz.some(q=>q!=null)||labs.length||c.some(i=>integral.cases?.[i]))status=1;
    if(quiz.length?quiz.every(q=>q===true):labs.some(h=>h.correct))status=2;
    if(c.length&&c.every(i=>ultima(i)?.pass))status=3;
    if(quiz.includes(false)||last.some(h=>!h.pass)||labs.some(h=>h.correct===false)||due)status=4;
    return {name,status,label:names[status],cases:c,guided:g,stats:s,
      aula:g.find(i=>guided.answers?.[i]==null||guided.answers[i]!==right[i]),
      estat:s.find(i=>stats.answers?.[i]!==1-i%2),
      caso:c.find(i=>!ultima(i)?.pass)};
  });
}
/* Próximo passo: primeiro o que precisa de revisão, depois o que falta demonstrar. */
function next(list){
  const s=list.find(x=>x.status===4)||list.find(x=>x.status<2)||list.find(x=>x.status<3);
  if(!s)return null;
  if(s.status!==2&&s.aula!=null)return {skill:s.name,hash:"lesson",text:"Estude a aula "+(s.aula+1)+" do caso guiado",indice:s.aula};
  if(s.status!==2&&s.estat!=null)return {skill:s.name,hash:"statsLab",text:"Faça a aula de estatística "+(s.estat+1),indice:s.estat};
  return {skill:s.name,hash:"casosIntegrais",caso:(s.caso??s.cases[0]),text:(s.status===4?"Revise e refaça o caso ":"Resolva o caso ")+((s.caso??s.cases[0])+1)};
}
if(typeof module!=="undefined"){module.exports={evaluate,next,skills};return}
const root=document.querySelector("#jornada");
if(!root)return;
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
let previous;
function draw(){
  const snapshot=JSON.stringify(["obramatch.estudo.urbano.v1","obramatch.academia.estatistica.v1","obramatch.academia.v6","obramatch.casos.integrais.v1","obramatch.academia.normas.v1"].map(read));
  if(previous===snapshot)return;
  previous=snapshot;
  const list=evaluate({guided:read("obramatch.estudo.urbano.v1"),stats:read("obramatch.academia.estatistica.v1"),
    v6:read("obramatch.academia.v6"),integral:read("obramatch.casos.integrais.v1"),right:(window.aulas||[]).map(a=>a.certa)});
  const done=list.filter(x=>x.status===3).length,step=next(list);
  window.Jornada={retomar:()=>{
    if(!step)return;
    if(step.caso!=null)document.dispatchEvent(new CustomEvent("academia:abrir-caso",{detail:step.caso}));
    if(step.indice!=null){
      const select=document.querySelector(step.hash==="lesson"?"#choose":"#statsLab select");
      if(select?.options[step.indice]){select.selectedIndex=step.indice;select.dispatchEvent(new Event("change",{bubbles:true}))}
    }
  },estado:()=>({passo:step,feitas:done,total:list.length})};
  document.dispatchEvent(new Event("academia:jornada"));
  const open=root.querySelector("details")?.open;
  const modulesOpen=root.querySelector(".modulos")?.open;
  root.innerHTML='<h2>Minhas competências</h2><p>'+done+' de '+list.length+' demonstradas em casos práticos. Ler uma aula não conta como domínio.</p><progress max="'+list.length+'" value="'+done+'" aria-label="Competências demonstradas"></progress>'+
    (step?'<p><b>Próxima atividade:</b> '+step.text+' · '+step.skill+'</p><a class="jump" href="#'+step.hash+'"'+(step.caso==null?"":' data-caso="'+step.caso+'"')+'>Continuar</a>':'<p>Todas demonstradas nos exercícios. Submeta seu portfólio a um revisor.</p>')+
    '<details'+(open?' open':'')+'><summary>Ver as '+list.length+' competências</summary><ul>'+list.map(x=>'<li data-status="'+x.status+'"><span>'+x.name+'</span><b>'+x.label+'</b></li>').join("")+'</ul></details>'+
    (window.Curriculo?'<details class="modulos"'+(modulesOpen?' open':'')+'><summary>Progresso pelos '+window.Curriculo.modulos.length+' módulos</summary><p>Atividades desta página aprovadas por módulo. As aulas do Professor ficam no caderno protegido e aparecem lá.</p><ul>'+
      window.Curriculo.progresso({guiado:read("obramatch.estudo.urbano.v1"),estatistica:read("obramatch.academia.estatistica.v1"),v6:read("obramatch.academia.v6"),casos:read("obramatch.casos.integrais.v1"),normas:read("obramatch.academia.normas.v1")},(window.aulas||[]).map(a=>a.certa))
      .map(m=>{const local=window.Curriculo.doModulo(m.id).filter(k=>!/^m\d/.test(k)).length;return '<li><span>'+m.id+' · '+m.nome+' · '+m.horas+' h</span><b>'+(local?m.aprovadas+'/'+local:'só no Professor')+'</b><div class="v10-exam">'+(local?'<progress aria-label="Atividades aprovadas em '+m.id+'" value="'+m.aprovadas+'" max="'+local+'"></progress>':'')+'<button type="button" data-exam="'+m.id+'">Abrir prova '+m.id+'</button></div></li>'}).join("")+'</ul></details>':"");
}
root.addEventListener("click",e=>{
  const button=e.target.closest("[data-exam]");
  if(button){
    const exam=document.querySelector('#provasFinais details[data-mod="'+button.dataset.exam+'"]');
    if(exam){exam.open=true;exam.querySelector("summary").focus({preventScroll:true});exam.scrollIntoView({block:"start"})}
    return;
  }
  if(e.target.closest("a.jump"))window.Jornada.retomar()});
document.addEventListener("academia:progresso",draw);
document.addEventListener("click",e=>{
  if(e.target.closest("#jornada,#provasFinais"))return;
  if(e.target.closest("button,a"))setTimeout(draw,0);
});
window.addEventListener("storage",draw);
window.addEventListener("pageshow",draw);
draw();
})();
