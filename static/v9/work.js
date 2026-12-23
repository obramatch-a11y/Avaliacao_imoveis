/* Estação de trabalho. Revisões pessoais são separadas do cálculo do modelo. */
(function (IE) {
"use strict";
const {esc:e,num}=IE.u;
const fmt=x=>Number.isFinite(x)?x.toLocaleString("pt-BR",{maximumFractionDigits:3}):"—";
const day=s=>/^\d{4}-\d\d-\d\d$/.test(s||"")?s.split("-").reverse().join("/"):"Sem data";
const reports=p=>p.oficina?.reports||[];
const used=p=>p.amostras.filter(a=>a.usar);
const store=p=>p.cadernoV9??={};
const save=()=>IE.salvar(true,true);
const link=(id,title)=>'<a href="#'+id+'">'+title+'</a>';
const field=(key,title,value="",type="text")=>'<label>'+title+(type==="memo"?'<textarea rows="3" name="'+key+'">'+e(value)+'</textarea>':'<input type="'+type+'" name="'+key+'" value="'+e(value)+'">')+'</label>';
const node=(tag,cls,html)=>{const n=document.createElement(tag);n.className=cls;n.innerHTML=html;return n};
const stages=[
 ["painel","Identificação","Informe contratante, finalidade e data de referência."],
 ["avaliando","Imóvel avaliando","Confira endereço, tipologia e áreas do imóvel."],
 ["diagnostico","Vistoria","Documente a inspeção e as limitações do trabalho."],
 ["pesquisa","Pesquisa de mercado","Registre área, preço, situação e uma fonte identificável."],
 ["base","Saneamento","Confira duplicidades, atributos e justificativas de exclusão."],
 ["modelo","Modelagem","Salve um modelo ou registre a memória de cálculo de outro método na minuta."],
 ["modelo","Validação técnica","Examine resíduos, extrapolações e a adequação do método."],
 ["minuta","Valor adotado","Registre o valor, a unidade e a justificativa técnica."],
 ["exportar","Laudo e entrega","Revise a minuta, exporte e assine externamente quando aplicável."]
];
function totalValido(v){
 return /^(?:R\$\s*)?(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d{1,2})?$/.test((v||"").trim())&&Number.isFinite(num(v))&&num(v)>0;
}
function vinculo(p){
 const d=store(p),m=p.modelos?.find(x=>x.data===d.dataModelo&&x.nome===d.nomeModelo&&x.assinatura===d.assinaturaModelo);
 return m&&m.data&&m.n>0?m:null;
}
function atual(p,m){
 return !!m&&m.versaoBase!=null&&m.versaoBase===(p.revisaoTecnica||0)&&m.n===used(p).length;
}
IE.associarModelo=(p,m)=>{
 Object.assign(store(p),{nomeModelo:m?.nome||"",dataModelo:m?.data||"",assinaturaModelo:m?.assinatura||"",versaoValor:null,validado:false,entregue:false});
};
function pesquisada(a){
 const area=[a.area_privativa,a.area_territorial,a.area_construida].some(x=>num(x)>0);
 const origem=[a.url,a.fonte,a.referencia,...(Array.isArray(a.evidenciasV9)?a.evidenciasV9:[]).map(r=>r?.ref)]
   .some(x=>x&& !/^(manual|importado|-)$/i.test(String(x).trim())&&String(x).trim().length>=2);
 return area&&num(a.valor_total)>0&&origem&&!!String(a.natureza||"").trim();
}
function faltaMemoria(d){
 const method=(d.metodo||"").trim(),source=(d.fonteCalculo||"").trim(),calc=(d.memoria||"").trim();
 if(!/[a-zá-ú]{3}/i.test(method)||/^(em estudo|teste|pendente|a definir)$/i.test(method))return "Identifique o método utilizado.";
 if(!/[a-zá-ú]{2}/i.test(source)||source.length<4)return "Identifique a fonte ou o documento usado.";
 if((calc.match(/\d+(?:[.,]\d+)*/g)||[]).length<2||!/[+×*/÷=−-]|\d\s*x\s*\d|soma|média|mediana|produto|divid|menos|vezes|taxa|fator|desconto/i.test(calc))return "Mostre os valores e a operação usada no cálculo.";
 if(!totalValido(d.resultadoCalculo))return "Informe o resultado positivo do cálculo em reais.";
 return "";
}
function memoria(p){
 const d=store(p);
 return !vinculo(p)&&!faltaMemoria(d)&&d.versaoMemoria===(p.revisaoTecnica||0);
}
function pendenciaValor(p){
 const d=store(p);
 if(!(atual(p,vinculo(p))||memoria(p)))return "Vincule um modelo atual ou registre a memória de cálculo.";
 if(!totalValido(d.valor))return "Informe um valor positivo em reais.";
 if(new Set((d.fundamento||"").toLowerCase().match(/[a-zá-ú]{2,}/g)||[]).size<3)return "Explique o que sustenta o valor adotado.";
 return "";
}
function checklist(p){
 const d=store(p),a=p.avaliando||{},r=reports(p),u=used(p),evidence=atual(p,vinculo(p))||memoria(p);
 const steps=[!!(p.contratante?.trim()&&p.finalidade_trabalho?.trim()&&p.data_ref),
 !!(a.endereco&&a.tipologia&&[a.area_privativa,a.area_territorial,a.area_construida].some(v=>num(v)>0)),
 r.length>0,p.amostras.some(pesquisada),!!u.length&&u.every(pesquisada)&&!!d.base,
 evidence,!!d.validado&&evidence,!pendenciaValor(p)&&d.versaoValor===(p.revisaoTecnica||0)];
 return [...steps,!!d.entregue&&steps.every(Boolean)];
}
const route=p=>{const done=checklist(p);return {done,next:done.indexOf(false),count:done.filter(Boolean).length}};
function actions(p,onPanel=false){
 const {next}=route(p),n=next<0?null:stages[next];
 return '<div class="w9-actions">'+(n?'<a class="btn pri" href="#'+n[0]+'">'+(next===0?'Identificar trabalho':n[1])+' →</a>':'')+
 (onPanel?"":link("painel","Ver roteiro"))+link("geografia","Mapa e fontes")+link("minuta","Minuta")+'</div>';
}
function panel(v){
 const p=IE.P,d=store(p),r=reports(p),{done,count,next}=route(p);
 const reminders=r.filter(x=>!x.done).sort((a,b)=>(a.due||"9999").localeCompare(b.due||"9999"));
 const latest=p.labHistorico?.at(-1),photo=r.find(x=>/^data:image\/jpeg;base64,/.test(x.photo))?.photo;
 const m=vinculo(p);
 const html='<header class="w9-head"><div><small>AVALIA   /   ROTEIRO DO PROJETO</small><h1>'+e(p.nome)+'</h1><p>Marcos '+count+'/9 · Amostras ativas '+used(p).length+'/'+p.amostras.length+'</p><progress value="'+count+'" max="9" aria-label="Marcos registrados"></progress></div>'+
 (photo?'<img alt="Registro de vistoria" src="'+e(photo)+'">':'')+'</header>'+
 '<p class="w9-tip">'+(next<0?'Roteiro preenchido. Confira a versão final.':e(stages[next][2]))+'</p>'+actions(p,true)+
 '<div class="w9-grid"><section><h2>Roteiro de avaliação</h2><ol class="w9-path">'+stages.map(([id,name,detail],i)=>
 '<li class="'+(done[i]?'complete':i===next?'current':'')+'"><a href="#'+id+'"><b>'+String(i+1).padStart(2,"0")+'</b><span>'+name+'<small>'+detail+'</small></span><em>'+(done[i]?'Registrado':i===next?'Agora':'Pendente')+'</em></a></li>').join("")+
 '</ol><p>Indicadores de organização. O enquadramento e a conclusão técnica dependem do avaliador.</p></section>'+
 '<section><h2>Dados do trabalho</h2><form id="w9-id">'+field("nome","Projeto",p.nome)+field("contratante","Contratante",p.contratante)+field("finalidade_trabalho","Finalidade",p.finalidade_trabalho)+field("data_ref","Data de referência",p.data_ref,"date")+field("prazo","Entrega prevista",d.prazo,"date")+
 '<button class="btn pri">Salvar dados</button></form><h2>Agenda</h2><p>Entrega · '+day(d.prazo)+'</p>'+
 (reminders.map(x=>'<p>'+link("diagnostico",e(x.sign||"Vistoria"))+' · '+e(x.owner||"Sem responsável")+' · '+day(x.due)+'</p>').join("")||'<p>Sem acompanhamentos abertos.</p>')+
 '<h2>Análises</h2><p class="v10-note">'+(m?e(m.nome)+(atual(p,m)?" · base atual":" · refaça o ajuste para a base atual"):"Sem modelo vinculado. "+link("minuta",memoria(p)?"Ver memória de cálculo":"Vincular modelo ou registrar memória"))+'</p><p>'+link("laboratorio","Laboratório")+' · '+ (p.modelos?.length||0)+' modelos salvos · '+link("modelo","Comparar")+'</p>'+
 (latest?'<p>Última rodada · '+e(latest.response)+' · '+latest.models.length+' candidatos</p>':'')+
 '<p>'+link("variaveis","Variáveis")+' · '+link("fatores","Fatores")+' · '+link("custos","Evolutivo")+' · '+link("orca","Orçamentos")+'</p>'+
 '<h2>Revisões pessoais</h2>'+[["base","Revisei a base e as exclusões"],["validado","Revisei o método e os resultados"],["entregue","Concluí a entrega"]].map(([k,t])=>'<label class="w9-check"><input type="checkbox" data-review="'+k+'" '+(d[k]?'checked':'')+'> '+t+'</label>').join("")+
 '<p>Ao alterar dados técnicos, refaça as revisões.</p></section></div>';
 const root=node("div","page w9",html);v.replaceChildren(root);
 const form=root.querySelector("form");
 const identity=node("details","v11-id","");
 identity.open=!done[0];
 identity.append(node("summary","",done[0]?"Editar identificação":"Identificar trabalho"));
 for(const k of ["nome","contratante","finalidade_trabalho","data_ref"])form.elements.namedItem(k).required=true;
 form.elements.contratante.placeholder="Pessoa ou empresa";
 form.elements.finalidade_trabalho.placeholder="Ex. Compra e venda";
 form.elements.prazo.parentNode.firstChild.textContent="Entrega prevista (opcional)";
 const heading=form.previousElementSibling;
 heading.remove();identity.append(form);
 root.querySelector(".w9-grid").before(identity);
 if(!done[0]){
  root.querySelector(".w9-tip").remove();
  root.querySelector(".w9-actions").remove();
 }
 if(!done[3]&&p.amostras.length){
   const step=root.querySelector(".w9-path li:nth-child(4) a");
   step.href="#base";step.querySelector("small").textContent="Complete área, preço, situação e fonte. Selecione a linha e toque em Editar ficha.";
   if(next===3){
     const primary=root.querySelector(".w9-actions .pri");
     primary.href="#base";primary.textContent="Completar ficha →";
     root.querySelector(".w9-tip").textContent=step.querySelector("small").textContent;
   }
 }
 function focusId(){
   identity.open=true;
   const inputs=Array.from(form.querySelectorAll("input"));
   (inputs.find(i=>!i.value.trim())||inputs[0]).focus();
   form.scrollIntoView({block:"center"});
 }
 root.querySelectorAll('a[href="#painel"]').forEach(a=>a.onclick=ev=>{ev.preventDefault();focusId()});
 form.onsubmit=ev=>{ev.preventDefault();let values=Object.fromEntries(new FormData(form));
 for(const k of ["nome","contratante","finalidade_trabalho","data_ref"]){
   values[k]=values[k].trim();
   if(!values[k]){form.elements.namedItem(k).focus();return IE.u.toast("Preencha o campo indicado.",true)}
 }
 d.prazo=values.prazo;delete values.prazo;
 const mudou=p.data_ref!==values.data_ref;
 if(p.contratante!==values.contratante||p.finalidade_trabalho!==values.finalidade_trabalho)d.entregue=false;
 Object.assign(p,values);
 document.querySelector("#projNome").value=p.nome;IE.salvar(true,!mudou);panel(v);v.scrollTop=0;IE.u.toast("Dados registrados.")};
 root.querySelectorAll("[data-review]").forEach(x=>x.onchange=()=>{
 const k=x.dataset.review;
 if(x.checked&&((k==="base"&&(!used(p).length||!used(p).every(pesquisada)))||(k==="validado"&&!done[5])||(k==="entregue"&&!done.slice(0,8).every(Boolean)))){
   x.checked=false;IE.u.toast(k==="base"?"Confira área, preço, situação e fonte das amostras selecionadas.":k==="validado"?"Vincule um modelo atual ou registre o cálculo de outro método.":"Revise as etapas pendentes antes de concluir.",true);return;
 }
 d[k]=x.checked;if(!x.checked){d.entregue=false;if(k==="base")d.validado=false}save();
 const values=Object.fromEntries(new FormData(form));panel(v);
 for(const [k,val] of Object.entries(values))v.querySelector("form").elements.namedItem(k).value=val;
 });
}
function draft(v){
 const p=IE.P,d=store(p),a=p.avaliando||{};
 const root=node("div","page w9",'<small>DOCUMENTOS</small><h1>Minuta de avaliação</h1><p>Prévia de trabalho. Revise os anexos, os limites e os resultados antes da emissão.</p><div class="w9-grid"><form>'+
 field("metodo","Método e justificativa",d.metodo,"memo")+'<details class="v10-memory"><summary>Outro método · memória de cálculo</summary><p>Para fatores, renda ou outro método, deixe o modelo sem vínculo. Informe fontes, operações e resultado.</p>'+field("fonteCalculo","Fonte ou documento",d.fonteCalculo)+field("memoria","Valores e operação",d.memoria,"memo")+field("resultadoCalculo","Resultado do cálculo (R$)",d.resultadoCalculo)+'<p class="v11-hint" role="status"></p>' +'<button class="btn" type="button" data-confirm>Registrar cálculo desta base</button></details>'+field("valor","Valor total adotado (R$)",d.valor)+field("fundamento","Fundamentação do valor",d.fundamento,"memo")+'<p class="v11-status" role="status"></p><button type="button" class="btn" data-value>Confirmar valor desta base</button>'+field("limites","Ressalvas e limitações",d.limites,"memo")+field("autor","Responsável e registro",d.autor)+
 '<p role="status"></p><button type="button" class="btn pri">Imprimir minuta / PDF</button> '+link("exportar","Exportar dados")+'</form><article class="w9-paper"></article></div>');
 v.replaceChildren(root);
 const form=root.querySelector("form"),paper=root.querySelector("article");
 root.classList.add("v12-draft");
 for(const key of ["valor","resultadoCalculo"])form.elements.namedItem(key).inputMode="decimal";
 form.elements.memoria.placeholder="Ex. 82 m² × R$ 5.300/m² = R$ 434.600";
 form.elements.fundamento.placeholder="Que evidências sustentam o valor adotado?";
 const preview=node("button","btn v10-preview","Ver prévia");preview.type="button";root.querySelector("h1").after(preview);
 preview.onclick=()=>{paper.tabIndex=-1;paper.focus({preventScroll:true});paper.scrollIntoView({block:"start"})};
 const pick=node("label","v10-model","Modelo de referência<select><option value=''>Sem vínculo</option></select>");
 const sel=pick.querySelector("select");
 (p.modelos||[]).forEach((m,i)=>{
  const option=new Option(m.nome+" · "+day(String(m.data||"").slice(0,10))+(atual(p,m)?"":" · histórico"),String(i));
  sel.add(option);if(vinculo(p)===m)option.selected=true;
 });
 form.prepend(pick);
 for(const [el,title] of [[pick,"1. Método e cálculo"],[form.elements.valor.parentNode,"2. Valor adotado"],[form.elements.limites.parentNode,"3. Revisão e emissão"]])el.before(node("h2","v12-section",title));
 const back=node("button","btn","Voltar à edição");back.type="button";back.onclick=()=>pick.querySelector("select").focus();
 paper.after(back);
 form.querySelector("[data-confirm]").onclick=()=>{
   const msg=vinculo(p)?"Escolha Sem vínculo para usar outro método.":faltaMemoria(d);
   form.querySelector(".v11-hint").textContent=msg||"Memória registrada. Confira as operações antes de validar.";
   if(msg)return;
   delete d.versaoValor;
   d.versaoMemoria=p.revisaoTecnica||0;d.validado=d.entregue=false;save();render();IE.u.toast("Memória registrada para revisão.");
 };
 form.querySelector("[data-value]").onclick=()=>{
   const msg=pendenciaValor(p);
   if(msg){form.querySelector(".v11-status").textContent=msg;return}
   d.versaoValor=p.revisaoTecnica||0;d.entregue=false;save();render();
 };
 sel.onchange=()=>{delete d.versaoValor;delete d.versaoMemoria;IE.associarModelo(p,sel.value===""?null:p.modelos[+sel.value]);save();render()};
 function render(){
 const m=vinculo(p);
 const trace=m?'<h3>Memória do modelo</h3><p>'+e(m.nome)+' · '+day(String(m.data).slice(0,10))+' · '+e(m.scale||"")+'</p><p>'+e(m.n)+' observações · R² ajustado '+fmt(m.r2aj)+' · RMSE de validação '+fmt(m.rmse)+'</p><p>'+(atual(p,m)?"Vinculado à base atual.":"Histórico. Refaça o ajuste antes da validação.")+'</p>':d.memoria?'<h3>Memória de cálculo</h3><p>'+e(d.fonteCalculo||"Fonte pendente")+'</p><p>'+e(d.memoria)+'</p><p>Resultado (R$) · '+e(d.resultadoCalculo||"Pendente")+'</p><p>'+(memoria(p)?"Registrada pelo avaliador.":"Rascunho. Confirme a memória para a base atual.")+'</p>':'<p>Sem modelo vinculado.</p>';
 const steps=checklist(p),value=totalValido(d.valor)?num(d.valor):null,r=reports(p),u=used(p),pend=stages.filter((x,i)=>!steps[i]&&i<8);
 const confirmed=steps[7];
 form.querySelector(".v11-status").textContent=confirmed?"Valor confirmado para esta revisão.":d.valor?(pendenciaValor(p)||"Valor em rascunho. Confira e confirme para esta base."):"";
 form.querySelector("[data-value]").disabled=confirmed;
 paper.innerHTML='<small>MINUTA · SEM ASSINATURA</small><h2>'+e(p.nome)+'</h2><p>'+e(p.contratante||"Contratante pendente")+' · '+day(p.data_ref)+'</p><p>'+e(p.finalidade_trabalho||"Finalidade pendente")+'</p><h3>Imóvel</h3><p>'+e(a.endereco||"Endereço pendente")+' · '+e(a.tipologia||"Tipologia pendente")+'</p>'+
 '<h3>Vistoria</h3>'+(r.map(x=>'<p>'+e([x.date,x.where,x.sign,x.proof,x.next].filter(Boolean).join(" · "))+'</p>'+((x.photo||x.tracos?.length)?drawing(x):"")).join("")||'<p>Sem ocorrência registrada.</p>')+
 '<h3>Método e dados</h3><p>'+e(d.metodo||"Método pendente")+'</p><p>'+u.length+' de '+p.amostras.length+' elementos habilitados na base.</p>'+trace+
 '<p>Registros habilitados · '+(u.map(x=>"#"+e(x.id)).join(", ")||"nenhum")+'</p>'+
 '<h3>'+(confirmed?'Valor total adotado pelo avaliador':'Valor em rascunho · não confirmado para esta base')+'</h3><strong>'+(value>0&&Number.isFinite(value)?value.toLocaleString("pt-BR",{style:"currency",currency:"BRL"}):"Pendente")+'</strong><p>'+e(d.fundamento||"Justificativa pendente")+'</p><h3>Limitações</h3><p>'+e(d.limites||"Revisar limitações")+'</p><p>'+e(d.autor||"Responsável pendente")+'</p>'+
 (pend.length?'<p>Revisar · '+pend.map(x=>link(x[0],x[1])).join(", ")+'</p>':'');
 }
 form.oninput=ev=>{if(ev.target===sel)return;if(["metodo","memoria","fonteCalculo","resultadoCalculo","valor","fundamento"].includes(ev.target.name)){d.validado=false;delete d.versaoValor}
 if(["metodo","memoria","fonteCalculo","resultadoCalculo"].includes(ev.target.name)){delete d.versaoMemoria;form.querySelector(".v11-hint").textContent=""}Object.assign(d,Object.fromEntries(new FormData(form)));d.entregue=false;IE.salvar(false,true);render()};
 form.onchange=()=>IE.flush();form.onsubmit=ev=>ev.preventDefault();render();
 form.querySelector("button.pri").onclick=()=>{
 const win=window.open("","_blank");if(!win)return IE.u.toast("Permita a abertura da janela de impressão.",true);
 win.opener=null;win.document.write('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><title>Minuta de avaliação</title><style>body{font:12pt/1.55 Georgia;color:#123;overflow-wrap:anywhere}p{white-space:pre-line}img{max-width:80%;max-height:300px}h2,h3{break-after:avoid}</style><body>'+paper.innerHTML+'</body></html>');win.document.close();win.focus();win.print();
 };
}
function portfolio(page,p){
 const rows=IE.indice().filter(x=>!x.arquivado&&x.id!==p.id&&x.prazoV9)
 .sort((a,b)=>a.prazoV9.localeCompare(b.prazoV9));
 const target=page.querySelector(".project-list");
 if(!target||!rows.length)return;
 const box=node("details","w9-guide",'<summary>Outras entregas · '+rows.length+'</summary>');
 rows.forEach(item=>{
   const btn=node("button","btn",day(item.prazoV9)+" · "+e(item.nome));
   btn.onclick=()=>{if(IE.abrir(item.id))IE.ir("painel")};
   box.append(btn);
 });
 target.after(box);
}
IE.registrar("painel","Roteiro",panel);
IE.registrar("minuta","Minuta",draft);
IE.TABS.unshift(["painel","Roteiro"]);
IE.TABS.splice(-1,0,["minuta","Minuta"]);
function locationOf(a){
 const lat=num(a.latitude),lng=num(a.longitude);
 return [lat,lng].every(Number.isFinite)&&Math.abs(lat)<=90&&Math.abs(lng)<=180?[lat,lng]:null;
}
function inside([x,y],coords){
 let yes=false;
 for(let i=0,j=coords.length-1;i<coords.length;j=i++){
  const [a,b]=coords[i],[c,d]=coords[j];
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes;
 }
 return yes;
}
function market(page,p){
 const root=node("section","w9 w9-market",'<h3>Comparáveis e fontes</h3><div class="w9-actions"><label>Raio em km<input type="number" min="0" step="any" placeholder="Todos" class="radius"></label><label>Filtrar<input type="search" placeholder="Bairro ou fonte" class="query"></label><button class="btn draw">Traçar área</button><button class="btn clear">Limpar filtros</button></div><p class="map-tip" role="status"></p><div class="w9-map" aria-label="Mapa de comparáveis"></div><p class="map-attribution">Mapa local. <button class="btn streets">Carregar ruas do OpenStreetMap</button> A consulta envia a região exibida ao provedor.</p><div class="w9-results"></div><div class="w9-evidence"></div>');
 page.querySelector("h2").after(root);
 const q=s=>root.querySelector(s),a=locationOf(p.avaliando),items=p.amostras.map((row,i)=>({row,i,pt:locationOf(row)}));
 q(".radius").disabled=!a;
 let map,layer,points=[],drawing=false,focused=null;
 const list=q(".w9-results"),detail=q(".w9-evidence");
 const compare=node("details","v10-pair","<summary>Comparar dois imóveis</summary><div></div>");
 list.after(compare);
 let pair=[],currentRows=[];
 function updatePair(rows){
  currentRows=rows;
  compare.hidden=rows.length<2;
  const area=compare.querySelector("div");area.replaceChildren();
  if(compare.hidden)return;
  const inputs=[0,1].map(j=>{
   const control=document.createElement("select");control.setAttribute("aria-label","Imóvel "+(j?"B":"A"));
   rows.forEach(x=>control.add(new Option("#"+x.row.id+" · "+(x.row.bairro||x.row.fonte||"Sem bairro"),String(x.i))));
   control.value=String(rows.some(x=>x.i===pair[j])?pair[j]:rows[j].i);area.append(control);return control;
  });
  const result=node("div","v10-pair-result","");area.append(result);
  function refresh(changed){
   if(inputs[0].value===inputs[1].value)inputs[1-changed].value=String(rows.find(x=>x.i!==+inputs[changed].value).i);
   pair=inputs.map(x=>+x.value);
   const ab=pair.map(i=>p.amostras[i]);
   result.innerHTML='<table><thead><tr><th>Característica</th>'+ab.map(r=>'<th>#'+e(r.id)+'</th>').join("")+'</tr></thead><tbody>'+
   [["Situação",r=>r.natureza],["Área (m²)",r=>fmt(num(r.area_privativa))],["Preço (R$)",r=>fmt(num(r.valor_total))],["R$/m²",r=>fmt(IE.valor(r,"valor_unitario"))],["Bairro",r=>r.bairro],["Fonte",r=>r.fonte],["Data",r=>day(r.data_coleta)],["Uso",r=>r.usar?"Na análise":"Fora da análise"],["Verificações",r=>r.evidenciasV9?.length||0]].map(([t,get])=>'<tr><th>'+t+'</th>'+ab.map(r=>'<td>'+e(get(r)??"—")+'</td>').join("")+'</tr>').join("")+'</tbody></table>';
  }
  inputs.forEach((c,j)=>c.onchange=()=>refresh(j));refresh(0);
 }
 function select(item){
  const {row:r,i,pt}=item;
  focused=i;
  if(layer)layer.eachLayer(m=>{if(m.w9index!=null)m.setRadius(m.w9index===i?10:7)});
  list.querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",Number(b.dataset.index)===i));
  if(pt&&map)map.panTo(pt);
  const logs=Array.isArray(r.evidenciasV9)?r.evidenciasV9:[];
  const img=r.fotos?.find?.(x=>typeof x==="string"&&/^https:\/\//i.test(x));
  detail.innerHTML='<h3>Ficha '+e(r.id)+'</h3><p>'+e([r.titulo,r.bairro,r.fonte,r.natureza,r.data_coleta].filter(Boolean).join(" · "))+'</p>'+
    (r._dup!=null?'<p>Verificar possível duplicidade.</p>':'')+
    (/^https?:\/\//i.test(r.url)?'<a target="_blank" rel="noopener noreferrer" href="'+e(r.url)+'">Consultar fonte</a> ':'')+
    (img?'<a target="_blank" rel="noopener noreferrer" href="'+e(img)+'">Ver fotografia</a>':'')+
    '<p>'+e(r.justificativa||"")+'</p><form><label>Natureza confirmada<select name="tipo"><option>Não verificada</option><option>Oferta</option><option>Transação</option><option>Outra</option></select></label>'+field("ref","Evidência ou contato de verificação")+field("nota","Parecer sobre a utilização do dado","","memo")+'<button class="btn pri">Registrar verificação</button></form><h4>Histórico de verificação</h4>'+
    (logs.map(l=>'<p>'+e([l.data,l.tipo,l.ref,l.nota].join(" · "))+'</p>').join("")||"Sem registro.");
  const form=detail.querySelector("form");form.elements.ref.required=true;form.elements.nota.required=true;
  form.onsubmit=ev=>{ev.preventDefault();if(p!==IE.P||r!==p.amostras[i])return;
    r.evidenciasV9=logs.concat({data:new Date().toLocaleString("pt-BR"),...Object.fromEntries(new FormData(form))});
    store(p).base=false;store(p).validado=false;store(p).entregue=false;save();updatePair(currentRows);select(item);IE.u.toast("Verificação registrada.")};
  detail.scrollIntoView({block:"nearest"});
 }
 function paint(){
  const term=q(".query").value.trim().toLocaleLowerCase("pt-BR"),radius=q(".radius").valueAsNumber;
  const rows=items.filter(({row:r,pt})=>
   [r.bairro,r.fonte,r.titulo,r.id].join(" ").toLocaleLowerCase("pt-BR").includes(term)&&
   (!map||!(radius>0)||!a||(pt&&map.distance(a,pt)<=radius*1000))&&
   (drawing||points.length<3||(pt&&inside(pt,points))));
  updatePair(rows);list.replaceChildren();layer?.clearLayers();
  if(!rows.some(x=>x.i===focused)){detail.replaceChildren();focused=null}
  q(".map-tip").textContent=rows.length+" resultados · "+rows.filter(x=>x.pt).length+" com coordenadas. "+(!a?"Preencha as coordenadas do avaliando para usar o raio. ":"")+(drawing?"Toque em pelo menos três pontos e conclua a área.":"Os filtros não alteram a seleção do modelo.");
  if(map){
   if(a)L.circleMarker(a,{interactive:!drawing,radius:10,color:"#ad4400",fillColor:"#ff8c36",fillOpacity:1}).bindTooltip("Avaliando").addTo(layer);
   if(radius>0&&a)L.circle(a,{radius:radius*1000,weight:1}).addTo(layer);
   if(points.length)L.polygon(points,{color:"#c34d00",interactive:false}).addTo(layer);
  }
  for(const item of rows){
    const {row:r,i,pt}=item,val=fmt(IE.valor(r,"valor_unitario")),label="#"+r.id+" · "+(r.bairro||"Sem bairro")+" · "+val+" R$/m²";
    const b=node("button","",e(label)+(pt&&a&&map?" · "+fmt(map.distance(a,pt)/1000)+" km":"")+(!pt?" · sem coordenadas":""));
    b.dataset.index=i;b.setAttribute("aria-pressed",i===focused);b.onclick=()=>select(item);list.append(b);
    if(map&&pt){const marker=L.circleMarker(pt,{radius:i===focused?10:7,color:"#0a3d91",fillOpacity:.8,interactive:!drawing}).bindTooltip(e(label)).on("click",()=>{b.scrollIntoView({block:"nearest"});b.click()}).addTo(layer);marker.w9index=i;}
  }
 }
 q(".query").oninput=q(".radius").oninput=paint;
 q(".draw").onclick=()=>{if(drawing&&points.length<3)return IE.u.toast("Marque três ou mais pontos.",true);
 drawing=!drawing;if(drawing)points=[];q(".draw").textContent=drawing?"Concluir área":"Traçar área";paint()};
 q(".clear").onclick=()=>{q(".radius").value=q(".query").value="";points=[];drawing=false;q(".draw").textContent="Traçar área";paint()};
 const all=items.map(x=>x.pt).filter(Boolean);if(a)all.push(a);
 if(!all.length){q(".w9-map").hidden=q(".map-attribution").hidden=q(".draw").hidden=true;paint();return}
 function start(){
  if(!root.isConnected)return;
  map=L.map(q(".w9-map"),{scrollWheelZoom:false}).fitBounds(all,{maxZoom:16,padding:[26,26]});
  layer=L.layerGroup().addTo(map);
  map.on("click",ev=>{if(drawing){points.push([ev.latlng.lat,ev.latlng.lng]);paint()}});
  q(".streets").onclick=()=>{
    const tiles=L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
    tiles.on("tileerror",()=>q(".map-attribution").textContent="Ruas indisponíveis. Os pontos locais continuam acessíveis.");
    tiles.addTo(map);q(".map-attribution").textContent="Laranja · avaliando. Azul · comparáveis.";
  };
  const prev=IE.sair;IE.sair=()=>{map.remove();prev?.()};paint();
 }
 if(window.L)start();else{
  q(".draw").disabled=q(".streets").disabled=true;paint();
  const loader=document.createElement("script");loader.src="/static/v9/leaflet.js";
  loader.onload=()=>{q(".draw").disabled=q(".streets").disabled=false;start()};
  loader.onerror=()=>{q(".w9-map").textContent="Mapa indisponível. Consulte a lista.";q(".radius").disabled=true};
  document.head.append(loader);
 }
}
IE.compararV9=(root,rows,focus,unit)=>{
 if(rows.length<2)return;
 const opts=rows.map((r,i)=>'<option value="'+i+'">'+e(r.label)+'</option>').join("");
 const box=node("section","w9 w9-compare",'<h3>Comparação direta</h3><div class="w9-grid"><label>A<select>'+opts+'</select></label><label>B<select>'+opts+'</select></label></div><div class="w9-metrics"></div><p>Compare os erros na mesma escala. Verifique influência, sinais e coerência econômica antes de adotar um modelo.</p>');
 root.prepend(box);
 const [a,b]=box.querySelectorAll("select");b.selectedIndex=1;
 function update(event){
 if(a.value===b.value){
   const other=event?.target===a?b:a;
   other.selectedIndex=(other.selectedIndex+1)%rows.length;
 }
 const pair=[rows[a.value],rows[b.value]],out=box.querySelector(".w9-metrics");
 out.innerHTML='<table><thead><tr><th>Indicador</th><th>A</th><th>B</th></tr></thead><tbody>'+
 [["Variáveis",x=>x.k],["R² ajustado",x=>x.r2_ajustado],["RMSE (LOO)",x=>x.loo?.rmse],["MAE (LOO)",x=>x.loo?.mae],["Cook máximo",x=>x.max_cook],["Estimativa · "+unit,x=>x.estimativa]].map(([title,get])=>'<tr><th>'+e(title)+'</th>'+pair.map(r=>'<td>'+fmt(get(r.result))+'</td>').join("")+'</tr>').join("")+'</tbody></table>';
 const errors=pair.map(r=>r.result.loo?.rmse);
 if(errors.every(Number.isFinite)){
   const msg=errors[0]===errors[1]?"Os dois modelos têm o mesmo RMSE.":"O modelo "+(errors[0]<errors[1]?"A":"B")+" tem menor RMSE na validação. Diferença de "+fmt(Math.abs(errors[0]-errors[1]))+".";
   out.append(node("p","v10-note",e(msg)+" Confira se as amostras e a escala são as mesmas."));
 }
 pair.forEach((r,i)=>{const btn=node("button","btn","Inspecionar "+(i?"B":"A"));btn.onclick=()=>{focus(r);root.parentElement.querySelector(".lab-focus")?.scrollIntoView()};out.append(btn)});
 }
 a.onchange=b.onchange=update;update();
};
// Croqui vetorial por ocorrência. A foto original não é modificada.
function drawings(page,p){
 const entries=reports(p);
 page.querySelectorAll("button[data-index]").forEach(btn=>{
  const x=entries[Number(btn.dataset.index)];if(!x)return;
  const sketch=node("details","w9-sketch","<summary>"+(x.photo?"Marcar foto":"Desenhar croqui")+" · sem escala</summary>");
  btn.before(sketch);
  const frame=node("div","w9-frame",drawing(x));
  const wipe=node("button","btn","Desfazer traço");wipe.type="button";
  const paint=node("button","btn","Ativar desenho");paint.type="button";paint.setAttribute("aria-pressed","false");
  const info=node("p","","Ative o desenho e arraste sobre o quadro. Desative para voltar a rolar.");
  sketch.append(info,paint,wipe,frame);
  let drawingNow=false,path=null,active=null;
  paint.onclick=()=>{drawingNow=!drawingNow;paint.setAttribute("aria-pressed",drawingNow);paint.textContent=drawingNow?"Encerrar desenho":"Ativar desenho";frame.style.touchAction=drawingNow?"none":"auto"};
  wipe.onclick=()=>{if(x.tracos?.length){x.tracos.pop();frame.innerHTML=drawing(x);store(p).entregue=false;save()}};
  function point(ev){
    const box=frame.getBoundingClientRect();
    return [ev.clientX-box.left,ev.clientY-box.top].map((v,i)=>Math.max(0,Math.min(1000,Math.round(v*1000/(i?box.height:box.width))))).join(",");
  }
  frame.onpointerdown=ev=>{
   if(!drawingNow||active!==null)return;
   active=ev.pointerId;frame.setPointerCapture(active);path=[point(ev)];
  };
  frame.onpointermove=ev=>{
   if(ev.pointerId!==active||path.length>=800)return;
   path.push(point(ev));frame.querySelector("polyline:last-child").setAttribute("points",path.join(" "));
  };
  frame.onpointerup=frame.onpointercancel=ev=>{
   if(ev.pointerId!==active)return;
   if(path.length>1){(x.tracos??=[]).push(path.join(" "));store(p).entregue=false;save()}
   active=path=null;frame.innerHTML=drawing(x);
  };
 });
}
function drawing(x){
 const image=/^data:image\/jpeg;base64,/.test(x.photo);
 const lines=(Array.isArray(x.tracos)?x.tracos:[]).filter(s=>typeof s==="string"&&/^[0-9, ]+$/.test(s));
 if(!image&&!lines.length)return '<div style="position:relative;aspect-ratio:4/3;background:#f1f4fa"><svg viewBox="0 0 1000 1000" preserveAspectRatio="none" style="position:absolute;inset:0;height:100%;width:100%"><polyline fill="none" stroke="#d43c00" stroke-width="7"/></svg></div>';
 return '<div style="position:relative;'+(image?'':'aspect-ratio:4/3;background:#f1f4fa;')+'">'+(image?'<img alt="Evidência da vistoria" style="display:block;width:100%;max-height:none" src="'+e(x.photo)+'">':'')+
 '<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" style="position:absolute;inset:0;height:100%;width:100%;max-width:none;margin:0" fill="none" stroke="#e64300" stroke-width="7">'+lines.concat("").map(s=>'<polyline points="'+s+'"/>').join("")+'</svg></div>';
}
function inspection(page,p){
 drawings(page,p);
 const entries=reports(p);
 if(entries.length){
  const rooms=node("details","v10-rooms","<summary>Vistoria por ambiente · "+entries.length+" registros</summary>");
  const groups=new Map();
  for(const r of entries){const key=(r.where||"Sem ambiente").trim().toLocaleLowerCase("pt-BR");if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r)}
  for(const group of groups.values()){
    const part=node("section","","<h3>"+e(group[0].where||"Sem ambiente")+"</h3>");
    for(const r of group)part.append(node("article","v10-proof",(r.photo||r.tracos?.length?drawing(r):"")+"<p><strong>"+e(r.sign)+"</strong><br>"+e(r.proof)+"<br>"+e(r.done?"Concluído":r.next||"Pendente")+"</p>"));
    rooms.append(part);
  }
  page.querySelector("h2")?.after(rooms);
 }
 const form=page.querySelector("form");if(!form)return;
 const file=form.querySelector("[type=file]"),camera=node("button","btn","Fotografar agora");
 camera.type="button";file.parentElement.after(camera);
 camera.onclick=()=>{file.setAttribute("capture","environment");file.click();file.removeAttribute("capture")};
 const img=node("img","w9-preview","");img.alt="Prévia da vistoria";img.hidden=true;camera.after(img);
 let blob;
 file.addEventListener("change",()=>{
  if(blob)URL.revokeObjectURL(blob);
  img.hidden=!file.files.length;
  if(!img.hidden)img.src=blob=URL.createObjectURL(file.files[0]);
 });
 const previous=IE.sair;
 IE.sair=()=>{if(blob)URL.revokeObjectURL(blob);previous?.()};
 const note=node("p","wide","Rascunho dos campos salvo no projeto. Guarde as fotos originais separadamente.");
 form.prepend(note);
 const draw=p.cadernoV9?.inspecao||{};
 for(const k of ["date","where","sign","proof","cause","prognosis","specialist","test","next","due","owner"]){
   const el=form.elements.namedItem(k);if(el&&draw[k])el.value=draw[k];
 }
 form.addEventListener("input",()=>{
  const d=store(p);d.inspecao={};
  for(const el of form.querySelectorAll("input[name]:not([type=file])"))d.inspecao[el.name]=el.value;
  IE.salvar(false,true);
 });
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 if(Speech){
   const btn=node("button","btn","Ditar evidências"),status=node("p","wide","O ditado usa o serviço de voz do navegador e pode transmitir áudio. Confira o texto antes de registrar.");
   btn.type="button";note.after(btn,status);
   let rec;
   btn.onclick=()=>{
    if(rec){rec.stop();return}
    rec=new Speech();rec.lang="pt-BR";
    rec.onresult=event=>{if(!form.isConnected||p!==IE.P)return;const el=form.elements.proof;el.value=(el.value+" "+event.results[0][0].transcript).trim();el.dispatchEvent(new Event("input",{bubbles:true}))};
    rec.onerror=()=>status.textContent="Ditado indisponível. Digite ou use o microfone do teclado.";
    rec.onend=()=>{rec=null;btn.textContent="Ditar evidências"};
    try{rec.start();btn.textContent="Encerrar ditado"}catch{rec=null;status.textContent="Microfone indisponível."}
   };
   const release=IE.sair;IE.sair=()=>{rec?.abort();release()};
 }
}
IE.ligarMatriz=(heat,keys,name,paint)=>{
 const card=heat.closest(".card");
 const instruction=node("p","v10-note","Selecione um coeficiente para abrir a dispersão do par.");
 heat.before(instruction);
 [...heat.tBodies[0].rows].forEach((tr,i)=>[...tr.cells].slice(1).forEach((td,j)=>{
  if(i===j||!/[0-9]/.test(td.textContent))return;
  const b=node("button","v10-coef",e(td.textContent));b.type="button";
  b.setAttribute("aria-label",name(keys[i])+" e "+name(keys[j])+" · "+td.textContent);
  b.onclick=()=>{
   const x=document.getElementById("dX"),y=document.getElementById("dY");
   if(![...x.options].some(o=>o.value===keys[i])||![...y.options].some(o=>o.value===keys[j]))return IE.u.toast("Par indisponível para dispersão.");
   x.value=keys[i];y.value=keys[j];paint();x.closest(".card").scrollIntoView({block:"start"});x.focus({preventScroll:true});
  };
  td.replaceChildren(b);
 }));
};
IE.guiaV9=(id,v)=>{
 const p=IE.P,page=v.querySelector(".page");
 if(id==="academia"&&page){const nav=node("div","v10-note",' <strong>Minha jornada</strong><p><a href="/static/estudo.html#progresso">Progresso e provas</a> · <a href="/static/estudo.html#casos">Casos de escritório</a> · <a href="/static/estudo.html#aulas">Continuar estudos</a></p>');page.querySelector("h2")?.after(nav)}
 if(!p||!page||["academia","licitacoes","nuvem","ia","banco","recuperar"].includes(id))return;
 if(id==="projetos"){
  portfolio(page,p);
  const banner=page.querySelector(".next-step");
  if(banner){
   const {count,next}=route(p);
   banner.innerHTML='<div><small>Continue de onde parou</small><strong>'+e(p.nome)+'</strong><progress max="9" value="'+count+'" aria-label="Etapas concluídas"></progress><p>'+count+' de 9 etapas. '+(next<0?"Roteiro preenchido. Confira a entrega.":"Agora: "+e(stages[next][2].charAt(0).toLowerCase()+stages[next][2].slice(1)))+
    (p.cadernoV9?.prazo?" Entrega em "+day(p.cadernoV9.prazo)+".":"")+'</p></div>'+actions(p);
  }
  return;
 }
 if(id==="laboratorio"&&!used(p).length){
  const empty=node("section","v10-empty",'<small>PREPARAR A ANÁLISE</small><h3>'+(p.amostras.length?"Selecione os imóveis da análise":"Comece pela pesquisa de mercado")+'</h3><p>'+(p.amostras.length?"Na tabela, marque Usar nos comparáveis revisados.":"Cadastre, importe ou pesquise imóveis para ajustar o modelo.")+'</p><a class="btn pri" href="#'+(p.amostras.length?"base":"pesquisa")+'">'+(p.amostras.length?"Selecionar na tabela":"Pesquisar imóveis")+'</a> '+link("variaveis","Revisar variáveis"));
  page.querySelector("h2")?.after(empty);
  const opts=page.querySelector("details:not(.lab-guia)");if(opts)opts.open=false;
  const run=page.querySelector("#lab-run");if(run)run.disabled=true;
 }
 if(id==="orca"||id==="referencias"){
   const budget=p.oficina?.budget;
   page.querySelector("h2")?.after(node("div","v10-note","<strong>Custos e orçamento</strong><p>"+e([budget?.uf,budget?.month].filter(Boolean).join(" · ")||"Confira a UF e a competência antes de comparar preços.")+"</p>"+link("referencias","Consultar CUB e SINAPI")+" · "+link("orca","Orçamento")+" · "+link("diagnostico","Vistoria")));
 }
 if(id==="geografia")market(page,p);
 if(id==="diagnostico")inspection(page,p);
 if(id==="minuta")return;
 const tip=stages.find(x=>x[0]===id)?.[2]||({geografia:"Verifique as coordenadas antes de comparar distâncias.",orca:"Confirme a unidade e o preço de cada serviço.",custos:"Confira a competência, o regime e os custos excluídos."})[id];
 const guide=node("details","w9-guide",'<summary>Copiloto · revisar projeto</summary><div></div>');
 guide.ontoggle=()=>{if(guide.open)guide.querySelector("div").innerHTML=(tip?'<p>'+e(tip)+'</p>':'')+actions(p)+IE.copiloto(p).replace('id="copiloto"','')};
 if(id==="painel")page.append(guide);
 else (page.querySelector("h2,h1")||page.firstElementChild)?.after(guide);
 if(id==="exportar")page.querySelector("h2")?.after(node("p","w9-tip",link("minuta","Editar minuta e imprimir PDF →")));
};
})(window.IE);
