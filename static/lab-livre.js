/* Laboratório de dados livres (Academia). O aluno edita a tabela; o servidor calcula; cada indicador vem em 8 passos.
   Dados de estudo: nada é enviado para guardar. Texto dos indicadores vem de /api/laboratorio/guia. */
(()=>{
"use strict";
const KEY="obramatch.academia.lablivre.v1",MAXN=60,MAXK=4;
const parse=t=>{t=String(t??"").trim();if(!t)return null;
  if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t))t=t.replaceAll(".","").replace(",",".");else t=t.replace(",",".");
  const x=Number(t);return Number.isFinite(x)?x:null};
const fmt=(x,d=4)=>Number.isFinite(x)?x.toLocaleString("pt-BR",{maximumSignificantDigits:d+2}):"—";
const exemplo=()=>({nomeY:"Preço (R$ mil)",nomes:["Área (m²)","Vagas","Idade (anos)"],
  linhas:[[420,62,1,12],[515,75,1,8],[385,58,0,15],[640,92,2,5],[560,80,1,10],[700,105,2,3],[455,66,1,9],[605,88,2,7],
          [350,50,0,20],[780,118,2,2],[495,70,1,11],[580,84,1,6],[410,60,0,14],[665,96,2,4]].map(r=>r.map(String))});
const api={parse,fmt,exemplo};
if(typeof module!=="undefined"){module.exports=api;return}
const root=document.querySelector("#labLivre");if(!root)return;
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
const treino=root.hasAttribute("data-professor");
const inicial=()=>treino?{nomeY:"Preço (R$ mil)",nomes:["Área (m²)"],linhas:window.OficinaV7.base().map(r=>[String(r.total),String(r.area)])}:exemplo();
let st;if(treino)st=inicial();
else try{st=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){st=null}
if(!st||!Array.isArray(st.linhas)||!Array.isArray(st.nomes))st=exemplo();
st.nomes=st.nomes.slice(0,MAXK);st.linhas=st.linhas.slice(0,MAXN).map(r=>r.slice(0,st.nomes.length+1).map(String));
let guia=null,res=null,base=null,timer=null,ind="r2",seq=0;
const salvar=()=>{if(treino)return;try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}};
const corpo=()=>{
  const y=[],cols=Object.fromEntries(st.nomes.map(n=>[n,[]]));
  for(const r of st.linhas){const v=r.map(parse);if(v.some(x=>x===null))return{erro:"Há célula vazia ou com texto. Complete a tabela ou remova a linha."};
    y.push(v[0]);st.nomes.forEach((n,j)=>cols[n].push(v[j+1]))}
  if(new Set(st.nomes).size!==st.nomes.length)return{erro:"Dê nomes diferentes às variáveis."};
  return{corpo:{y,nome_y:st.nomeY,colunas:cols,nivel:0.8}}};
async function calcular(){
  const my=++seq,c=corpo(),msg=root.querySelector("#llMsg");
  if(c.erro){res=null;msg.textContent=c.erro;pintar();return}
  try{const r=await fetch("/api/academia/lab/regressao",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(c.corpo)});
    const j=await r.json();if(my!==seq)return;
    if(!r.ok){res=null;msg.textContent=typeof j.detail==="string"?j.detail:"Dados fora do aceito. Confira a tabela.";pintar();return}
    res=j;msg.textContent="";if(!base)base=j;pintar()
  }catch(e){if(my===seq){res=null;msg.textContent="Sem conexão com o servidor. A tabela foi guardada neste navegador; o cálculo volta quando houver internet.";pintar()}}}
