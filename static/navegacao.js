/* Organiza a Academia em áreas: Aulas, Vídeos, Praticar, Casos e Progresso.
   Não altera conteúdos nem dados; apenas move os blocos existentes e mostra um de cada vez. */
(()=>{
"use strict";
const $=s=>document.querySelector(s);
const main=$("main"),v6=$("#v6");
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const v6tabs=["formacao","norma","grau","intervalos","clinica","escritorio","revisao","portfolio"];
const ferramentas={
 norma:["Oficinas da norma","Exemplo resolvido, cálculo e defesa · 9 oficinas","praticar"],
 clinica:["Clínica de gráficos","Resíduos, Cook, Q-Q e influência nas 48 ofertas","praticar"],
 simulador:["Simulador de avaliação","Mude área, vagas e idade e veja o valor e o intervalo","praticar","#practice"],
 intervalos:["Intervalos e precisão","IC, predição e amplitude de 80%","praticar"],
 grau:["Grau de fundamentação","Pontue item a item e veja o que impede o grau","praticar"],
 residuos:["Ler a dispersão dos resíduos","Exercício visual de variância","praticar","#reading"],
 cub:["Do CUB ao custo","Área equivalente e custo parcial","praticar","#oficinaCub"],
 revisao:["Revisão espaçada","Oficinas que vencem hoje","praticar"],
 escritorio:["Dossiês rápidos","10 clientes com banca escrita","casos"],
 formacao:["Plano dos 14 módulos","Módulos, horas e produtos","progresso"],
 portfolio:["Portfólio e exportação","Rubrica e download do seu trabalho","progresso"]
};
const icones={
 aulas:'<path d="M3 6l9-4 9 4-9 4-9-4zm3 3v6c3 2 9 2 12 0V9"/>',
 decidir:'<path d="M12 21v-7M12 14L5 7M12 14l7-7M5 12V7h5M14 7h5v5"/>',
 videos:'<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9l5 3-5 3z"/>',
 praticar:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 002 3h10a2 2 0 002-3l-5-9V3"/>',
 casos:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V4h6v3"/>',
 progresso:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'
};
const nomes={aulas:"Aulas",decidir:"Decidir",videos:"Vídeos",praticar:"Praticar",casos:"Casos",progresso:"Progresso"};
document.body.classList.add("app");
/* Painéis */
const paineis={};
for(const k of [...Object.keys(nomes),"ferramenta"]){paineis[k]=el("section","painel");paineis[k].dataset.painel=k;}
const topo=el("div","topo-continuar");
main.prepend(topo);
for(const k in paineis)main.append(paineis[k]);
/* Aulas: caso guiado e estatística com seletor */
const seg=el("div","segmento",'<button type="button" data-seg="guiado">Caso guiado · 10 aulas</button><button type="button" data-seg="estat">Estatística · 10 aulas</button><button type="button" data-seg="norma">Normas e ética · 6 aulas</button><button type="button" data-seg="livre">Dados livres · laboratório</button>');
paineis.aulas.append(el("div","atalhos-professor",'<strong>Professor ObraMatch</strong><a href="/static/professor.html">Abrir aulas práticas do Professor</a><a href="#decidir">Treinar decisões</a><a href="/static/competencias.html">Praticar competências</a><a href="/base#academia">Abrir meu caderno</a>'),seg,$(".layout"),$("#statsLab"),$("#normasEtica"),$("#labLivre"));
function segmento(s){
  $(".layout").hidden=s!=="guiado";$("#statsLab").hidden=s!=="estat";$("#normasEtica").hidden=s!=="norma";$("#labLivre").hidden=s!=="livre";
  seg.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.seg===s));
}
seg.onclick=e=>{if(e.target.dataset.seg){segmento(e.target.dataset.seg);scrollTo(0,0)}};
segmento("guiado");
/* Vídeos */
const grade=el("div","vd-grade");
paineis.videos.append(el("h2",null,"Videoaulas selecionadas"),el("p","explica","Trechos curtos escolhidos para cada assunto. Toque para assistir aqui mesmo. O material escrito continua completo sem eles."),grade);
const avancado=el("details","vd-avancado");avancado.append(el("summary",null,"Biblioteca completa · filtros e anotações"));
paineis.videos.append(avancado);
const videosPlus=()=>{const v=$("#videos");if(v){avancado.append(v);v.querySelector("details")?.setAttribute("open","")}};
window.OMDestaque?.carregar().then(rows=>{
  if(!rows?.length){grade.textContent="Catálogo indisponível agora. As aulas funcionam normalmente.";return}
  const mods=window.Curriculo?.modulos||[];
  [...new Set(rows.map(v=>v.module))].sort((a,b)=>a-b).forEach(m=>{
    const g=el("div","vd-modulo");g.append(el("h3",null,(mods[m-1]?mods[m-1].id+" · "+mods[m-1].nome:"Módulo "+m)));
    rows.filter(v=>v.module===m).forEach(v=>g.append(window.OMDestaque.cartao(v)));grade.append(g);
  });
});
/* Praticar e Progresso: cardápio de ferramentas */
function cardapio(painel,titulo,texto){
  painel.append(el("h2",null,titulo),el("p","explica",texto));
  const lista=el("div","cardapio");
  for(const [k,[t,d,origem]] of Object.entries(ferramentas))if(origem===painel.dataset.painel){
    const b=el("a","cartao-ferramenta",'<b>'+t+'</b><span>'+d+'</span>');b.href="#"+k;lista.append(b);
  }
  painel.append(lista);
}
paineis.decidir.append($("#decidir"));
cardapio(paineis.praticar,"Praticar","Escolha uma ferramenta. Ela abre sozinha, e você volta aqui quando terminar.");
paineis.casos.append($("#casosIntegrais"));
cardapio(paineis.casos,"Mais prática de escritório","Exercícios curtos de atendimento, complementares aos 10 casos.");
paineis.progresso.append($("#jornada"));
const provas=$("#provasFinais");
if(provas){
  paineis.progresso.prepend(el("a","av-provas-link",'<span>Provas finais por módulo</span>'));
  paineis.progresso.firstElementChild.href="#provasFinais";
  paineis.progresso.append(provas);
}
const treino=el("p","dc-progresso");
const contar=()=>{const r=window.Decidir?.resumo();if(r)treino.innerHTML='<b>Treino de decisão:</b> '+r.dominados+' de '+r.total+' leituras de gráfico dominadas, '+r.sit+' de '+r.nSit+' situações firmes, '+r.num+' de '+r.nNum+' casos de números certos e '+r.casos+' de '+r.nCasos+' encomendas aprovadas. <a href="#decidir">Treinar</a>'};
paineis.progresso.append(treino);
cardapio(paineis.progresso,"Seu material","");
/* Ferramenta aberta */
const voltar=el("button","voltar");voltar.type="button";
const palco=el("div","palco");
paineis.ferramenta.append(voltar,palco);
const guarda=el("div");guarda.hidden=true;document.body.append(guarda);
for(const s of ["#practice","#reading","#oficinaCub"])guarda.append($(s));
guarda.append(v6);
if($("#videos"))guarda.append($("#videos"));
$(".banner")?.remove();$(".study-nav")?.remove();
/* Barra de navegação */
const barra=el("nav","barra-app");barra.setAttribute("aria-label","Áreas da Academia");
barra.innerHTML=Object.entries(nomes).map(([k,n])=>'<a href="#'+k+'" data-aba="'+k+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+icones[k]+'</svg><span>'+n+'</span></a>').join("");
document.body.append(barra);
let atual="aulas";
function mostrar(painel,aba=painel){
  if(painel==="progresso")contar();
  for(const k in paineis)paineis[k].hidden=k!==painel;
  barra.querySelectorAll("a").forEach(a=>a.toggleAttribute("aria-current",a.dataset.aba===aba));
  topo.hidden=painel==="decidir"||painel==="ferramenta"||painel==="progresso";
  atual=aba;
}
function abrirFerramenta(k){
  const [titulo,,origem,seletor]=ferramentas[k];
  palco.querySelector(".titulo-ferramenta")?.remove();
  palco.querySelectorAll(":scope > *").forEach(n=>guarda.append(n));
  if(seletor)palco.append($(seletor));
  else{palco.append(v6);const i=v6tabs.indexOf(k);v6.querySelectorAll(".strip button")[i]?.click()}
  voltar.textContent="‹ "+nomes[origem];voltar.onclick=()=>ir(origem);
  palco.prepend(el("h2","titulo-ferramenta",titulo));
  palco.querySelector(".titulo-ferramenta ~ .titulo-ferramenta")?.remove();
  mostrar("ferramenta",origem);
}
/* Rotas: áreas, ferramentas e âncoras antigas (#practice, #statsLab, #lesson…) */
function ir(rota,rolar=true){
  rota=(rota||"").replace(/^#/,"");
  if(nomes[rota]){mostrar(rota);if(rota==="videos")videosPlus();if(rolar)scrollTo(0,0);return true}
  if(ferramentas[rota]){abrirFerramenta(rota);if(rolar)scrollTo(0,0);return true}
  const alvo=rota&&document.getElementById(rota);
  if(!alvo)return false;
  if(alvo.closest("#labLivre")){mostrar("aulas");segmento("livre")}
  else if(alvo.closest("#normasEtica")){mostrar("aulas");segmento("norma")}
  else if(alvo.closest("#statsLab")){mostrar("aulas");segmento("estat")}
  else if(alvo.closest(".layout")){mostrar("aulas");segmento("guiado")}
  else if(alvo.closest("#practice"))abrirFerramenta("simulador");
  else if(alvo.closest("#oficinaCub"))abrirFerramenta("cub");
  else if(alvo.closest("#reading"))abrirFerramenta("residuos");
  else if(alvo.closest("#videos")){mostrar("videos");videosPlus()}
  else{const p=alvo.closest("[data-painel]");if(p&&p.dataset.painel!=="ferramenta")mostrar(p.dataset.painel)}
  if(alvo.tagName==="DETAILS")alvo.open=true;
  if(rolar)requestAnimationFrame(()=>alvo.scrollIntoView({block:"start"}));
  return true;
}
document.addEventListener("click",e=>{
  const a=e.target.closest('a[href^="#"]');
  if(!a||e.defaultPrevented)return;
  const h=a.getAttribute("href");
  if(h.length>1&&ir(h)){e.preventDefault();history.replaceState(null,"",h)}
},true);
addEventListener("hashchange",()=>ir(location.hash));
/* Continuar de onde parei */
function desenharTopo(){
  const j=window.Jornada?.estado?.();
  const guiadas=document.querySelector("#progress"),feitas=guiadas?.value||0;
  const aula=$("#choose")?.selectedOptions[0]?.textContent?.replace(/^✓ /,"")||"";
  let txt,acao;
  if(feitas<10){txt="Aula "+aula;acao=()=>{ir("aulas");segmento("guiado");$("#lesson")?.scrollIntoView()}}
  else if(j?.passo){txt=j.passo.text+" · "+j.passo.skill;acao=()=>{ir(j.passo.hash);window.Jornada.retomar()}}
  else{txt="Todas as competências demonstradas. Revise seu portfólio.";acao=()=>ir("portfolio")}
  topo.innerHTML='<div><small>Continue de onde parou</small><b></b><span class="mini"></span></div><button type="button" class="primary">Continuar ›</button>';
  topo.querySelector("b").textContent=txt;
  topo.querySelector(".mini").textContent=feitas+"/10 aulas do caso guiado"+(j?" · "+j.feitas+"/"+j.total+" competências":"");
  topo.querySelector("button").onclick=acao;
}
document.addEventListener("academia:jornada",desenharTopo);
document.addEventListener("academia:progresso",()=>setTimeout(desenharTopo));
new MutationObserver(desenharTopo).observe($("#choose"),{childList:true});
desenharTopo();
const legado={"":"aulas",formacao:"formacao",norma:"norma",grau:"grau",intervalos:"intervalos",clinica:"clinica",escritorio:"escritorio",revisao:"revisao",portfolio:"portfolio"};
const h=location.hash.slice(1);
if(!ir(legado[h]??h,false))mostrar("aulas");
if(h==="provasFinais")requestAnimationFrame(()=>document.getElementById(h)?.scrollIntoView());
if(h==="videos")avancado.open=true; // link antigo direto para a biblioteca completa
window.Academia={ir,segmento};
})();
