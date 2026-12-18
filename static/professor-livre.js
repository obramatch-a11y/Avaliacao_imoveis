/* Aula livre: usa os mesmos enunciados e motores do Professor com caderno.
   Não registra nota oficial e não acessa os projetos profissionais. */
(async function(){
"use strict";
const selector=document.querySelector("#aula-livre");
const panel=document.querySelector("#conteudo-livre");
const original=document.querySelector("#regressao-livre");
const links=document.querySelector("#atalhos-r2");
const fmt=n=>n.toLocaleString("pt-BR",{maximumFractionDigits:6});
const decimal=s=>{
 s=String(s).trim().replace(/^R\$\s*/,"").replace(/\s*%$/,"");
 if(/^[+-]?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)&&!/^[-+]?0\./.test(s))s=s.replaceAll(".","");
 if(!/^[+-]?\d+([,.]\d+)?$/.test(s))throw Error("Digite um número, usando vírgula decimal.");
 const n=Number(s.replace(",","."));
 if(!Number.isFinite(n))throw Error("Número fora dos limites.");
 return n;
};
const el=(tag,txt,parent)=>{
 const n=document.createElement(tag);
 if(txt!==undefined)n.textContent=txt;
 if(parent)parent.append(n);
 return n;
};
const button=(txt,parent,fn)=>{const b=el("button",txt,parent);b.type="button";b.onclick=fn;return b};
const detail=(txt,parent)=>{const d=el("details",undefined,parent);el("summary",txt,d);return d};
const modules=await Promise.all(Array.from({length:16},(_,i)=>import("./licoes-v5/m"+String(i+1).padStart(2,"0")+".mjs")));
const {aplicacao}=await import("./licoes-v5/aplicacoes.mjs");
const lessons={};
modules.forEach((m,i)=>{const k="m"+String(i+1).padStart(2,"0");lessons[k]=m.lesson;lessons[k+"b"]=aplicacao(i+1)});
const order=[];
for(const m of Curriculo.modulos){
 const keys=Object.keys(lessons).filter(k=>Curriculo.atividades[k]===m.id);
 if(!keys.length)continue;
 const group=el("optgroup",undefined,selector);group.label=m.id+" · "+m.nome;
 keys.forEach(k=>{const option=el("option",lessons[k].title,group);option.value=k;order.push(k)});
}
function draw(k){
 const l=lessons[k];
 original.hidden=!!l;links.hidden=!!l;panel.hidden=!l;
 if(!l)return;
 panel.replaceChildren();
 const [explain,question,answer]=ProfessorRoteiros[k];
 el("h2",l.title,panel);
 el("p",l.context,panel);
 el("p","Você vai aprender a: "+l.aim,panel);
 el("h3","Entenda antes de calcular",panel);
 el("p",l.simple,panel);el("p",explain,panel);
 const theory=detail("Aprofundar a teoria",panel);
 l.theory.forEach(t=>el("p",t,theory));
 el("h3","Professor resolve",panel);
 el("p",l.formula,panel);el("p",l.example,panel);
 const p=detail("Excel e ObraMatch",panel);
 el("p",l.excel,p);el("p",l.app,p);
 const dados=l.excelPassos||window.ExcelProfessor[k];
 if(dados&&window.ExcelPassos)p.append(ExcelPassos.bloco(dados));
 for(const [txt,resolvida] of [["Baixar planilha inicial (.xlsx)",false],["Baixar planilha resolvida (.xlsx)",true]]){
   const a=el("a",txt,p);a.href="/api/academia/professor/"+k+"/planilha?resolvida="+resolvida;
   el("p",undefined,p).append(a);
 }
 el("p","O simulador abaixo funciona sem alterar uma avaliação real.",p);
 if(l.url){const a=el("a",l.source,p);a.href=l.url;a.target="_blank";a.rel="noopener noreferrer"}
 el("h3","Faça comigo",panel);
 el("p",l.guided,panel);
 const form=el("form",undefined,panel);
 const inputs=l.parameters.map(([label,value])=>{
   const lab=el("label",label,form),inp=el("input",undefined,lab);
   inp.inputMode="decimal";inp.value=String(value).replace(".",",");inp.required=true;return inp;
 });
 const result=el("p",undefined,form);result.setAttribute("role","status");
 const calc=()=>{try{result.textContent=Object.entries(l.calculate(inputs.map(x=>decimal(x.value)))).map(([name,v])=>name+": "+(typeof v==="number"?fmt(v):v)).join(" · ")}catch(e){result.textContent=e.message}};
 button("Recalcular cenário",form,calc);button("Restaurar dados",form,()=>{inputs.forEach((x,i)=>x.value=String(l.parameters[i][1]).replace(".",","));calc()});form.onsubmit=e=>{e.preventDefault();calc()};calc();
 el("p",l.caveat,panel);
 el("h3","Agora tente sozinho",panel);
 let variant=0,hint=0;
 const exercise=el("section",undefined,panel);
 function practice(){
   exercise.replaceChildren();hint=0;const task=l.task(variant);
   el("p",task.prompt,exercise);
   const lab=el("label","Resultado",exercise),value=el("input",undefined,lab);value.inputMode="decimal";
   const feedback=el("p",undefined,exercise);feedback.setAttribute("role","status");
   button("Verificar cálculo",exercise,()=>{
     try{
       const n=decimal(value.value);
       // Mesma tolerância absoluta do caderno, compatível com duas casas decimais.
       const ok=Math.abs(n-task.result)<=.005000001;
       feedback.textContent=(ok?"Resultado compatível. ":"Revise o cálculo; resultado esperado: "+fmt(task.result)+". ")+task.steps+" "+l.summary;
     }catch(e){feedback.textContent=e.message}
   });
   button("Pedir dica",exercise,()=>{feedback.textContent=[l.simple,l.formula,l.remedy,task.steps,"Resultado: "+fmt(task.result)+". Tente a próxima variação sem consulta."][Math.min(hint++,4)]});
   button("Nova tentativa com outros dados",exercise,()=>{variant++;practice()});
   el("h4",task.critical,exercise);
   const opts=[task.right,...task.wrong]; // posição variável, sem revelar resposta antes da escolha
   const shift=(variant+order.indexOf(k))%opts.length;
   opts.slice(shift).concat(opts.slice(0,shift)).forEach(t=>button(t,exercise,()=>{decision.textContent=t===task.right?"Adequado. "+task.right:"Revise: "+task.right+" "+l.pitfall}));
   const decision=el("p",undefined,exercise);decision.setAttribute("role","status");
 }
 practice();
 el("h3","Decisão profissional",panel);el("p",question,panel);
 const review=detail("Compare sua justificativa com a do professor",panel);el("p",answer,review);
 el("h3","Como registrar no laudo",panel);el("p",l.report,panel);
 const next=order[order.indexOf(k)+1];
 if(next)button("Próxima aula: "+lessons[next].title,panel,()=>{selector.value=next;select();panel.scrollIntoView({block:"start"})});
}
function select(){
 const k=selector.value;
 draw(k);
 try{sessionStorage.setItem("oma.prof.livre.aula.v1",k)}catch{}
 const url=new URL(location.href);if(k==="r2")url.searchParams.delete("aula");else {url.searchParams.set("aula",k);url.hash="";}
 history.replaceState(null,"",url);
}
selector.onchange=select;
let saved="";try{saved=sessionStorage.getItem("oma.prof.livre.aula.v1")||""}catch{}
const requested=new URL(location.href).searchParams.get("aula")||saved;
if(location.hash!=="#experimentos"&&Object.hasOwn(lessons,requested))selector.value=requested;
draw(selector.value);
})().catch(e=>{document.querySelector("#falha-livre").textContent="Não foi possível carregar a trilha. Atualize a página ou abra o caderno.";console.error(e)});
