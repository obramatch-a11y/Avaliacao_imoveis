(()=>{
"use strict";
const groups=[
 ["Visão geral","Início",["projetos","painel","banco"]],
 ["Dados de mercado","Dados",["avaliando","pesquisa","base","geografia","variaveis"]],
 ["Análise estatística","Análise",["exploratoria","matriz","laboratorio","modelo","checklist"]],
 ["Avaliação","Avaliação",["minuta","fatores","custos","exportar"]],
 ["Vistoria, orçamento e estudo","Mais",["diagnostico","orca","licitacoes","referencias","academia","estudo","residencia","ia","nuvem"]]
];
const paths=["M3 10 12 3l9 7v11h-6v-7H9v7H3Z","M3 4h18v16H3ZM3 10h18M3 15h18M9 10v10","M4 20V9m8 11V4m8 16v-7","M6 3h12v18H6ZM9 8h6M9 12h6M9 16h3","M3 6h18M3 12h18M3 18h18"];
const svg=d=>'<svg width="20" height="20" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>';
const search=document.createElement("button");
search.className="ic";search.id="commands";search.title="Buscar módulo (Ctrl+K)";
search.setAttribute("aria-label",search.title);
search.innerHTML=svg("M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 1 1 16 0")+'<span>Buscar · Ctrl K</span>';
document.querySelector("#bTema").before(search);
const menu=document.createElement("dialog"),dock=document.createElement("nav");
dock.id="destinos";dock.setAttribute("aria-label","Destinos");
menu.id="palette";menu.setAttribute("aria-label","Navegar");
menu.innerHTML='<form method="dialog"><input type="search" placeholder="Buscar módulos" aria-label="Buscar módulos"><button class="btn">Fechar</button></form><section></section>';
document.body.append(dock,menu);
const field=menu.querySelector("input"),list=menu.querySelector("section");
const clean=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function show(index){
 const term=clean(field.value);
 list.replaceChildren();
 groups.forEach(([title,,keys],i)=>{
  if(!term&&index!=null&&i!==index)return;
  const area=document.createElement("div");
  for(const id of keys){
   if(id==="licitacoes"&&!term)continue; // só aparece quando buscado; o acesso normal é por Orçamentos
   const name=({estudo:"Academia · aulas e progresso",residencia:"Residência prática",modelo:i===3?"Estimativa e revisão normativa":"Modelagem e gráficos",ia:"Assistente técnico",diagnostico:"Vistoria",nuvem:"Configurações"})[id]||IE.modulos.find(m=>m.id===id)?.titulo;
   if(!name||!clean(title+" "+name+" "+id+(id==="licitacoes"?" licitacoes CNPJ SINAPI PNCP edital":id==="academia"?" curso treinamento professor aulas":id==="diagnostico"?" vistoria diagnostico construtivo patologia inspecao":id==="nuvem"?" configuracoes ajustes preferencias":"")).includes(term))continue;
   const link=document.createElement("a");
   link.textContent=name;
   link.href=["estudo","residencia"].includes(id)?"/static/"+id+".html":"#"+id;
   link.onclick=e=>{
    menu.close();
    if(!IE.P&&link.hash&&!["projetos","banco","pesquisa","licitacoes","academia"].includes(id)){
     e.preventDefault();IE.ir("projetos");IE.u.toast("Crie ou abra um projeto para acessar "+name);
    }
   };
   area.append(link);
  }
  if(area.childElementCount){
   const h=document.createElement("h3");h.textContent=title;area.prepend(h);list.append(area);
  }
 });
 if(!list.children.length)list.textContent="Nenhum módulo encontrado.";
}
function open(i){
 field.value="";show(i);menu.showModal();
 if(i==null)field.focus();else list.querySelector("a")?.focus();
 menu.scrollTop=0;
}
field.oninput=()=>show();
field.onkeydown=e=>{if(e.key==="Escape"){e.preventDefault();menu.close()}if(e.key==="Enter"){e.preventDefault();list.querySelector("a")?.click()}};
search.onclick=()=>open();
document.addEventListener("keydown",e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){e.preventDefault();menu.open?menu.close():open()}
});
groups.forEach(([,label],i)=>{
 const b=document.createElement("button");
 b.innerHTML=svg(paths[i])+label;b.onclick=()=>i===0?IE.ir("projetos"):open(i);dock.append(b);
});
function active(){
 const id=IE.rotaId(location.hash||"#projetos");
 const index=groups.findIndex(g=>g[2].includes(id));
 Array.from(dock.children).forEach((b,i)=>b.setAttribute("aria-current",i===index?"page":"false"));
}
addEventListener("hashchange",active);active();
})();