const agendar=()=>{salvar();clearTimeout(timer);timer=setTimeout(calcular,450)};
/* os 8 passos: valor ao vivo de cada indicador */
const valor={
  r2:r=>[["R²",fmt(r.r2)],["R² ajustado",fmt(r.r2_ajustado)]],
  anova:r=>[["F",fmt(r.F)],["p-valor de F",fmt(r.F_p)],["Graus de liberdade (resíduos)",String(r.gl)]],
  t:r=>r.coeficientes.map(c=>[c.nome,"coef. "+fmt(c.valor)+" · t "+fmt(c.t,3)+" · p "+fmt(c.p,3)]),
  vif:r=>Object.entries(r.vif).map(([n,v])=>[n,"VIF "+fmt(v,3)]),
  dw:r=>[["Durbin-Watson",fmt(r.durbin_watson,3)]],
  cook:r=>r.cook_max?[["Maior distância de Cook","linha "+r.cook_max.linha+": "+fmt(r.cook_max.valor,3)]]:[],
  normalidade:r=>[["Shapiro-Wilk, p-valor dos resíduos",fmt(r.shapiro_p,3)]]};
const nomesInd={r2:"R² e R² ajustado",anova:"ANOVA e teste F",t:"Testes t dos coeficientes",vif:"Multicolinearidade (VIF)",dw:"Durbin-Watson",cook:"Distância de Cook",normalidade:"Normalidade dos resíduos"};
function passos(){
  const box=el("div",null,"ll-passos"),g=guia?.indicadores?.[ind];
  const termo=window.Glossario?.porId?.[{r2:"r2",anova:"anova",t:"tCoef",vif:"epCoef",dw:"residuo",cook:"residuo",normalidade:"residuo"}[ind]];
  if(termo){const c=window.Glossario.cartao(termo);c.querySelector("summary").textContent="Entenda do zero, com exemplo resolvido: "+termo.termo;box.append(c)}
  const P=[["1 · O que é",g?.significado],["2 · Seu número agora",null],["3 · Como interpretar",g?.interpretar],["4 · Risco",g?.risco],
    ["5 · Impacto no laudo",g?.impacto],["6 · O que investigar",g?.investigar],["7 · Mexa num dado",null],["8 · Confira no Excel",g?.excel?(guia.layout_excel?guia.layout_excel+" Fórmula: ":"")+g.excel:null]];
  for(const [t,txt] of P){
    const d=el("details");d.open=t[0]==="2"||t[0]==="7";d.append(el("summary",t));
    if(t[0]==="2"){
      if(!res)d.append(el("p","Complete a tabela para ver o número."));
      else{const dl=el("dl");for(const [a,b] of valor[ind](res))dl.append(el("dt",a),el("dd",b));d.append(dl)}
    }else if(t[0]==="7"){
      d.append(el("p","Edite qualquer célula acima, ou use um dos atalhos. O valor de referência é o da última vez que você apertou “Fixar como referência”."));
      const b1=el("button","Fixar como referência");b1.type="button";b1.onclick=()=>{base=res;pintar()};
      const b2=el("button","Dobrar o último preço");b2.type="button";b2.onclick=()=>{const r=st.linhas[st.linhas.length-1];if(r){r[0]=String((parse(r[0])||0)*2);montar();agendar()}};
      const b3=el("button","Voltar ao exemplo");b3.type="button";b3.onclick=()=>{st=inicial();base=null;montar();agendar()};
      d.append(b1,b2,b3);
      if(base&&res&&valor[ind]){const a=valor[ind](base).map(x=>x[1]).join(" | "),b=valor[ind](res).map(x=>x[1]).join(" | ");
        d.append(el("p",a===b?"Sem mudança em relação à referência.":"Referência: "+a),a===b?el("span"):el("p","Agora: "+b))}
    }else d.append(el("p",txt||(guia?"—":"Texto do guia indisponível sem conexão.")));
    box.append(d)}
  return box}
