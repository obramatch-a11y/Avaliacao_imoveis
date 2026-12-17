/* Passo a passo de Excel: tabela de dados, célula de cada fórmula e resultado esperado. Usado no dicionário e nas aulas de estatística. */
(()=>{
"use strict";
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
/* Passo a passo no Excel: onde digitar os dados, em qual célula colocar cada fórmula e o resultado esperado */
const PLAN={amostra:[["R$/m²"],[[5200],[5600],[5800],[6000],[6300],[6900]]],reg:[["Área (m²)","Preço (R$ mil)"],[[50,300],[60,345],[65,370],[70,390],[80,445],[95,520]]]};
function bloco(x){
  const b=el("div",null,"gl-excel");b.append(el("b","Como fazer no Excel"));
  if(x.plan){
    const [cab,lin]=typeof x.plan==="string"?PLAN[x.plan]:[x.plan.cab,x.plan.lin];
    b.append(el("p","1) Digite os dados assim, a partir da célula A1 (cada número em sua célula):"));
    const tb=el("table",null,"gl-grade"),th=el("tr");th.append(el("th",""));cab.forEach((_,j)=>th.append(el("th","ABCDEFG"[j])));tb.append(th);
    const r1=el("tr");r1.append(el("th","1"));cab.forEach(c=>r1.append(el("td",c)));tb.append(r1);
    lin.forEach((l,k)=>{const r=el("tr");r.append(el("th",String(k+2)));l.forEach(v=>r.append(el("td",v.toLocaleString("pt-BR"))));tb.append(r)});
    const rol=el("div",null,"rolar");rol.append(tb);b.append(rol);
  }
  b.append(el("p",(x.plan?"2) ":"")+"Clique na célula indicada, digite a fórmula e aperte Enter:"));
  const ol=el("ol");
  x.passos.forEach(p=>{
    const li=el("li");li.append(el("b","Célula "+p.onde+": "),el("code",p.f));
    li.append(el("br"),"Resultado esperado: "+p.res+".");
    if(p.nota)li.append(el("br"),el("span",p.nota,"gl-nota"));
    li.append(el("br"),el("span","Excel em inglês: "+p.en,"gl-nota"));
    ol.append(li)});
  b.append(ol,el("small","Excel em português usa ponto e vírgula entre os argumentos e vírgula nos decimais. O Excel em inglês usa vírgula entre os argumentos e ponto nos decimais, como na linha “Excel em inglês”."));
  return b}
window.ExcelPassos={bloco,PLAN};
})();
