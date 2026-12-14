/* Comparação de instantâneos históricos. Não altera a especificação ativa. */
(()=>{
"use strict";
const valid=Number.isFinite;
const fmt=x=>valid(x)?x.toLocaleString("pt-BR",{maximumFractionDigits:4}):"—";
const pv=x=>valid(x)&&x<.0001?"< 0,0001":fmt(x);
const band=a=>Array.isArray(a)&&a.length===2&&a.every(valid)?a.map(fmt).join(" a "):"—";
const signed=x=>Math.abs(x)<1e-10?"0":Math.abs(x)<.0001?"< 0,0001 em módulo":(x>0?"+":"")+fmt(x);
function snapshot(R,project,variables){
 const m=R.modelo,e=R.estimativa,base=e?.escala_original?.estimativa;
 const values=Object.entries(m.vif||{}).filter(([,x])=>valid(x)).sort((a,b)=>b[1]-a[1]);
 const outside=e?Object.keys(e.extrapolacao).filter(n=>e.extrapolacao[n].dentro===false):null;
 const impacts=R.observacoes.filter(o=>valid(o.sem_linha)&&valid(base)).map(o=>({id:o.id,delta:o.sem_linha-base}));
 const peak=impacts.reduce((a,b)=>!a||Math.abs(b.delta)>Math.abs(a.delta)?b:a,null);
 const dep=variables.find(v=>v.papel==="dependente");
 return {
  version:1,field:dep?.campo,unit:R.unidade_y||"",response:R.matriz.dependente.transformacao,
  profile:JSON.stringify(project.avaliando),date:project.data_ref,
  predictors:m.nomes.slice(1),spec:variables.filter(v=>v.papel!=="ignorar").map(v=>({name:v.nome,field:v.campo,transform:v.transformacao||"nenhuma",role:v.papel})),
  coefficients:m.nomes.map((name,i)=>({name,b:m.coeficientes[i],p:m.p_valores[i]})),
  vif:values[0]?.[1],vifName:values[0]?.[0],nc:m.nivel_confianca,ic:e?.escala_original.ic,ip:e?.escala_original.ip,
  outside,peak,coverage:impacts.length,precision:e?.grau_precisao_ic80,amplitude:e?.amplitude_ic80_original,
  bp:m.heterocedasticidade_bp?.p_valor,white:m.heterocedasticidade_white?.p_valor,jb:m.normalidade?.p_valor,
  singular:R.observacoes.filter(o=>o.alavancagem>=1-1e-10).length,
 };
}
function reasons(a,b){
 const x=a.analysis,y=b.analysis,issues=[];
 if(x?.version!==1||y?.version!==1)return ["Registro anterior sem metadados suficientes. Reajuste os dois modelos para comparar."];
 if(!x.field||x.field!==y.field||x.unit!==y.unit||x.response!==y.response||a.scale!==b.scale)issues.push("Resposta, unidade ou transformação diferente.");
 if(!a.population||a.population!==b.population)issues.push("Os IDs utilizados ou os valores observados diferem.");
 if(!x.date||x.date!==y.date)issues.push("Datas de referência ausentes ou diferentes.");
 if(!x.profile||x.profile!==y.profile)issues.push("A caracterização do imóvel avaliando mudou.");
 if(x.nc!==y.nc)issues.push("Níveis de confiança diferentes.");
 return issues;
}
function conclusions(a,b){
 const lines=[];
 const delta=(k,title)=>{
  if(valid(a[k])&&valid(b[k]))lines.push(title+" "+signed(b[k]-a[k]));
 };
 delta("r2aj","R² ajustado");delta("mae","MAE");delta("rmse","RMSE");
 if(valid(a.est)&&valid(b.est))lines.push("ajuste central "+signed(b.est-a.est)+" "+a.analysis.unit+(a.est>0?" ("+signed(100*(b.est-a.est)/a.est)+"%)":""));
 const advice=[];
 if(valid(a.rmse)&&valid(b.rmse)&&valid(a.mae)&&valid(b.mae)){
  const d=b.rmse-a.rmse,f=b.mae-a.mae;
  if(d*f<0)advice.push("Os erros apontam em direções diferentes. O RMSE dá mais peso a erros grandes. Confira as maiores falhas por retirada.");
  else if(d===0&&f===0)advice.push("Os dois erros de previsão coincidem. Verifique se as especificações são idênticas.");
  else {
   const low=d<0||f<0?b:a,high=low===a?b:a;
   advice.push((low===b?"B":"A")+" reduziu pelo menos um erro por retirada sem aumentar o outro. Confira se a vantagem se mantém em outros períodos ou regiões.");
   if(high.r2aj>low.r2aj)advice.push("O maior R² ajustado veio com pior desempenho por retirada. Investigue sobreajuste.");
   if(low.k>high.k)advice.push("A redução do erro envolve mais regressores. Justifique o custo de coletar esses atributos.");
  }
 }else advice.push("Não há validação por retirada completa para ambos. Confira se alguma categoria depende de uma única linha.");
 if(a.k!==b.k)advice.push((a.k<b.k?"A":"B")+" usa menos regressores. Verifique se algum atributo relevante ficou de fora.");
 if(a.analysis.outside?.length||b.analysis.outside?.length)advice.push("Há extrapolação. Amplie a cobertura das características do avaliando antes de adotar o valor.");
 if(a.analysis.response!=="nenhuma")advice.push("Erros na escala transformada. A estimativa central retransformada pode diferir da média original.");
 return {lines,advice};
}
function render(host,models){
 const box=document.createElement("section");box.className="compare-panel";
 host.prepend(box);
 if(models.length<2){
  box.textContent=models.length?"Ajuste e salve outra especificação para comparar com esta versão.":"Salve dois ajustes para investigar as diferenças.";
  return;
 }
 const picks=document.createElement("div"),result=document.createElement("div");
 picks.className="compare-picks";result.setAttribute("aria-live","polite");
 box.append(picks,result);
 const selects=["A · Referência","B · Alternativa"].map((title,i)=>{
  const label=document.createElement("label"),sel=document.createElement("select");
  label.textContent=title;label.append(sel);picks.append(label);
  models.forEach((m,j)=>sel.add(new Option((j+1)+" · "+m.nome,j)));
  sel.selectedIndex=models.length-2+i;sel.onchange=draw;return sel;
 });
 function draw(){
  result.replaceChildren();
  const [a,b]=selects.map(s=>models[s.selectedIndex]);
  function block(tag,text,cls=""){
   const el=document.createElement(tag);el.textContent=text;el.className=cls;result.append(el);return el;
  }
  if(a===b){block("p","Selecione duas versões diferentes.","warnbox");return}
  const issues=reasons(a,b);
  if(issues.length)block("p","Diferenças suspensas. "+issues.join(" ")+" Consulte os registros históricos separadamente.","warnbox");
  else{
   const {lines,advice}=conclusions(a,b);
   block("p","B − A · "+lines.join(" · "),"compare-delta");
   block("h4","Por que considerar cada modelo?");
   const ul=block("ul","");
   for(const text of advice){const li=document.createElement("li");li.textContent=text;ul.append(li)}
  }
  block("p","Versões históricas. Os valores-p são exploratórios após seleção. MAE e RMSE usam a escala do ajuste. A retirada individual pode ser otimista com anúncios repetidos ou dependência espacial.","note");
  const grid=block("div","","compare-grid");
  function row(title,fn){
   const line=document.createElement("div");
   for(const text of [title,...[a,b].map(m=>fn(m,m.analysis||{}))]){
    const cell=document.createElement("span");cell.textContent=text??"—";line.append(cell);
   }
   grid.append(line);
  }
  row("Versão",m=>(m===a?"A":"B")+" · "+m.nome);
  row("Resposta",m=>m.scale);
  row("Data de referência",(_,x)=>x.date);
  row("Regressores",(_,x)=>x.predictors?.join(", "));
  row("Transformações",(_,x)=>x.spec?.filter(v=>v.transform!=="nenhuma").map(v=>v.name+" ("+v.transform+")").join(", ")||(x.spec?"Identidade":"—"));
  row("Ajuste central",m=>fmt(m.est));
  row("Confiança",(_,x)=>valid(x.nc)?fmt(x.nc*100)+"%":"—");
  row("IC do ajuste",(_,x)=>band(x.ic));
  row("Predição individual",(_,x)=>band(x.ip));
  row("Extrapolação",(_,x)=>x.outside?.join(", ")||(x.outside?"Sem extrapolação individual":"Não verificada"));
  row("Dados / regressores",m=>fmt(m.n)+" / "+fmt(m.k));
  for(const [k,label] of Object.entries({r2aj:"R² ajustado",ep:"Erro padrão",mae:"MAE LOO",rmse:"RMSE LOO",F:"F global"}))row(label,m=>fmt(m[k]));
  row("p global",m=>pv(m.Fp));
  row("VIF máximo",(_,x)=>x.vifName?fmt(x.vif)+" · "+x.vifName:"—");
  row("Cook acima de 4/n",(m,x)=>x.singular?"Indefinido para "+x.singular:fmt(m.flagged));
  row("Maior impacto por retirada",(m,x)=>x.peak?"#"+x.peak.id+" · "+signed(x.peak.delta)+" "+x.unit+" ("+x.coverage+"/"+m.n+")":"—");
  for(const [k,label] of Object.entries({bp:"Breusch–Pagan",white:"White",jb:"Jarque–Bera"}))row(label+" · p",(_,x)=>pv(x[k]));
  row("Amplitude do IC 80%",(_,x)=>valid(x.amplitude)?fmt(100*x.amplitude)+"%":"—");
  row("Precisão · triagem",(_,x)=>x.precision||"Sem grau confirmado");
  row("Teto por quantidade",m=>m.grau||"—");
  row("Assinatura da matriz",m=>m.assinatura);
  block("p","O teto por quantidade não determina o grau de fundamentação. Confira as evidências e a aplicabilidade da norma.","note");
  for(const [i,m] of [a,b].entries()){
   if(!m.analysis?.coefficients)continue;
   const d=block("details",""),sum=document.createElement("summary");
   sum.textContent=(i?"B":"A")+" · Coeficientes e significâncias";d.append(sum);
   for(const c of m.analysis.coefficients){
    const p=document.createElement("p");p.textContent=c.name+" · β "+fmt(c.b)+" · p "+pv(c.p);d.append(p);
   }
  }
 }
 draw();
}
window.comparacao={snapshot,render,reasons,conclusions};
})();
