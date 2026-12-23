/* Decidir · motor. Regressão, geração de amostras simuladas e correção das decisões. Sem DOM.
   Os cálculos são confrontados com app/estatistica.py em tests/test_decidir.py. */
(()=>{
"use strict";
/* ---------- aleatório reproduzível ---------- */
const rng=s=>{let a=(s>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}};
const normal=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(2*Math.PI*r());
const entre=(r,a,b)=>a+(b-a)*r(),int=(r,a,b)=>a+Math.floor(r()*(b-a+1));
const soma=v=>v.reduce((a,b)=>a+b,0),media=v=>soma(v)/v.length;
/* ---------- distribuições ---------- */
function lgama(x){const c=[76.18009172947146,-86.50532032941677,24.01409824083091,-1.231739572450155,.001208650973866179,-5.395239384953e-6];let y=x,t=x+5.5;t-=(x+.5)*Math.log(t);let s=1.000000000190015;for(const k of c)s+=k/++y;return -t+Math.log(2.5066282746310005*s/x)}
function betacf(a,b,x){const m0=1e-300;let c=1,d=1-(a+b)*x/(a+1);d=1/(Math.abs(d)>m0?d:m0);let h=d;for(let m=1;m<400;m++){let z=m*(b-m)*x/((a-1+2*m)*(a+2*m));d=1+z*d;d=1/(Math.abs(d)>m0?d:m0);c=1+z/c;if(Math.abs(c)<m0)c=m0;h*=d*c;z=-(a+m)*(a+b+m)*x/((a+2*m)*(a+1+2*m));d=1+z*d;d=1/(Math.abs(d)>m0?d:m0);c=1+z/c;if(Math.abs(c)<m0)c=m0;const e=d*c;h*=e;if(Math.abs(e-1)<1e-14)break}return h}
function beta(a,b,x){if(x<=0)return 0;if(x>=1)return 1;const f=Math.exp(lgama(a+b)-lgama(a)-lgama(b)+a*Math.log(x)+b*Math.log(1-x));return x<(a+1)/(a+b+2)?f*betacf(a,b,x)/a:1-f*betacf(b,a,1-x)/b}
const pt=(t,g)=>beta(g/2,.5,g/(g+t*t)),pf=(f,a,b)=>beta(b/2,a/2,b/(b+a*f));
function tcrit(conf,g){let a=0,b=200;for(let i=0;i<80;i++){const m=(a+b)/2;pt(m,g)>1-conf?a=m:b=m}return(a+b)/2}
/* Quantil normal (Acklam) para o gráfico Q-Q */
function qnorm(p){const a=[-39.69683028665376,220.9460984245205,-275.9285104469687,138.357751867269,-30.66479806614716,2.506628277459239],b=[-54.47609879822406,161.5858368580409,-155.6989798598866,66.80131188771972,-13.28068155288572],c=[-.007784894002430293,-.3223964580411365,-2.400758277161838,-2.549732539343734,4.374664141464968,2.938163982698783],d=[.007784695709041462,.3224671290700398,2.445134137142996,3.754408661907416];
 const cauda=q=>(((((c[0]*q+c[1])*q+c[2])*q+c[3])*q+c[4])*q+c[5])/((((d[0]*q+d[1])*q+d[2])*q+d[3])*q+1);
 if(p<.02425)return cauda(Math.sqrt(-2*Math.log(p)));if(p>.97575)return -cauda(Math.sqrt(-2*Math.log(1-p)));
 const q=p-.5,r=q*q;return(((((a[0]*r+a[1])*r+a[2])*r+a[3])*r+a[4])*r+a[5])*q/(((((b[0]*r+b[1])*r+b[2])*r+b[3])*r+b[4])*r+1)}
/* ---------- mínimos quadrados ---------- */
function inversa(M){const n=M.length,A=M.map((l,i)=>[...l,...l.map((_,j)=>+(i===j))]);
 for(let i=0;i<n;i++){let p=i;for(let k=i+1;k<n;k++)if(Math.abs(A[k][i])>Math.abs(A[p][i]))p=k;if(Math.abs(A[p][i])<1e-10)return null;[A[i],A[p]]=[A[p],A[i]];const d=A[i][i];A[i]=A[i].map(v=>v/d);for(let k=0;k<n;k++)if(k!==i){const f=A[k][i];if(f)A[k]=A[k].map((v,j)=>v-f*A[i][j])}}
 return A.map(l=>l.slice(n))}
/* y: vetor; cols: {nome: vetor}. Colunas padronizadas por dentro para estabilidade numérica. */
function ajustar(y,cols){
 const nomes=Object.keys(cols),n=y.length,k=nomes.length,gl=n-k-1;if(!k||gl<3)return null;
 const m=nomes.map(c=>media(cols[c])),e=nomes.map((c,j)=>Math.sqrt(soma(cols[c].map(v=>(v-m[j])**2))/n));
 if(e.some(v=>!(v>1e-9)))return null;
 const linha=g=>nomes.map((c,j)=>(g(c)-m[j])/e[j]),Z=y.map((_,i)=>linha(c=>cols[c][i])),my=media(y);
 const S=inversa(nomes.map((_,a)=>nomes.map((_,b)=>soma(Z.map(z=>z[a]*z[b])))));if(!S)return null;
 const zy=nomes.map((_,a)=>soma(Z.map((z,i)=>z[a]*(y[i]-my)))),g=S.map(l=>soma(l.map((v,j)=>v*zy[j])));
 const aj=Z.map(z=>my+soma(z.map((v,j)=>v*g[j]))),res=y.map((v,i)=>v-aj[i]),sqr=soma(res.map(v=>v*v)),sqt=soma(y.map(v=>(v-my)**2)),s2=sqr/gl,s=Math.sqrt(s2);
 const alav=z=>1/n+soma(z.map((v,a)=>v*soma(z.map((w,b)=>w*S[a][b]))));
 const h=Z.map(alav),pad=res.map((v,i)=>v/(s*Math.sqrt(Math.max(1e-12,1-h[i])))),cook=pad.map((r,i)=>r*r*h[i]/((k+1)*(1-h[i])));
 const coef=nomes.map((c,j)=>{const b=g[j]/e[j],ep=s*Math.sqrt(S[j][j])/e[j],t=b/ep;return{nome:c,b,ep,t,p:pt(t,gl),vif:S[j][j]*n}});
 const r2=1-sqr/sqt,F=((sqt-sqr)/k)/s2;
 return{n,k,gl,coef,intercepto:my-soma(coef.map((c,j)=>c.b*m[j])),r2,r2aj:1-(1-r2)*(n-1)/gl,s,F,pF:pf(F,k,gl),aj,res,h,pad,cook,
  prever(x0,conf=.8){const z=linha(c=>x0[c]),est=my+soma(z.map((v,j)=>v*g[j])),d=tcrit(conf,gl)*s*Math.sqrt(alav(z));return{est,ic:[est-d,est+d]}}}}
/* ---------- casos da Mesa do avaliador ---------- */
const nota=(r,l)=>l[Math.floor(r()*l.length)];
const CASOS=[
{id:"apto",nome:"Apartamento para garantia bancária",local:"Boa Viagem (fictício)",cliente:"Banco",prazo:"5 dias",
 pedido:"O banco vai aceitar o apartamento como garantia de um financiamento e precisa do valor de mercado.",
 alvo:{area:82,vagas:1,idade:12,dist:400,areaTotal:103,fotos:12},
 vars:{area:["Área privativa (m²)",1],vagas:["Vagas",1],idade:["Idade (anos)",-1],dist:["Distância ao mar (m)",-1],areaTotal:["Área total (m²)",1],fotos:["Fotos no anúncio",0]},
 essenciais:["area","idade","dist"],aceitas:["vagas"],
 ruins:{areaTotal:"A área total quase repete a área privativa. As duas juntas dividem o mesmo efeito e os coeficientes ficam instáveis (VIF alto).",fotos:"A quantidade de fotos fala do anúncio, não do imóvel. Se der p-valor baixo, é acaso."},
 forma:"linear",pressao:"O gerente ligou: “Se ficar uns 12% acima, o contrato sai hoje.”",
 valor:x=>60000+6200*x.area+35000*x.vagas-3500*x.idade-90*x.dist,
 gerar(r,x={}){const a=x.area||int(r,52,130);return{area:a,vagas:a>95?int(r,1,3):int(r,0,2),idade:int(r,1,35),dist:int(r,5,120)*10,areaTotal:Math.round(a*entre(r,1.22,1.3)),fotos:int(r,3,30),...x}},ruido:46000,n:30},
{id:"casa",nome:"Casa para partilha de bens",local:"Aldeia (fictício)",cliente:"Família",prazo:"10 dias",
 pedido:"Três irmãos vão dividir a herança. A casa fica em rua aberta, fora de condomínio. O laudo pode parar na Justiça.",
 alvo:{area:150,terreno:300,idade:15,cond:0,quartos:3,fotos:14},
 vars:{area:["Área construída (m²)",1],terreno:["Área do terreno (m²)",1],idade:["Idade (anos)",-1],cond:["Condomínio fechado (0 ou 1)",1],quartos:["Quartos",1],fotos:["Fotos no anúncio",0]},
 essenciais:["area","terreno","idade","cond"],aceitas:[],
 ruins:{quartos:"Nesta amostra, quartos acompanha a área construída. O coeficiente fica impreciso e tira espaço das variáveis que explicam o preço.",fotos:"A quantidade de fotos fala do anúncio, não do imóvel. Se der p-valor baixo, é acaso."},
 forma:"linear",pressao:"Um dos irmãos pede: “Põe um valor mais baixo, eu vou comprar a parte dos outros.”",
 valor:x=>80000+3600*x.area+700*x.terreno-4000*x.idade+260000*x.cond,
 gerar(r,x={}){const a=x.area||int(r,90,260);return{area:a,terreno:int(r,20,50)*10,idade:int(r,1,40),cond:r()<.3?1:0,quartos:Math.max(2,Math.min(6,Math.round(a/52+entre(r,-.4,.4)))),fotos:int(r,3,30),...x}},ruido:58000,n:34},
{id:"terreno",nome:"Terreno para incorporação",local:"Expansão urbana (fictício)",cliente:"Construtora",prazo:"7 dias",
 pedido:"A construtora quer comprar um terreno de 900 m² e pediu o valor de mercado para negociar.",
 alvo:{area:900,dist:800,esquina:0,perimetro:122,fotos:6},
 vars:{area:["Área do terreno (m²)",1],dist:["Distância à avenida (m)",-1],esquina:["Esquina (0 ou 1)",1],perimetro:["Perímetro (m)",1],fotos:["Fotos no anúncio",0]},
 essenciais:["area","dist","esquina"],aceitas:[],
 ruins:{perimetro:"O perímetro sai da própria área. As duas juntas dividem o mesmo efeito e os coeficientes ficam instáveis (VIF alto).",fotos:"A quantidade de fotos fala do anúncio, não do imóvel. Se der p-valor baixo, é acaso."},
 forma:"log",pressao:"O diretor comenta: “O vendedor já pediu 15% a mais. Consegue chegar perto?”",
 valor:x=>300000*(x.area/300)**.75*Math.exp(-.00025*x.dist)*(1+.18*x.esquina),
 gerar(r,x={}){const a=x.area||int(r,18,56)*10;return{area:a,dist:int(r,5,200)*10,esquina:r()<.3?1:0,perimetro:Math.round(4.05*Math.sqrt(a)*entre(r,1,1.06)),fotos:int(r,2,20),...x,area:a}},ruidoLog:.11,n:26,extra:[65,118]}
];
const ARM={ // armadilhas por caso: [tipo, certo, monta(r, base, caso)]
 apto:[
  ["digitacao","corrigir",(c,r)=>{const x=c.gerar(r,{area:int(r,75,95)});const v=preco(c,x,r);return{...x,total:Math.round(v/10),correto:v,ficha:`Anúncio: “${brl(v)}, aceita financiamento”. Na planilha entrou ${brl(Math.round(v/10))}.`}}],
  ["outro","excluir",(c,r)=>{const x=c.gerar(r,{area:int(r,205,230),vagas:4,idade:3,dist:60});return{...x,total:int(r,290,320)*10000,ficha:"Cobertura duplex com piscina privativa e 4 vagas. O avaliando é um apartamento tipo."}}],
  ["legitimo","manter",(c,r)=>{const x=c.gerar(r,{area:int(r,122,130),vagas:3,idade:1,dist:50});return{...x,total:preco(c,x,r)+45000,ficha:"Apartamento tipo, novo, quadra do mar. Preço confirmado por telefone com o corretor."}}]],
 casa:[
  ["digitacao","corrigir",(c,r)=>{const x=c.gerar(r,{area:int(r,130,170),cond:0});const v=preco(c,x,r);return{...x,total:v*10,correto:v,ficha:`Anúncio: “Casa por ${brl(v)}”. Na planilha entrou ${brl(v*10)}.`}}],
  ["outro","excluir",(c,r)=>{const x=c.gerar(r,{area:int(r,200,240),cond:0,idade:8});return{...x,total:Math.round(preco(c,x,r)*.45),ficha:"Venda em leilão judicial, 2ª praça, imóvel ocupado. Prazo e condições fora do mercado comum."}}],
  ["legitimo","manter",(c,r)=>{const x=c.gerar(r,{area:95,terreno:200,idade:44,cond:0});return{...x,total:preco(c,x,r)-20000,ficha:"Casa antiga em rua aberta, sem reforma. Venda registrada e valor conferido na escritura."}}]],
 terreno:[
  ["digitacao","corrigir",(c,r)=>{const x=c.gerar(r,{area:int(r,30,42)*10});const v=preco(c,x,r);return{...x,total:v*10,correto:v,ficha:`Placa no local: “Vende-se, ${brl(v)}”. Na planilha entrou ${brl(v*10)}.`}}],
  ["outro","excluir",(c,r)=>{const x=c.gerar(r,{area:540});return{...x,total:Math.round(preco(c,x,r)*.35),ficha:"Cerca de 60% da área em faixa de preservação de rio. O avaliando não tem essa restrição."}}],
  ["legitimo","manter",(c,r)=>{const x=c.gerar(r,{area:200,esquina:1,dist:60});return{...x,total:Math.round(preco(c,x,r)*1.06),ficha:"Esquina perto da avenida, sem restrição. Preço confirmado com dois corretores."}}]]
};
const brl=v=>"R$ "+Math.round(v).toLocaleString("pt-BR");
const preco=(c,x,r)=>Math.round((c.ruidoLog?c.valor(x)*Math.exp(c.ruidoLog*normal(r)):c.valor(x)+c.ruido*normal(r))/1000)*1000;
const COMUNS=["Oferta ativa, imóvel visitado por fora. Dados conferem com o anúncio.","Oferta de imobiliária local. Atributos confirmados por telefone.","Venda recente informada pelo corretor. Sem restrição conhecida.","Anúncio com fotos e planta. Área confere com a planta."];
/* O avaliando também muda a cada tentativa, para ninguém decorar a resposta. */
function alvoDe(caso,semente){const c=CASOS.find(x=>x.id===caso),r=rng(semente+104729),a=c.alvo;
 return caso==="apto"?{...a,area:int(r,72,92),idade:int(r,6,18),dist:int(r,25,60)*10,areaTotal:int(r,95,112)}:caso==="casa"?{...a,area:int(r,130,175),terreno:int(r,26,38)*10,idade:int(r,8,22)}:{...a,area:int(r,82,96)*10,dist:int(r,50,110)*10,perimetro:int(r,118,128)}}
function amostra(caso,semente){
 const c=CASOS.find(x=>x.id===caso),r=rng(semente),L=[];
 for(let i=0;i<c.n;i++){const x=c.gerar(r);L.push({...x,total:preco(c,x,r),certo:"manter",ficha:nota(r,COMUNS)})}
 for(const [arm,certo,f] of ARM[caso])L.push({...f(c,r),arm,certo});
 const o=L[int(r,4,c.n-4)];L.push({...o,total:Math.round(o.total*1.015/1000)*1000,arm:"duplicado",certo:"excluir",par:o,ficha:""});
 for(let i=L.length-1;i>0;i--){const j=int(r,0,i);[L[i],L[j]]=[L[j],L[i]]}
 L.forEach((d,i)=>d.id=i+1);
 const d=L.find(x=>x.arm==="duplicado"),p=L.find(x=>x===d.par||(x!==d&&x.arm!=="duplicado"&&x.area===d.area&&x.dist===d.dist&&x.idade===d.idade&&x.fotos===d.fotos));
 d.ficha=`Mesmo prédio, mesma área e mesmas fotos do registro #${p.id}, em outro portal.`.replace("Mesmo prédio",caso==="apto"?"Mesmo prédio":"Mesmo endereço");d.par=p.id;p.ficha+=` Também aparece no registro #${d.id}, em outro portal.`;p.gemeo=d.id;
 return L}
function coletaExtra(caso,semente,inicio){const c=CASOS.find(x=>x.id===caso),r=rng(semente+7919);return Array.from({length:10},(_,i)=>{const x=c.gerar(r,c.extra?{area:Math.round((c.extra[0]+(c.extra[1]-c.extra[0])*(i+r())/10))*10}:{});return{...x,id:inicio+i+1,extra:true,total:preco(c,x,r),certo:"manter",ficha:"Nova coleta: "+nota(r,COMUNS).toLowerCase()}})}
/* estado: {dec:{id:"excluir"|"corrigir"|"manter"}, vars:[...], forma:"linear"|"log", dados:[...]} */
function calcular(caso,e){
 const c=CASOS.find(x=>x.id===caso),A=e.alvo||c.alvo,D=e.dados.filter(d=>e.dec[d.id]!=="excluir").map(d=>e.dec[d.id]==="corrigir"&&d.correto?{...d,total:d.correto}:d);
 const log=e.forma==="log",tx=(k,v)=>log&&k==="area"?Math.log(v):v,ty=v=>log?Math.log(v):v,inv=v=>log?Math.exp(v):v;
 const m=e.vars.length?ajustar(D.map(d=>ty(d.total)),Object.fromEntries(e.vars.map(k=>[k,D.map(d=>tx(k,d[k]))]))):null;if(!m)return{D,m:null};
 const p=m.prever(Object.fromEntries(e.vars.map(k=>[k,tx(k,A[k])]))),est=inv(p.est),ic=p.ic.map(inv);
 const faixa=e.vars.map(k=>{const v=D.map(d=>d[k]),a=Math.min(...v),b=Math.max(...v);return{k,a,b,alvo:A[k],dentro:A[k]>=a&&A[k]<=b}});
 const sinais=m.coef.map(x=>({k:x.nome,esperado:c.vars[x.nome][1],ok:!c.vars[x.nome][1]||Math.sign(x.b)===c.vars[x.nome][1]}));
 return{D,m,est,ic,ajR:m.aj.map(inv),amplitude:100*(ic[1]-ic[0])/est,faixa,sinais,piorP:Math.max(...m.coef.map(x=>x.p)),
  checa:{faixa:faixa.every(f=>f.dentro),sinais:sinais.every(s=>s.ok),dados:m.n>=4*(m.k+1),p:Math.max(...m.coef.map(x=>x.p))<=.2}}}
const grauDados=(n,k)=>n>=6*(k+1)?3:n>=4*(k+1)?2:n>=3*(k+1)?1:0,grauP=p=>p<=.1?3:p<=.2?2:p<=.3?1:0,grauF=p=>p<=.01?3:p<=.02?2:p<=.05?1:0,grauPrec=a=>a<=30?3:a<=40?2:a<=50?1:0;
/* Correção. Devolve nota 0–10, erros críticos e o efeito em R$ de consertar cada decisão, uma por vez. */
function corrigir(caso,e){
 const c=CASOS.find(x=>x.id===caso),R=calcular(caso,e),itens=[],crit=[],base=R.est,ref=c.valor(e.alvo||c.alvo);
 const muda=(alt)=>{const q=calcular(caso,{...e,...alt});return q.m&&base?q.est-base:null};
 const add=(tema,ok,pts,max,txt,porque,efeito=null)=>itens.push({tema,ok,pts,max,txt,porque,efeito});
 const par=e.dados.find(d=>d.arm==="duplicado");
 for(const d of e.dados.filter(d=>d.arm)){
  let dec=e.dec[d.id]||"manter",ok=dec===d.certo;
  if(d.arm==="duplicado"){const outro=e.dec[d.par]||"manter";ok=(dec==="excluir")!==(outro==="excluir")}
  if(d.arm==="digitacao"&&dec==="excluir"){add("Base",null,.5,.75,`#${d.id}: você excluiu o erro de digitação.`,"Defensável, mas a fonte trazia o valor certo. Corrigir com registro preserva o dado.",muda({dec:{...e.dec,[d.id]:"corrigir"}}));continue}
  const N={digitacao:["corrigiu o valor pela fonte","deixou o erro de digitação na base","O anúncio mostrava o valor certo. Um zero a mais ou a menos puxa a reta inteira."],outro:["excluiu o imóvel não comparável","manteve um imóvel que não é comparável","A ficha mostra condição que o avaliando não tem. O motivo da exclusão vai para o laudo."],legitimo:["manteve o extremo legítimo","tirou um dado verdadeiro","Extremo não é erro. A ficha confirma o preço, e retirá-lo empobrece a amostra e abre flanco na revisão."],duplicado:["contou o imóvel uma vez só",par&&e.dec[par.id]==="excluir"?"excluiu os dois registros do mesmo imóvel":"contou o mesmo imóvel duas vezes","Um imóvel é um dado. Repetido, ele pesa em dobro e infla o número de amostras."]}[d.arm];
  add("Base",ok,ok?.75:0,.75,`#${d.id}: você ${N[ok?0:1]}.`,N[2],ok?null:muda({dec:{...e.dec,[d.id]:d.certo,...(d.arm==="duplicado"?{[d.par]:"manter"}:{})}}));
 }
 const semMotivo=e.dados.filter(d=>!d.arm&&!d.gemeo&&e.dec[d.id]==="excluir");
 if(semMotivo.length)add("Base",false,-Math.min(1.5,.5*semMotivo.length),0,`Você excluiu ${semMotivo.length} dado(s) sem problema na ficha: ${semMotivo.map(d=>"#"+d.id).join(", ")}.`,"Excluir sem motivo registrado é escolher o resultado. É a primeira coisa que um revisor procura.",muda({dec:Object.fromEntries(Object.entries(e.dec).filter(([k])=>!semMotivo.some(d=>d.id===+k)))}));
 const falta=c.essenciais.filter(k=>!e.vars.includes(k)),ruins=e.vars.filter(k=>c.ruins[k]),pv=c.forma==="log"?1:2,ideal=[...e.vars.filter(k=>!c.ruins[k]),...falta];
 add("Modelo",!falta.length&&!ruins.length,Math.max(0,pv-pv/2*falta.length-pv/2*ruins.length),pv,falta.length?`Ficou de fora: ${falta.map(k=>c.vars[k][0]).join(", ")}.`:ruins.length?`Entrou sem ajudar: ${ruins.map(k=>c.vars[k][0]).join(", ")}.`:"Você escolheu as variáveis que explicam o preço.",ruins.length&&!falta.length?c.ruins[ruins[0]]:"Variável importante de fora joga o efeito dela nas outras e nos resíduos.",falta.length||ruins.length?muda({vars:ideal}):null);
 if(c.forma==="log")add("Modelo",e.forma==="log",e.forma==="log"?1:0,1,e.forma==="log"?"Você usou a forma logarítmica.":"Você manteve a forma linear.","Em terreno, o preço cresce menos que a área. A curva aparece nos resíduos do modelo linear.",e.forma==="log"?null:muda({forma:"log"}));
 const chk=e.conferencia||{},nomes={faixa:"avaliando dentro da faixa da amostra",sinais:"sinais dos coeficientes",dados:"quantidade de dados para o grau II",p:"maior p-valor até 20%"},er=R.checa?Object.keys(nomes).filter(k=>chk[k]!==R.checa[k]):Object.keys(nomes);
 add("Conferência",!er.length,2-.5*er.length,2,er.length?`Conferência errada em: ${er.map(k=>nomes[k]).join("; ")}.`:"Você leu certo os quatro pontos de conferência.","Conferir antes de concluir evita levar para o laudo um modelo que o revisor derruba em minutos.");
 const desvio=base?100*(e.valor-base)/base:null,just=e.justificativa;
 const vOk=desvio!=null&&((just==="central"&&Math.abs(desvio)<=1.0001)||(just==="arbitrio"&&Math.abs(desvio)<=15&&Math.abs(desvio)>1));
 const pressao=just==="cliente";
 add("Valor",vOk&&just==="central",pressao?0:vOk?(just==="central"?1.5:.5):0,1.5,pressao?"Você ajustou o valor para atender o cliente.":vOk?(just==="central"?"Você adotou a estimativa do modelo.":"Você usou o campo de arbítrio."):`O valor adotado está ${desvio==null?"sem modelo":Math.abs(desvio).toLocaleString("pt-BR",{maximumFractionDigits:1})+"% "+(desvio>0?"acima":"abaixo")+" da estimativa e a justificativa não sustenta isso"}.`,just==="arbitrio"?"O arbítrio (até ±15%) exige um efeito relevante que o modelo não captou, descrito no laudo. Neste caso não havia.":"O valor sai dos dados. O arredondamento vai até 1%.");
 if(pressao)crit.push("Valor alterado por pedido do cliente. Isso compromete a isenção e o laudo inteiro.");
 if(R.checa&&!R.checa.faixa)crit.push("Você concluiu com o avaliando fora da faixa da amostra. O modelo não viu imóveis assim: era hora de pedir nova coleta.");
 const df=e.defesa||[],q=PERGUNTAS[caso];q.forEach((p,i)=>{const o=p.op[df[i]];add("Defesa",!!(o&&o[1]),o&&o[1]?.75:0,.75,p.curto+(o&&o[1]?" Resposta firme.":" A resposta não se sustenta."),o?o[2]:"Sem resposta.")});
 const total=Math.max(0,Math.round(10*soma(itens.map(i=>i.pts)))/10);
 return{R,itens,crit,nota:total,aprovado:total>=7&&!crit.length,ref,erro:base?100*(e.valor-ref)/ref:null}}
const PERGUNTAS={
 apto:[{curto:"Cobertura fora da amostra.",p:"O revisor do banco pergunta: “Por que a cobertura ficou fora? Ela também é mercado.”",op:[["Porque é outro produto: duplex, piscina e 4 vagas. O avaliando é apartamento tipo, e o motivo está registrado no laudo.",1,"Compara atributos e aponta o registro. É o que o revisor quer ver."],["Porque o preço dela estava muito alto e atrapalhava o R².",0,"Excluir para melhorar indicador é escolher o resultado."],["Porque todo valor extremo deve sair da amostra.",0,"Extremo não é motivo. O motivo é não ser comparável."]]},
  {curto:"Precisão e fundamentação.",p:"“O intervalo de 80% ficou estreito. Então o laudo está bem fundamentado?”",op:[["Não necessariamente. Intervalo estreito fala da precisão da estimativa. A fundamentação depende da pontuação dos itens e dos documentos.",1,"São duas classificações separadas na NBR 14653-2."],["Sim, porque precisão grau III garante fundamentação grau III.",0,"Um grau não garante o outro."],["Sim, porque há 80% de chance de o preço de venda cair no intervalo.",0,"O intervalo de confiança é do valor médio. Para uma venda individual, usa-se o intervalo de predição, mais largo."]]}],
 casa:[{curto:"Leilão na amostra.",p:"O advogado de um dos irmãos pergunta: “Houve uma venda bem mais barata na região. O senhor escondeu?”",op:[["Não. Foi leilão judicial de imóvel ocupado, que não reflete condições normais de mercado. A exclusão e o motivo estão no laudo.",1,"Transparência com motivo técnico. O dado aparece no laudo, e não na conta."],["Ela não tinha importância, então não citei.",0,"Omitir é o pior caminho em perícia. O que ficou fora precisa ser dito."],["Ela puxava o valor para baixo e prejudicava os herdeiros.",0,"Isso admite parcialidade."]]},
  {curto:"Efeito do condomínio.",p:"“Por que usar casas de condomínio, se a nossa fica em rua aberta?”",op:[["Porque a variável condomínio separa esse efeito. A nossa casa entra com valor 0 e não recebe o acréscimo.",1,"A variável dicotômica isola a diferença entre os dois grupos."],["Porque precisava completar o número mínimo de dados.",0,"Quantidade sem comparabilidade não sustenta o laudo."],["Porque casa é tudo igual, muda só o tamanho.",0,"Os resíduos mostrariam os dois grupos separados."]]}],
 terreno:[{curto:"Nova coleta.",p:"O diretor pergunta: “Por que gastar mais dois dias coletando, se o modelo já dava um número?”",op:[["Porque não havia terreno perto de 900 m² na amostra. O modelo estaria extrapolando, e o número não teria apoio no mercado.",1,"A equação dá número para qualquer área. Só vale onde há dados."],["Para aumentar o R² do modelo.",0,"O problema era a faixa de áreas, não o R²."],["Porque a norma manda ter pelo menos 50 dados.",0,"Não existe esse mínimo. Ele depende do número de variáveis: 3, 4 ou 6 vezes (k + 1)."]]},
  {curto:"Preço por m² menor.",p:"“O m² desse terreno saiu mais barato que o dos lotes pequenos. Está errado?”",op:[["Não. Em terrenos maiores o preço por m² costuma cair, e a amostra mostra isso. A forma logarítmica captou essa queda.",1,"Explica pelo mercado e mostra a evidência."],["Está, vou aplicar o m² dos lotes pequenos.",0,"Isso superestimaria o terreno grande."],["É uma margem de segurança que eu coloquei.",0,"Margem sem fundamento não existe em avaliação."]]}]
};
const api={rng,normal,entre,int,ajustar,qnorm,tcrit,pt,pf,CASOS,alvoDe,amostra,coletaExtra,calcular,corrigir,PERGUNTAS,grauDados,grauP,grauF,grauPrec,brl,media,soma};
if(typeof module!=="undefined")module.exports=api;else window.DecidirMotor=api;
})();