function pintar(){
  const out=root.querySelector("#llSaida");out.replaceChildren();
  if(res){const s=el("p","n = "+res.n+" · "+res.k+" variável(is) explicativa(s) · R² "+fmt(res.r2)+" · R² ajustado "+fmt(res.r2_ajustado)+" · F "+fmt(res.F));s.className="ll-resumo";out.append(s)}
  const sel=el("select");sel.id="llInd";sel.setAttribute("aria-label","Indicador");
  for(const k in nomesInd){const o=el("option",nomesInd[k]);o.value=k;sel.append(o)}sel.value=ind;sel.onchange=()=>{ind=sel.value;pintar()};
  const lab=el("label","Indicador ");lab.append(sel);out.append(lab,passos());
  const x=el("button","Baixar planilha de conferência (Excel)");x.type="button";x.disabled=!res;
  x.onclick=async()=>{const c=corpo();if(c.erro)return;
    try{const r=await fetch("/api/academia/lab/planilha",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(c.corpo)});if(!r.ok)throw 0;
      const a=el("a");a.href=URL.createObjectURL(await r.blob());a.download="laboratorio-conferencia-ficticio.xlsx";document.body.append(a);a.click();a.remove()}
    catch(e){root.querySelector("#llMsg").textContent="Não foi possível gerar a planilha agora."}};
  out.append(x,el("small","Dados de estudo informados por você. O cálculo usa o motor do app, conferido com Statsmodels e com o Excel nos testes. Não valida modelo nem valor de mercado."))}
function montar(){
  const alvo=root.querySelector("#llTabela");alvo.replaceChildren();
  const wrap=el("div",null,"rolar"),t=el("table"),h=el("tr");
  const cab=(v,fn,rem)=>{const th=el("th"),i=el("input");i.value=v;i.setAttribute("aria-label","Nome da coluna");i.onchange=()=>{fn(i.value.trim()||"Coluna");agendar()};th.append(i);
    if(rem){const b=el("button","✕");b.type="button";b.title="Remover variável";b.setAttribute("aria-label","Remover variável "+v);b.onclick=rem;th.append(b)}h.append(th)};
  cab(st.nomeY,v=>st.nomeY=v);
  st.nomes.forEach((n,j)=>cab(n,v=>st.nomes[j]=v,st.nomes.length>1?()=>{st.nomes.splice(j,1);st.linhas.forEach(r=>r.splice(j+1,1));base=null;montar();agendar()}:null));
  h.append(el("th","")); t.append(h);
  st.linhas.forEach((r,i)=>{const tr=el("tr");r.forEach((v,j)=>{const td=el("td"),inp=el("input");inp.value=v;inp.inputMode="decimal";inp.setAttribute("aria-label","Linha "+(i+1)+", coluna "+(j+1));
      inp.oninput=()=>{r[j]=inp.value;agendar()};td.append(inp);tr.append(td)});
    const td=el("td"),b=el("button","✕");b.type="button";b.setAttribute("aria-label","Remover linha "+(i+1));b.onclick=()=>{st.linhas.splice(i,1);montar();agendar()};td.append(b);tr.append(td);t.append(tr)});
  wrap.append(t);
  const add=el("button","+ Linha");add.type="button";add.disabled=st.linhas.length>=MAXN;add.onclick=()=>{st.linhas.push(Array(st.nomes.length+1).fill(""));montar();agendar()};
  const addv=el("button","+ Variável");addv.type="button";addv.disabled=st.nomes.length>=MAXK;addv.onclick=()=>{st.nomes.push("Variável "+(st.nomes.length+1));st.linhas.forEach(r=>r.push(""));base=null;montar();agendar()};
  alvo.append(wrap,add,addv)}
root.replaceChildren(el("h3","Laboratório de dados livres"),el("p","Edite os dados fictícios, ou cole os seus, e veja cada indicador mudar. Limites: até "+MAXN+" linhas e "+MAXK+" variáveis. Use ponto ou vírgula como decimal."),
  Object.assign(el("div"),{id:"llTabela"}),Object.assign(el("p"),{id:"llMsg",className:"ll-msg"}),Object.assign(el("div"),{id:"llSaida"}));
root.querySelector("#llMsg").setAttribute("role","status");
montar();pintar();calcular();
fetch("/api/laboratorio/guia").then(r=>r.ok?r.json():null).then(j=>{guia=j;pintar()}).catch(()=>{});
})();
