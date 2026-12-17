"use strict";
const el = id => document.getElementById(id);
const money = x => x.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const rows = Array.from({length:48},(_,i)=>{
  const area=48+(i*23)%71, vagas=1+(i%3===0?1:0), idade=i*13%29;
  const padrao=1+i%3, conservacao=1+(i*5%4), setor=["A","B","C","D","E"][i%5];
  const total=Math.round(45000+area*5100+vagas*27000-idade*2400+padrao*14000+conservacao*4200+21000*Math.sin(i)+(i===9?260000:0));
  return {id:i+1,area,vagas,idade,quartos:area<75?2:3,padrao,conservacao,setor,total};
});
rows[47]={...rows[4],id:48};
el("rows").innerHTML="<thead><tr>"+["ID","m²","Vagas","Idade","Quartos","Padrão","Conservação","Setor","Oferta fictícia"].map(x=>"<th>"+x+"</th>").join("")+"</tr></thead><tbody>"+rows.map(r=>"<tr>"+Object.values(r).map((v,i)=>"<td>"+(i===8?money(v):v)+"</td>").join("")+"</tr>").join("")+"</tbody>";
rows.forEach(r=>el("omit").add(new Option("Imóvel #"+r.id,r.id)));
const variables=["total","area","vagas","idade"].map((campo,i)=>({campo,nome:({area:"Área",vagas:"Vagas",idade:"Idade",total:"Preço total"})[campo],unidade:({total:"R$",area:"m²",idade:"anos"})[campo]||"",tipo:campo==="vagas"?"discreta":"continua",papel:i?"independente":"dependente"}));
async function fit(avaliando,omit){
  const response=await fetch("/api/modelo",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({registros:rows.filter(r=>r.id!==omit),variaveis:variables,avaliando:{"Área":avaliando.area,"Vagas":avaliando.vagas,"Idade":avaliando.idade},nivel_confianca:0.8,graficos:true})});
  if(!response.ok) throw Error();
  return response.json();
}
let serial=0;
const form=document.querySelector("#practice form");
const guide=document.createElement("details");
guide.innerHTML='<summary>Faça comigo · o que muda de 82 para 90 m²?</summary><p>Compare imóveis mantendo uma vaga, oito anos e as 48 ofertas. Antes do cálculo, antecipe o efeito no preço total. No modelo linear, a variação prevista é oito vezes o coeficiente da área em R$/m².</p><label>Minha hipótese<select id="expectArea"><option value="">Escolha</option><option value="1">Aumenta</option><option value="0">Não muda</option><option value="-1">Diminui</option></select></label><p role="status" id="compareArea"></p><label>Que variável omitida poderia explicar uma divergência?<textarea id="defendArea" maxlength="1800"></textarea></label><small id="guideStatus"></small>';
form.before(guide);
const guideKey="obramatch.area.v6";
try{
 const saved=JSON.parse(localStorage.getItem(guideKey)||"{}");
 el("expectArea").value=saved.hypothesis||"";
 el("defendArea").value=saved.reason||"";
 el("compareArea").textContent=saved.report||"";
}catch{el("guideStatus").textContent="Não foi possível recuperar a prática."}
function recordGuide(){
 try{
  localStorage.setItem(guideKey,JSON.stringify({hypothesis:el("expectArea").value,reason:el("defendArea").value,report:el("compareArea").textContent}));
  el("guideStatus").textContent="Prática salva neste navegador.";
 }catch{el("guideStatus").textContent="Não foi possível gravar esta prática."}
}
el("expectArea").onchange=()=>{
 form.oninput();
 el("compareArea").textContent="Preencha 90 m², 1 vaga, 8 anos, sem omissões, e recalcule.";
 el("area").focus();recordGuide();
};
el("defendArea").oninput=recordGuide;
function compareArea(x,omit,original,estimate){
 const hypothesis=el("expectArea").value;
 if(!guide.open||!hypothesis)return;
 const diff=estimate-original;
 el("compareArea").textContent=omit||x.area!==90||x.vagas!==1||x.idade!==8?
 "Você mudou o cenário. Use 90 m², 1 vaga, 8 anos e todas as ofertas para isolar o efeito.":
 (Math.sign(diff)===+hypothesis?"O sentido confirma sua hipótese. ":"O resultado diverge da hipótese. Investigue correlação entre atributos e segmentação. ")+
 "De 82 para 90 m², diferença de "+money(diff)+" ou "+money(diff/8)+"/m² adicional. A associação não demonstra causalidade. Confira o coeficiente na memória.";
 recordGuide();
}
form.oninput=()=>{serial++;
 if(el("expectArea").value){el("compareArea").textContent="Cenário alterado. Recalcule.";recordGuide()}
 el("memory").hidden=true;el("laboratorio").hidden=true;el("print").disabled=true;el("result").textContent="Cenário alterado. Recalcule para atualizar."};
form.onsubmit=async event=>{
  event.preventDefault();
  const seq=++serial, omit=Number(el("omit").value);
  const x={area:+el("area").value,vagas:+el("vagas").value,idade:+el("idade").value};
  el("print").disabled=true;el("result").textContent="Calculando…";
  try{
    const base=await fit({area:82,vagas:1,idade:8},0);
    if(seq!==serial)return;
    const r=await fit(x,omit);
    if(seq!==serial)return;
    const a=base.estimativa.escala_original.estimativa, e=r.estimativa.escala_original, m=r.modelo;
    compareArea(x,omit,a,e.estimativa);
    const alerts=Object.keys(x).map(k=>{
      const vals=rows.filter(t=>t.id!==omit).map(t=>t[k]), lo=Math.min(...vals),hi=Math.max(...vals);
      return x[k]<lo||x[k]>hi ? "Extrapolação em "+k+" ("+lo+" a "+hi+"). Pesquise imóveis próximos de "+x[k]+"." : "";
    }).join(" ");
    const worst=r.observacoes.reduce((a,b)=>a.cook>b.cook?a:b);
    el("result").innerHTML='<h2>3 · Resultado fictício</h2><p>'+x.area+' m² · '+x.vagas+' vaga(s) · '+x.idade+' ano(s) · '+m.n+' ofertas'+(omit?' · omitido #'+omit:'')+'</p><strong>'+money(e.estimativa)+'</strong><p>Referência de 82 m², uma vaga e oito anos com todas as ofertas · '+money(a)+'. Variação conjunta de '+money(e.estimativa-a)+' ('+((e.estimativa/a-1)*100).toFixed(2)+'%).</p><p>IC de 80% da média · '+e.ic.map(money).join(' a ')+'<br>Predição individual de 80% · '+e.ip.map(money).join(' a ')+'</p><p>R² ajustado '+m.r2_ajustado.toFixed(4)+' · erro padrão '+money(m.erro_padrao_regressao)+'</p><p>'+ (alerts||'Dentro das amplitudes individuais. Confira também a combinação de atributos.')+'</p><p>Maior distância de Cook · #'+worst.id+' ('+worst.cook.toFixed(3)+'). Investigue a fonte antes de excluir.'+(![5,48].includes(omit)?' Confira a possível duplicidade entre #5 e #48.':'')+'</p>';
    const fmt=n=>n.toLocaleString("pt-BR",{maximumFractionDigits:4});
    const pv=p=>p==null?"indisponível":p<.0001?"&lt; 0,0001":fmt(p);
    const width=e.ic[1]-e.ic[0], ratio=e.estimativa>0?width/e.estimativa:null;
    const degree=r.estimativa.grau_precisao_ic80;
    const coef=m.coeficientes.map((b,i)=>"("+fmt(b)+" × "+[1,x.area,x.vagas,x.idade][i]+")").join(" + ");
    el("memory").innerHTML='<h2>Memória do cenário</h2><b>1 · Substitua os atributos</b><p>Intercepto + área + vagas + idade</p><p>'+coef+' ≈ '+money(e.estimativa)+'</p><small>Coeficientes arredondados só para leitura. O motor calcula com precisão integral.</small>'+
      '<h3>2 · Confira a regressão</h3><p>'+m.n+' dados − '+m.k+' regressores − 1 intercepto = '+m.gl_residuos+' graus de liberdade residuais.</p><p>Teste F · p = '+pv(m.F_p_valor)+'<br>'+m.nomes.slice(1).map((name,i)=>name+' · p bilateral = '+pv(m.p_valores[i+1])).join("<br>")+'</p>'+
      '<h3>3 · Calcule a amplitude do IC de 80%</h3><p>'+money(e.ic[1])+' − '+money(e.ic[0])+' ≈ '+money(width)+'</p><p>'+(ratio==null?'Sem classificação para este centro.':money(width)+' ÷ '+money(e.estimativa)+' × 100 ≈ '+fmt(ratio*100)+'%')+'</p><p>'+(degree?'Precisão pelo critério de amplitude · '+degree:'Sem grau de precisão pelo critério de amplitude.')+' A fundamentação requer análise separada.</p><p>Os limites aparecem em centavos. O motor subtrai antes de arredondar, por isso a conta com os valores exibidos pode diferir em R$ 0,01.</p><small>Parte 2 · Tabelas 1 e 5. O resultado didático não valida a amostra.</small>';
    el("memory").hidden=false;
    el("laboratorio").hidden=false;
    window.painelGraficos(el("laboratorio"),r,id=>{
      const item=rows.find(row=>row.id===id);
      return "Oferta fictícia #"+id+" · "+item.area+" m² · "+money(item.total);
    });
    el("print").disabled=false;
  }catch(error){if(seq===serial)el("result").textContent="Não foi possível calcular. Tente recalcular."}
};
el("print").onclick=()=>window.print();
form.requestSubmit();
