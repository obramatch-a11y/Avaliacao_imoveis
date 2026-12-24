/* Decidir · interface. Leitura de gráficos (sorteados e calculados) e Mesa do avaliador. */
(()=>{
"use strict";
const M=window.DecidirMotor,raiz=document.querySelector("#decidir");if(!M||!raiz)return;
const CH="obramatch.academia.decidir.v1";
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const n0=v=>Math.round(v).toLocaleString("pt-BR"),nd=(v,d=1)=>Number(v).toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d}),brl=M.brl;
const enx=v=>Number(v.toFixed(2)).toLocaleString("pt-BR"),curto=v=>Math.abs(v)>=1e6?enx(v/1e6)+" mi":Math.abs(v)>=1e3?(Math.abs(v)<2e4?Number((v/1e3).toFixed(1)).toLocaleString("pt-BR"):n0(v/1e3))+" mil":enx(v);
let nClip=0;
let guarda;try{guarda=JSON.parse(localStorage.getItem(CH))||{}}catch{guarda={}}
guarda.graf=guarda.graf||{};guarda.mesa=guarda.mesa||{};guarda.sit=guarda.sit||{};
const salvar=()=>{try{localStorage.setItem(CH,JSON.stringify(guarda))}catch{}};
const semente=()=>Math.floor(Math.random()*2**31)+1;
/* ================= gráfico genérico ================= */
function plot(o){
 const W=o.W||560,H=o.H||330,L=70,R=16,T=32,B=46,cid="dcl"+(++nClip),P=o.pts,xs=P.map(p=>p.x).concat(o.xs||[]),ys=P.map(p=>p.y).concat(o.ys||[]);
 let x0=Math.min(...xs),x1=Math.max(...xs),y0=o.zero?Math.min(0,...ys):Math.min(...ys),y1=Math.max(...ys);const fx=(x1-x0||1)*.05,fy=(y1-y0||1)*.07;x0-=fx;x1+=fx;y0-=o.zero&&y0>=0?0:fy;y1+=fy;
 const X=v=>L+(v-x0)/(x1-x0)*(W-L-R),Y=v=>H-B-(v-y0)/(y1-y0)*(H-T-B);
 const marcas=(a,b,n)=>{const q=(b-a)/n,e=10**Math.floor(Math.log10(q)),f=q/e,s=e*(f>5?10:f>2?5:f>1?2:1),l=[];for(let v=Math.ceil(a/s)*s;v<=b+1e-9;v+=s)l.push(Math.abs(v)<1e-9?0:v);return l};
 let g=`<clipPath id="${cid}"><rect x="${L}" y="${T}" width="${W-L-R}" height="${H-T-B}"/></clipPath>`;
 marcas(y0,y1,4).forEach(v=>g+=`<path class="gr${v===0&&o.eixo0?" z":""}" d="M${L} ${Y(v)}H${W-R}"/><text x="${L-8}" y="${Y(v)+4}" text-anchor="end">${curto(v)}</text>`);
 (o.xt||marcas(x0,x1,5).map(v=>[v,curto(v)])).forEach(([v,t])=>g+=`<text x="${X(v)}" y="${H-B+18}" text-anchor="middle">${esc(t)}</text>`);
 (o.faixas||[]).forEach(f=>{g+=`<rect class="faixa" x="${X(Math.max(x0,f[0]))}" y="${T}" width="${Math.max(0,X(Math.min(x1,f[1]))-X(Math.max(x0,f[0])))}" height="${H-B-T}"/>`});
 (o.poli||[]).forEach(p=>g+=`<path clip-path="url(#${cid})" class="${p.c||"reta"}" d="${p.p.map((q,i)=>(i?"L":"M")+X(q[0]).toFixed(1)+" "+Y(q[1]).toFixed(1)).join("")}"/>`);
 P.forEach(p=>g+=`<circle class="pt ${p.c||""}"${p.id!=null?` data-id="${p.id}"`:""} cx="${X(p.x).toFixed(1)}" cy="${Y(p.y).toFixed(1)}" r="${p.r||5}"><title>${esc(p.t||"")}</title></circle>${p.n?`<text class="num" x="${X(p.x).toFixed(1)}" y="${(Y(p.y)-11).toFixed(1)}" text-anchor="middle">${esc(p.n)}</text>`:""}`);
 if(o.alvo!=null)g+=`<path class="cota" d="M${X(o.alvo)} ${T}V${H-B}"/><text class="al" x="${X(o.alvo)+(X(o.alvo)>W*.7?-6:6)}" y="${T+14}" text-anchor="${X(o.alvo)>W*.7?"end":"start"}">avaliando</text>`;
 return`<svg class="dg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.nome)}">${g}<text class="ex" x="${(W+L)/2}" y="${H-6}" text-anchor="middle">${esc(o.ex)}</text><text class="ex" x="4" y="15">${esc(o.ey)}</text></svg>`}
const reta=(m,a,b,k)=>[[a,m.intercepto+m.coef[0].b*a],[b,m.intercepto+m.coef[0].b*b]];
/* ================= padrões de gráfico ================= */
const amostra=(r,n,f)=>Array.from({length:n},(_,i)=>f(i));
const simples=(r,n,ruido)=>amostra(r,n,()=>{const a=M.int(r,45,140);return{x:a,y:60000+6000*a+ruido(a)*M.normal(r)}});
const aj=d=>M.ajustar(d.map(p=>p.y),{x:d.map(p=>p.x)});
const vRes=(d,m,marca=()=>"")=>({nome:"Resíduos por valor ajustado",ex:"Preço que o modelo estimou (R$)",ey:"Resíduo: real − estimado (R$)",eixo0:1,pts:d.map((p,i)=>({x:m.aj[i],y:m.res[i],c:marca(p,i)}))});
const vDisp=(d,m,x={})=>({nome:"Preço por área",ex:"Área privativa (m²)",ey:"Preço (R$)",pts:d.map((p,i)=>({x:p.x,y:p.y,c:p.c||""})),poli:m?[{p:reta(m,Math.min(...d.map(p=>p.x)),Math.max(...d.map(p=>p.x)))}]:[],...x});
const vQQ=(res,marca)=>{const o=[...res].sort((a,b)=>a-b),n=o.length,mm=M.media(o),s=Math.sqrt(M.soma(o.map(v=>(v-mm)**2))/(n-1)),q=o.map((_,i)=>M.qnorm((i+.625)/(n+.25)));return{nome:"Gráfico Q-Q dos resíduos",ex:"Onde o ponto estaria se fosse curva normal",ey:"Onde o ponto está (R$)",pts:o.map((v,i)=>({x:q[i],y:v,c:marca?marca(i,n):""})),poli:[{p:[[q[0],mm+s*q[0]],[q[n-1],mm+s*q[n-1]]]}]}};
const disp=v=>Math.sqrt(M.soma(v.map(x=>x*x))/v.length);
/* cada padrão: gera dados, calcula e devolve gráfico, versão anotada, versão sem o problema e o número que importa */
const PAD={
 bomRes:{fam:"residuos",tit:"Resíduos sem padrão",ve:"Os pontos ficam espalhados sem desenho, numa faixa de altura parecida",acao:"Seguir para a próxima verificação, sem mexer na amostra",
  errado:[["Excluir os pontos mais distantes do zero para melhorar o R²","Todo modelo tem resíduos maiores e menores. Tirar os maiores sem motivo na ficha é maquiar o resultado."],["Trocar a variável dependente para logaritmo por garantia","Transformação resolve problema que existe. Aqui ela só complicaria a explicação no laudo."]],
  olhar:"Passe o olho da esquerda para a direita. A altura da nuvem muda? A nuvem faz curva? Se as duas respostas são não, está bom.",
  gera(r){const d=simples(r,44,()=>45000),m=aj(d);return{g:vRes(d,m),fato:`Os resíduos ficam em geral entre −${brl(m.s*1.28)} e +${brl(m.s*1.28)} em qualquer faixa de preço.`}}},
 funil:{fam:"residuos",tit:"Funil (variância não constante)",ve:"A nuvem começa estreita e vai abrindo conforme o preço aumenta",acao:"Testar o modelo com o logaritmo do preço e comparar os resíduos",
  errado:[["Seguir em frente, porque a média dos resíduos é zero","Em mínimos quadrados com intercepto a média é sempre zero. Ela não diz nada sobre o funil."],["Excluir os imóveis mais caros","O problema não está neles. O erro cresce com o preço, e é o modelo que precisa tratar isso."]],
  olhar:"Compare a altura da nuvem na ponta esquerda e na ponta direita. Se uma é bem maior, é funil.",
  gera(r){const e=amostra(r,46,()=>[M.int(r,45,140),M.normal(r)]),mk=f=>e.map(([a,z])=>({x:a,y:60000+6000*a+f(a)*z})),d=mk(a=>(a-32)*1050),m=aj(d),o=m.aj.map((v,i)=>[v,m.res[i]]).sort((a,b)=>a[0]-b[0]),t=Math.floor(o.length/3),a=disp(o.slice(0,t).map(q=>q[1])),b=disp(o.slice(-t).map(q=>q[1])),lim=[o[0][0],o.at(-1)[0]];
   const sa=mk(()=>45000);return{g:vRes(d,m),ok:b/a>2.6,anota:{poli:[{c:"guia",p:[[lim[0],a*1.5],[lim[1],b*1.7]]},{c:"guia",p:[[lim[0],-a*1.5],[lim[1],-b*1.7]]}]},sadio:vRes(sa,aj(sa)),fato:`Nos imóveis mais baratos o erro típico é ${brl(a)}. Nos mais caros, ${brl(b)}: ${nd(b/a)} vezes maior. O intervalo único do modelo engana nas duas pontas.`}}},
 curva:{fam:"residuos",tit:"Curva (forma errada)",ve:"Os pontos fazem um arco: abaixo do zero nas pontas e acima no meio",acao:"Mudar a forma da variável, como ln(área), e ajustar de novo",
  errado:[["Excluir os pontos das duas pontas","Os dados estão certos. A reta é que não acompanha a curva do mercado."],["Coletar mais dados e manter a reta","Mais dados desenhariam a mesma curva, só que mais nítida."]],
  olhar:"Imagine uma linha passando pelo meio da nuvem. Se ela faz um U ou um arco, a relação não é uma reta.",
  gera(r){const e=amostra(r,46,()=>[M.int(r,60,420),M.normal(r)]),d=e.map(([a,z])=>({x:a,y:330000*Math.log(a/22)+30000*z})),m=aj(d),l=M.ajustar(d.map(p=>p.y),{x:d.map(p=>Math.log(p.x))}),lx=[...m.aj].sort((a,b)=>a-b),q=M.ajustar(m.res,{a:m.aj,b:m.aj.map(v=>v*v)}),f=v=>q.intercepto+q.coef[0].b*v+q.coef[1].b*v*v;
   return{g:vRes(d,m),ok:q.coef[1].p<1e-6,anota:{poli:[{c:"guia",p:Array.from({length:25},(_,i)=>{const v=lx[0]+(lx.at(-1)-lx[0])*i/24;return[v,f(v)]})}]},sadio:vRes(d,l),sadioTxt:"Os mesmos imóveis com ln(área)",fato:`Com a reta, o erro padrão é ${brl(m.s)}. Com ln(área), cai para ${brl(l.s)}, com os mesmos imóveis.`}}},
 omitida:{fam:"grupos",tit:"Variável esquecida",ve:"Um bairro fica quase todo acima do zero e outro quase todo abaixo",acao:"Incluir a localização no modelo e ajustar de novo",
  errado:[["Excluir o bairro que ficou acima do zero","O bairro é mercado de verdade. Falta contar ao modelo que ele existe."],["Aceitar, porque no total a soma dá zero","A soma dá zero porque um bairro compensa o outro. Quem avalia num deles erra sempre para o mesmo lado."]],
  olhar:"Separe os resíduos por grupo e veja se cada grupo fica dos dois lados do zero.",
  gera(r){const B=["Norte","Centro","Sul","Praia"],ef=[-85000,-15000,10000,95000],e=amostra(r,48,i=>[M.int(r,45,140),i%4,M.normal(r)]),mk=k=>e.map(([a,b,z])=>({x:a,b,y:60000+6000*a+ef[b]*k+32000*z})),v=(d,m)=>({nome:"Resíduos por bairro",ex:"Bairro",ey:"Resíduo: real − estimado (R$)",eixo0:1,xs:[-.4,3.4],xt:B.map((t,i)=>[i,t]),pts:d.map((p,i)=>({x:p.b+((i*7)%11-5)/22,y:m.res[i],c:""}))}),d=mk(1),m=aj(d),md=B.map((_,b)=>M.media(m.res.filter((_,i)=>d[i].b===b))),sa=mk(0);
   return{g:v(d,m),anota:{poli:md.map((q,b)=>({c:"guia",p:[[b-.32,q],[b+.32,q]]}))},sadio:v(sa,aj(sa)),fato:`Na Praia o modelo estima em média ${brl(md[3])} a menos que o preço real. No Norte, ${brl(-md[0])} a mais.`}}},
 bomGrupo:{fam:"grupos",tit:"Grupos equilibrados",ve:"Em todos os bairros há pontos acima e abaixo do zero, em proporção parecida",acao:"Seguir para a próxima verificação, sem mexer na amostra",
  errado:[["Incluir uma variável para cada bairro por segurança","Sem diferença entre os bairros, elas só gastam dados: cada variável exige mais amostras."],["Excluir o bairro com o ponto mais alto","Um ponto alto não faz do bairro um problema."]],
  olhar:"Separe os resíduos por grupo e veja se cada grupo fica dos dois lados do zero.",
  gera(r){const B=["Norte","Centro","Sul","Praia"],d=amostra(r,48,i=>{const a=M.int(r,45,140);return{x:a,b:i%4,y:60000+6000*a+45000*M.normal(r)}}),m=aj(d),md=B.map((_,b)=>M.media(m.res.filter((_,i)=>d[i].b===b)));
   return{ok:Math.max(...md.map(Math.abs))<m.s*.4,g:{nome:"Resíduos por bairro",ex:"Bairro",ey:"Resíduo: real − estimado (R$)",eixo0:1,xs:[-.4,3.4],xt:B.map((t,i)=>[i,t]),pts:d.map((p,i)=>({x:p.b+((i*7)%11-5)/22,y:m.res[i]}))},fato:`A maior diferença média de um bairro é ${brl(Math.max(...md.map(Math.abs)))}, pequena diante do erro típico de ${brl(m.s)}.`}}},
 bomDisp:{fam:"disp",tit:"Relação linear saudável",ve:"Os pontos acompanham a reta de perto, e o avaliando está no meio deles",acao:"Seguir com o modelo e conferir os resíduos",alvo:1,
  errado:[["Excluir os pontos que não encostam na reta","Ponto fora da reta é o normal: há andar, vista e acabamento que a área não explica."],["Pedir nova coleta antes de continuar","A amostra cobre bem o avaliando. Mais prazo não traria ganho aqui."]],
  olhar:"Veja três coisas: os pontos seguem a reta, não há grupo separado e o avaliando tem vizinhos dos dois lados.",
  gera(r){const d=simples(r,36,()=>42000),m=aj(d),t=M.int(r,80,100),p=m.prever({x:t});return{g:vDisp(d,m,{alvo:t}),fato:`Para ${t} m², a estimativa é ${brl(p.est)}, com intervalo de 80% de ${brl(p.ic[0])} a ${brl(p.ic[1])}.`}}},
 influente:{fam:"disp",tit:"Ponto influente",ve:"Um imóvel muito maior que os outros, longe da nuvem, está puxando a reta",acao:"Abrir a ficha desse imóvel e comparar a estimativa com e sem ele",
  errado:[["Excluir logo, porque ele está fora da nuvem","Primeiro a ficha. Se for comparável e verdadeiro, ele fica, e o laudo mostra o efeito."],["Manter sem comentar, porque um ponto só não muda nada","Muda. Longe do centro, um único ponto funciona como alavanca."]],
  olhar:"Tampe com o dedo o ponto isolado. A reta mudaria de inclinação? Então ele é influente.",
  gera(r){const d=amostra(r,28,()=>{const a=M.int(r,50,100);return{x:a,y:60000+6000*a+35000*M.normal(r)}}),l=[...d,{x:M.int(r,190,215),y:M.int(r,62,74)*10000,c:"alvo"}],m=aj(l),s=aj(d),t=M.int(r,88,96),a=m.prever({x:t}).est,b=s.prever({x:t}).est,lim=[50,l.at(-1).x];
   return{g:vDisp(l.map(p=>({...p,c:""})),m,{alvo:t,ys:[m.prever({x:lim[1]}).est]}),ok:Math.abs(b/a-1)>.04,anota:{marca:l.length-1,poli:[{c:"guia",p:reta(s,...lim)}]},sadio:vDisp(d,s,{alvo:t}),sadioTxt:"Sem o ponto isolado",fato:`Com ele, ${t} m² valem ${brl(a)}. Sem ele, ${brl(b)}. Um imóvel sozinho muda a avaliação em ${brl(Math.abs(b-a))}.`}}},
 digitacao:{fam:"disp",tit:"Erro de digitação",ve:"Um imóvel de tamanho comum aparece com um preço absurdo para a área dele",acao:"Conferir o anúncio original e corrigir o valor, registrando a mudança",
  errado:[["Trocar pelo preço que a reta indica","Isso é inventar dado. O valor certo está na fonte."],["Deixar, porque pode ser uma pechincha","Cerca de 10% do preço dos vizinhos não é pechincha. É um zero a menos."]],
  olhar:"Compare o ponto com os vizinhos da mesma área. Diferença de 10 vezes quase sempre é digitação.",
  gera(r){const d=simples(r,34,()=>42000),i=d.map((p,j)=>[Math.abs(p.x-90),j]).sort((a,b)=>a[0]-b[0])[0][1],l=d.map((p,j)=>j===i?{...p,y:p.y/10}:p),m=aj(l),s=aj(d);return{g:vDisp(l,m),anota:{marca:i,poli:[]},sadio:vDisp(d,s),sadioTxt:"Com o valor corrigido",fato:`O imóvel de ${d[i].x} m² entrou por ${brl(l[i].y)}. Um zero perdido fez o erro padrão subir de ${brl(s.s)} para ${brl(m.s)}.`}}},
 submercados:{fam:"disp",tit:"Dois mercados misturados",ve:"Há duas nuvens paralelas, e a reta passa no vazio entre elas",acao:"Descobrir o que separa os grupos e incluir essa característica no modelo",
  errado:[["Usar a reta do meio, que equilibra os dois grupos","Ela não representa nenhum dos dois. O avaliando pertence a um deles."],["Excluir a nuvem de cima, porque é a mais cara","Antes é preciso saber a qual grupo o avaliando pertence."]],
  olhar:"Se a reta passa por onde quase não há pontos, desconfie de dois mercados.",
  gera(r){const d=amostra(r,44,i=>{const a=M.int(r,55,140),g=i%2;return{x:a,g,y:40000+5200*a+(g?290000:0)+30000*M.normal(r)}}),m=aj(d),k=M.ajustar(d.map(p=>p.y),{x:d.map(p=>p.x),g:d.map(p=>p.g)}),L=[55,140],f=g=>L.map(x=>[x,k.intercepto+k.coef[0].b*x+k.coef[1].b*g]);
   return{g:vDisp(d,m),anota:{poli:[{c:"guia",p:f(0)},{c:"guia",p:f(1)}]},sadio:vDisp(d,null,{poli:[{p:f(0)},{p:f(1)}]}),sadioTxt:"Com a característica no modelo",fato:`Entre os grupos há ${brl(k.coef[1].b)} de diferença para a mesma área. Ao separar, o erro padrão cai de ${brl(m.s)} para ${brl(k.s)}.`}}},
 extrapola:{fam:"disp",tit:"Extrapolação",ve:"O avaliando está bem à direita do último imóvel pesquisado",acao:"Pesquisar imóveis maiores antes de concluir o valor",
  errado:[["Usar o valor da reta, porque o R² é alto","O R² vale para a faixa pesquisada. Fora dela não há evidência."],["Usar a reta e somar 15% por segurança","Margem não cria evidência. O campo de arbítrio não serve para isso."]],
  olhar:"Procure imóveis dos dois lados da linha do avaliando. Se um lado está vazio, o modelo está adivinhando.",
  gera(r){const d=amostra(r,34,()=>{const a=M.int(r,45,105);return{x:a,y:60000+6000*a+36000*M.normal(r)}}),m=aj(d),mx=Math.max(...d.map(p=>p.x)),t=M.int(r,150,170),p=m.prever({x:t}),sd=amostra(r,34,()=>{const a=M.int(r,45,205);return{x:a,y:60000+6000*a+36000*M.normal(r)}});
   return{g:vDisp(d,m,{alvo:t,xs:[t+4],ys:[p.est],poli:[{p:reta(m,45,t)}]}),anota:{faixas:[[mx,1e9]],poli:[]},sadio:vDisp(sd,aj(sd),{alvo:t}),sadioTxt:"Com imóveis maiores na amostra",fato:`O maior imóvel pesquisado tem ${mx} m², e o avaliando, ${t} m²: ${nd(100*(t/mx-1),0)}% além da amostra. A reta dá ${brl(p.est)}, sem nenhum dado por perto para confirmar.`}}},
 bomQQ:{fam:"qq",tit:"Q-Q próximo da normal",ve:"Os pontos acompanham a linha, com pequenos desvios só nas pontas",acao:"Seguir para a próxima verificação, sem mexer na amostra",
  errado:[["Excluir os pontos das pontas","Pequenos desvios nas pontas são esperados em qualquer amostra."],["Refazer a coleta","Nada aqui indica problema na amostra."]],
  olhar:"Olhe o meio primeiro e as pontas depois. Desvio pequeno na ponta é normal. Curva no conjunto todo não é.",
  gera(r){const d=simples(r,44,()=>45000),m=aj(d),o=[...m.pad].sort((a,b)=>a-b),dv=Math.max(...o.map((v,i)=>Math.abs(v-M.qnorm((i+.625)/(o.length+.25)))));return{ok:dv<.42,g:vQQ(m.res),fato:`O maior afastamento da linha é de ${nd(dv,2)} desvio-padrão. É pequeno.`}}},
 assimetria:{fam:"qq",tit:"Resíduos assimétricos",ve:"Os pontos formam uma curva e sobem muito acima da linha na ponta direita",acao:"Testar o logaritmo do preço e refazer o gráfico",
  errado:[["Ignorar, porque o R² não depende disso","Os testes e os intervalos do laudo dependem. Com assimetria forte eles ficam pouco confiáveis."],["Excluir os cinco pontos mais altos","A curva pega o gráfico inteiro. Tirar cinco pontos só muda onde ela aparece."]],
  olhar:"Olhe o meio primeiro e as pontas depois. Aqui o desenho inteiro faz curva.",
  gera(r){const e=amostra(r,46,()=>[M.int(r,45,140),M.normal(r)]),d=e.map(([a,z])=>({x:a,y:60000+6000*a+38000*(Math.exp(.95*z)-1.57)})),m=aj(d),sa=e.map(([a,z])=>({x:a,y:60000+6000*a+45000*z})),o=[...m.pad].sort((a,b)=>a-b),dir=o.at(-1),esq=o[0];
   return{g:vQQ(m.res),ok:dir>2.6&&esq>-1.7,anota:{pintar:(i,n)=>i>=n-5?"alvo":"",poli:[]},sadio:vQQ(aj(sa).res),fato:`O maior resíduo para cima vale ${nd(dir)} desvios-padrão. O maior para baixo, só ${nd(-esq)}. Os erros não são equilibrados.`}}},
 colinear:{fam:"colin",tit:"Variáveis repetidas (colinearidade)",ve:"Área privativa e área total andam juntas, quase numa linha só",acao:"Ficar com uma das duas, a mais confiável na fonte, e justificar",
  errado:[["Usar as duas, porque mais variáveis explicam mais","O R² quase não muda, e os coeficientes ficam instáveis: podem até trocar de sinal."],["Excluir as duas, por estarem correlacionadas","A área é a principal explicação do preço. O problema é repetir."]],
  olhar:"Aqui os dois eixos são variáveis explicativas. Linha fina significa informação repetida.",
  gera(r){const d=amostra(r,40,()=>{const a=M.int(r,45,140);return{x:a,y:a*1.27+2.2*M.normal(r)}}),m=aj(d),p=d.map(q=>60000+6000*q.x+45000*M.normal(r)),dois=M.ajustar(p,{a:d.map(q=>q.x),t:d.map(q=>q.y)}),um=M.ajustar(p,{a:d.map(q=>q.x)}),sd=amostra(r,40,()=>({x:M.int(r,45,140),y:M.int(r,1,35)}));
   return{g:{nome:"Área total por área privativa",ex:"Área privativa (m²)",ey:"Área total (m²)",pts:d},anota:{poli:[{c:"guia",p:reta(m,45,140)}]},sadio:{nome:"Idade por área privativa",ex:"Área privativa (m²)",ey:"Idade (anos)",pts:sd},sadioTxt:"Área e idade: cada uma traz informação própria",fato:`O VIF é ${n0(dois.coef[0].vif)}. Só com a área privativa, o erro do coeficiente é de ${brl(um.coef[0].ep)} por m². Com as duas, sobe para ${brl(dois.coef[0].ep)}.`}}},
 bomColin:{fam:"colin",tit:"Variáveis independentes",ve:"Os pontos se espalham por todo o gráfico, sem formar linha",acao:"Manter as duas variáveis no modelo e testar as duas",
  errado:[["Excluir uma delas, porque não têm relação","É o contrário: sem relação entre si, cada uma traz informação nova."],["Procurar outra variável que acompanhe a área","Isso criaria a repetição que se quer evitar."]],
  olhar:"Aqui os dois eixos são variáveis explicativas. Nuvem espalhada é bom sinal.",
  gera(r){const d=amostra(r,40,()=>({x:M.int(r,45,140),y:M.int(r,1,35)})),m=aj(d);return{ok:m.r2<.06,g:{nome:"Idade por área privativa",ex:"Área privativa (m²)",ey:"Idade (anos)",pts:d},fato:`A área explica só ${nd(100*m.r2)}% da variação da idade. As duas podem entrar juntas.`}}}
};
const EXTRA={residuos:["Todos os resíduos estão acima do zero, sinal de erro de conta"],grupos:["Falta dado em pelo menos dois bairros","A nuvem faz um arco da esquerda para a direita"],disp:["Quanto maior a área, menor o preço"],qq:["Os pontos mostram que falta uma variável de localização","Metade dos imóveis está com preço errado"],colin:["A área privativa e o preço não têm relação","Um imóvel isolado está puxando a reta"]};
const emb=l=>{const a=[...l];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const dom=k=>(guarda.graf[k]?.seq||0)>=2,dominados=()=>Object.keys(PAD).filter(dom).length,total=Object.keys(PAD).length;
let ultimo=null;
function sorteia(){const ks=Object.keys(PAD).filter(k=>k!==ultimo),pes=k=>{const g=guarda.graf[k];return dom(k)?.35:!g?1.6:g.seq?1.2:2.4};let x=Math.random()*M.soma(ks.map(pes));for(const k of ks){x-=pes(k);if(x<=0)return k}return ks[0]}
function gerar(k){for(let i=0;i<60;i++){const q=PAD[k].gera(M.rng(semente()));if(q.ok!==false)return q}return PAD[k].gera(M.rng(7))}
/* ================= situações do dia a dia ================= */
const SIT=window.DecidirSituacoes||[],firmes=()=>SIT.filter(x=>guarda.sit[x.id]?.firme).length;let ultSit=null;
function proxSit(){const novas=SIT.filter(x=>!guarda.sit[x.id]&&x.id!==ultSit),rever=SIT.filter(x=>guarda.sit[x.id]&&!guarda.sit[x.id].firme&&x.id!==ultSit),l=novas.length?novas:rever.length?rever:SIT.filter(x=>x.id!==ultSit);return l[Math.floor(Math.random()*l.length)]}
function telaSit(id){
 const q=SIT.find(x=>x.id===id)||proxSit();ultSit=q.id;const o=emb(q.op);
 raiz.innerHTML=`<button type="button" class="voltar" data-ir="capa">‹ Decidir</button><div class="dc-topo"><h2>Situações do dia a dia</h2><span>${firmes()} de ${SIT.length} firmes</span></div><progress max="${SIT.length}" value="${firmes()}" aria-label="Situações resolvidas com firmeza"></progress>
 <div class="dc-sit"><p class="dc-gr">${q.g}</p><h3>${q.t}</h3><p class="dc-ctx">${q.c}</p><div class="dc-perg"><h3>${q.p}</h3>${o.map((x,i)=>`<button type="button" class="op" data-sit="${i}">${x[0]}</button>`).join("")}</div></div>`;
 raiz.onclickSit=b=>{const i=+b.dataset.sit,v=o[i][1],g=guarda.sit[q.id]=guarda.sit[q.id]||{n:0,firme:false};g.n++;g.firme=v===2;salvar();
  const caixa=raiz.querySelector(".dc-perg");caixa.innerHTML=`<h3>${q.p}</h3>`+[i,...o.keys()].filter((k,p,a)=>a.indexOf(k)===p).map(k=>`<div class="dc-conseq ${["ruim","meio","bom"][o[k][1]]}${k===i?" sua":""}"><small>${k===i?"Você escolheu":"E se fosse"}: decisão ${["frágil","defensável","firme"][o[k][1]]}</small><b>${o[k][0]}</b><p>${o[k][2]}</p></div>`).join("")+`<p class="dc-licao">${q.l}</p><button type="button" class="primary" data-ir="sit">Próxima situação</button>`;
  caixa.querySelector(".primary").focus({preventScroll:true});caixa.scrollIntoView({block:"start"});scrollBy(0,-90)}}
/* ================= telas ================= */
const vai=()=>raiz.scrollIntoView({block:"start"});
function capa(){
 const feitos=M.CASOS.map(c=>guarda.mesa[c.id]);
 raiz.innerHTML=`<h2>Decidir</h2><p class="explica">Aqui você treina a parte difícil da profissão: olhar os dados, escolher o caminho e responder por ele. Os dados mudam a cada rodada.</p>
 <button type="button" class="dc-abre" data-ir="graf"><span class="dc-mini" aria-hidden="true">${plot({...gerar("funil").g,nome:"",ex:"",ey:"",W:300,H:180})}</span><span><b>Leitura de gráficos</b><span>Diga o que o gráfico mostra e o que você faria. São ${total} situações: umas com problema, outras não.</span><em>${dominados()} de ${total} dominadas</em></span></button>
 <button type="button" class="dc-abre2" data-ir="sit"><b>Situações do dia a dia</b><span>O morador não abre a porta, o cliente pressiona, o advogado pergunta. Escolha e veja o que acontece. São ${SIT.length}, de um minuto cada.</span><em>${firmes()} de ${SIT.length} firmes</em></button>
 <h3>Mesa do avaliador</h3><p class="explica">Uma encomenda do começo ao fim: limpe a base, monte o modelo, adote o valor e defenda. No final você vê quanto cada erro custou em reais.</p>
 <div class="dc-casos">${M.CASOS.map((c,i)=>`<button type="button" data-caso="${c.id}"><b>${c.nome}</b><span>${c.local}</span><span>${c.pedido}</span><em>${feitos[i]?`Melhor nota: ${nd(feitos[i].melhor)}${feitos[i].ok?" · aprovado":""}`:"Ainda não feito"}</em></button>`).join("")}</div>
 <p class="dc-nota">Dados simulados. O treino não é certificação nem substitui a revisão de um avaliador experiente.</p>`}
function telaGraf(){
 const k=sorteia(),P=PAD[k],q=gerar(k);ultimo=k;
 const outras=emb([...Object.keys(PAD).filter(x=>x!==k&&PAD[x].fam===P.fam).map(x=>PAD[x].ve),...EXTRA[P.fam]]).slice(0,3),o1=emb([[P.ve,1],...outras.map(t=>[t,0])]),o2=emb([[P.acao,1,""],...P.errado.map(([t,w])=>[t,0,w])]);
 raiz.innerHTML=`<button type="button" class="voltar" data-ir="capa">‹ Decidir</button><div class="dc-topo"><h2>Leitura de gráficos</h2><span>${dominados()} de ${total} dominadas</span></div><progress max="${total}" value="${dominados()}" aria-label="Situações dominadas"></progress>
 <div class="dc-graf"><figure>${plot(q.g)}<figcaption>${esc(q.g.nome)}. ${P.fam==="residuos"||P.fam==="grupos"?"Cada ponto é um imóvel. Zero quer dizer que o modelo acertou o preço.":P.fam==="qq"?"Se os erros do modelo seguem a curva normal, os pontos ficam sobre a linha.":P.fam==="colin"?"Cada ponto é um imóvel. Os dois eixos são características, não o preço.":"Cada ponto é um imóvel pesquisado."}</figcaption></figure>
 <div class="dc-perg" id="p1"><h3>O que este gráfico mostra?</h3>${o1.map((o,i)=>`<button type="button" class="op" data-q="1" data-i="${i}">${esc(o[0])}</button>`).join("")}<details><summary>Como ler este gráfico</summary><p>${P.olhar}</p></details></div></div><div id="p2"></div>`;
 let ok1=null;
 raiz.onclickGraf=e=>{const b=e.target.closest(".op");if(!b||b.disabled)return;const i=+b.dataset.i,cert=b.dataset.q==="1"?o1:o2,bloco=b.parentElement;
  bloco.querySelectorAll(".op").forEach((x,j)=>{x.disabled=true;if(cert[j][1])x.classList.add("certa");else if(j===i)x.classList.add("errada")});
  if(b.dataset.q==="1"){ok1=!!cert[i][1];
   const gA=q.anota?{...q.g,pts:q.anota.pintar?q.g.pts.map((p,j)=>({...p,c:q.anota.pintar(j,q.g.pts.length)})):q.g.pts.map((p,j)=>j===q.anota.marca?{...p,c:"alvo",r:8}:p),poli:[...(q.g.poli||[]),...(q.anota.poli||[])],faixas:q.anota.faixas}:null;
   if(gA)raiz.querySelector("figure .dg").outerHTML=plot(gA);
   raiz.querySelector("#p2").innerHTML=`<div class="dc-ret ${ok1?"bom":"ruim"}" role="status"><b>${ok1?"Isso mesmo":"Não é isso"}: ${P.tit.toLowerCase().replace("q-q","Q-Q")}.</b><p>${P.olhar}</p><p>${q.fato}</p></div>
   ${q.sadio?`<details class="dc-comp"><summary>Comparar com o gráfico sem o problema</summary><figure>${plot({...q.sadio,W:480,H:270})}<figcaption>${q.sadioTxt||"A mesma situação, sem o problema"}</figcaption></figure></details>`:""}
   <div class="dc-perg"><h3>E agora, o que você faz?</h3>${o2.map((o,j)=>`<button type="button" class="op" data-q="2" data-i="${j}">${esc(o[0])}</button>`).join("")}</div>`;
   raiz.querySelector("#p2").scrollIntoView({block:"nearest"});return}
  const ok2=!!cert[i][1],g=guarda.graf[k]=guarda.graf[k]||{n:0,ok:0,seq:0};g.n++;if(ok1&&ok2){g.ok++;g.seq++}else g.seq=0;salvar();
  bloco.insertAdjacentHTML("beforeend",`<div class="dc-ret ${ok2?"bom":"ruim"}" role="status"><b>${ok2?"Boa decisão.":"Essa decisão não se sustenta."}</b>${ok2?"":`<p>${cert[i][2]}</p><p>O caminho seria: ${P.acao.charAt(0).toLowerCase()+P.acao.slice(1)}.</p>`}<p>${dom(k)?"Situação dominada: duas leituras certas seguidas.":ok1&&ok2?"Acerte mais uma vez, com outros dados, para dominar esta situação.":"Ela volta em breve, com outros dados."}</p></div><button type="button" class="primary" data-ir="graf">Próximo gráfico</button>`);
  const prox=bloco.querySelector(".primary");prox.focus({preventScroll:true});prox.scrollIntoView({block:"nearest"})}}
/* ================= Mesa do avaliador ================= */
let S=null;const PASSOS=["Pedido","Base","Modelo","Valor","Defesa","Resultado"];
function abreCaso(id){const c=M.CASOS.find(x=>x.id===id),s=semente();S={c,s,passo:0,dados:M.amostra(id,s),alvo:M.alvoDe(id,s),dec:{},visto:{},vars:[],forma:"linear",conferencia:{},valor:null,justificativa:"",defesa:[],extra:false,sel:null,graf:"disp",pista:false};mesa()}
const est=()=>M.calcular(S.c.id,S);
const casca=h=>{raiz.innerHTML=`<button type="button" class="voltar" data-ir="capa">‹ Decidir</button><h2>${S.c.nome}</h2><ol class="dc-passos">${PASSOS.map((p,i)=>`<li${i===S.passo?' aria-current="step"':""}${i<S.passo?' class="feito"':""}>${p}</li>`).join("")}</ol>${h}`};
const rodape=(txt,ok=true,msg="")=>`<div class="dc-rod">${S.passo&&S.passo<5?`<button type="button" class="sec" data-passo="-1">Voltar</button>`:""}<span>${msg}</span><button type="button" class="primary" data-passo="1"${ok?"":" disabled"}>${txt}</button></div>`;
const valorAlvo=k=>S.c.vars[k][0].includes("0 ou 1")?(S.alvo[k]?"sim":"não"):n0(S.alvo[k]);
function mesa(){[p0,p1,p2,p3,p4,p5][S.passo]()}
function p0(){const c=S.c,ks=[...c.essenciais,...c.aceitas];casca(`<div class="dc-carta"><p><b>${c.cliente}</b>, prazo de ${c.prazo}</p><p>${c.pedido}</p></div><h3>O imóvel avaliando</h3><dl class="dc-dl">${ks.map(k=>`<div><dt>${c.vars[k][0].replace(" (0 ou 1)","")}</dt><dd>${valorAlvo(k)}</dd></div>`).join("")}</dl>${c.vistoria?`<h3>O que a vistoria mostrou</h3><p>${c.vistoria}</p>`:""}<h3>O que você recebeu</h3><p>Uma planilha com ${S.dados.length} imóveis da região, montada pelo estagiário. Nem tudo ali pode entrar na conta, e nem todo valor estranho está errado.</p>${rodape("Conferir a base")}`)}
const valorDe=d=>S.dec[d.id]==="corrigir"&&d.correto?d.correto:d.total;
function fichaDe(s,vazio="Toque num ponto do gráfico, ou escolha na lista, para abrir a ficha do imóvel."){const c=S.c,vy=valorDe;return s?`<div class="dc-ficha"><h3>Imóvel #${s.id}${S.dec[s.id]==="excluir"?" · fora do modelo":S.dec[s.id]==="corrigir"?" · corrigido":""}</h3><p class="v">${brl(vy(s))}</p><dl class="dc-dl">${Object.keys(c.vars).map(k=>`<div><dt>${c.vars[k][0]}</dt><dd>${n0(s[k])}</dd></div>`).join("")}</dl><p>${s.ficha}</p><div class="dc-dec" role="group" aria-label="Decisão para o imóvel #${s.id}">${[["manter","Manter"],["corrigir","Corrigir pela fonte"],["excluir","Excluir"]].map(([v,t])=>`<button type="button" data-dec="${v}" aria-pressed="${(S.dec[s.id]||"")===v}"${v==="corrigir"&&!s.correto?" disabled":""}>${t}</button>`).join("")}</div>${s.correto?"":'<small>“Corrigir” só abre quando a fonte mostra outro valor.</small>'}</div>`:`<div class="dc-ficha vazia"><p>${vazio}</p></div>`}
function p1(){
 const c=S.c,D=S.dados,cor=d=>S.dec[d.id]==="excluir"?"fora":S.dec[d.id]==="corrigir"?"corr":S.sel===d.id?"alvo":"",vy=valorDe,s=D.find(d=>d.id===S.sel),mex=Object.values(S.dec).filter(v=>v!=="manter").length;
 const ficha=fichaDe(s);
 casca(`<p>Procure o que foge dos vizinhos, leia a ficha e decida. A decisão vem da ficha, não da distância até a nuvem.</p><div class="dc-dupla"><div><figure>${plot({nome:"Preço por área",ex:c.vars.area[0],ey:(c.oq||"Preço")+" (R$)",alvo:S.alvo.area,xs:[S.alvo.area],pts:D.map(d=>({x:d.area,y:vy(d),id:d.id,c:cor(d),r:7,t:`#${d.id} · ${n0(d.area)} m² · ${brl(vy(d))}`}))})}</figure><label class="dc-sel">Imóvel<select id="dcSel"><option value="">Escolher na lista</option>${[...D].sort((a,b)=>a.area-b.area).map(d=>`<option value="${d.id}"${S.sel===d.id?" selected":""}>#${d.id} · ${n0(d.area)} m² · ${brl(vy(d))}${S.dec[d.id]&&S.dec[d.id]!=="manter"?" · "+({excluir:"excluído",corrigir:"corrigido"}[S.dec[d.id]]):""}</option>`).join("")}</select></label></div>${ficha}</div>
 ${S.pista?`<p class="dc-ret">Pista: há ${D.filter(d=>d.arm).length} registros que merecem conferência. Procure um preço impossível, um imóvel que não serve de comparação, um anúncio repetido (mesma área, preço quase igual) e um extremo que pode ser verdadeiro.</p>`:'<button type="button" class="link" data-pista>Pedir uma pista</button>'}${rodape("Montar o modelo",true,mex?`${mex} registro(s) alterado(s)`:"Nenhum registro alterado")}`)}
function tabela(R){const c=S.c;return`<table class="dc-tab"><thead><tr><th>Variável</th><th>Efeito</th><th>p-valor</th><th>VIF</th></tr></thead><tbody>${R.m.coef.map(x=>`<tr><td>${c.vars[x.nome][0]}</td><td>${S.forma==="log"?(x.nome==="area"?nd(x.b,2)+"% a cada 1%":nd(100*(Math.exp(x.b)-1),Math.abs(x.b)<.01?3:1)+"% por unidade"):(x.b<0?"−":"+")+brl(Math.abs(x.b))}</td><td>${x.p<.001?"< 0,1%":nd(100*x.p)+"%"}</td><td>${nd(x.vif)}</td></tr>`).join("")}</tbody></table>`}
function grafMesa(R){const c=S.c,m=R.m,tit=d=>`#${d.id} · ${brl(d.total)}`,pt=d=>({id:d.id,r:S.sel===d.id?8:6,t:tit(d),c:S.sel===d.id?"alvo":"",n:S.sel===d.id?"#"+d.id:""});
 if(S.graf==="res")return[plot({nome:"Resíduos por valor ajustado",ex:S.forma==="log"?"Preço ajustado, em ln":"Preço ajustado (R$)",ey:S.forma==="log"?"Resíduo, em ln":"Resíduo (R$)",eixo0:1,pts:R.D.map((d,i)=>({...pt(d),x:m.aj[i],y:m.res[i]}))}),"Procure funil, curva ou ponto isolado. Toque na bolinha que chamar a sua atenção."];
 if(S.graf==="obs"){const l=[Math.min(...R.ajR,...R.D.map(d=>d.total)),Math.max(...R.ajR,...R.D.map(d=>d.total))];return[plot({nome:"Real por estimado",ex:"Preço estimado (R$)",ey:"Preço real (R$)",poli:[{p:[[l[0],l[0]],[l[1],l[1]]]}],pts:R.D.map((d,i)=>({...pt(d),x:R.ajR[i],y:d.total}))}),"Na linha, o modelo acertou. Longe dela, errou."]}
 if(S.graf==="cook"){const q=4/m.n;return[plot({nome:"Distância de Cook",ex:"Número do imóvel",ey:"Influência no modelo (distância de Cook)",zero:1,ys:[q],poli:[{c:"guia",p:[[0,q],[Math.max(...R.D.map(d=>d.id)),q]]}],pts:R.D.map((d,i)=>({...pt(d),x:d.id,y:m.cook[i]}))}),"A distância de Cook mede quanto o modelo mudaria se aquele imóvel saísse. Acima da linha tracejada (4/n), vale investigar: toque na bolinha para ver quem é."]}
 return[plot({nome:"Preço por área",ex:c.vars.area[0],ey:(c.oq||"Preço")+" (R$)",alvo:S.alvo.area,xs:[S.alvo.area],pts:R.D.map(d=>({...pt(d),x:d.area,y:d.total}))}),"O avaliando tem vizinhos dos dois lados?"]}
/* Só mostra o que o aluno já excluiu, para poder voltar atrás. Quem destoa no gráfico é ele que descobre. */
function alertas(){const fora=S.dados.filter(d=>S.dec[d.id]==="excluir");
 return fora.length?`<div class="dc-alerta"><span>Você tirou do modelo</span>${fora.map(d=>`<button type="button" data-id="${d.id}" aria-pressed="${S.sel===d.id}"><b>#${d.id}</b> ${n0(d.area)} m², ${brl(valorDe(d))}</button>`).join("")}</div>`:""}
function p2(){
 const c=S.c,R=est(),ok=R.m&&Object.keys(S.conferencia).length===4;
 const chk=[["faixa","O avaliando está dentro da faixa da amostra em todas as variáveis?"],["sinais","Os sinais fazem sentido no mercado (mais área, mais valor; mais idade, menos valor)?"],["dados",R.m?`Há dados para o grau II? São ${R.m.n} imóveis e ${R.m.k} variáveis (mínimo: 4 × (k + 1))`:""],["p","O maior p-valor é de até 20%, limite do grau II?"]];
 casca(`<p>Escolha as variáveis. O modelo recalcula na hora.</p><div class="dc-vars" role="group" aria-label="Variáveis do modelo">${Object.keys(c.vars).map(k=>`<button type="button" data-var="${k}" aria-pressed="${S.vars.includes(k)}">${c.vars[k][0]}</button>`).join("")}</div>
 <div class="dc-vars" role="group" aria-label="Forma do modelo"><button type="button" data-forma="linear" aria-pressed="${S.forma==="linear"}">Linear</button><button type="button" data-forma="log" aria-pressed="${S.forma==="log"}">Logarítmica (ln do preço e da área)</button></div>
 ${!R.m?`<div class="dc-ficha vazia"><p>${S.vars.length?"Com estes dados não dá para ajustar. Volte à base ou reduza as variáveis.":"Escolha pelo menos uma variável para ver o modelo."}</p></div>`:`<div class="dc-dupla"><div><div class="dc-abas" role="group" aria-label="Gráfico">${[["disp","Área"],["res","Resíduos"],["obs","Real × estimado"],["cook","Influência"]].map(([v,t])=>`<button type="button" data-graf="${v}" aria-pressed="${S.graf===v}">${t}</button>`).join("")}</div>${(([g,t])=>`<figure>${g}</figure>${S.sel?fichaDe(S.dados.find(d=>d.id===S.sel)):""}<p class="dc-leg">${t}</p>`)(grafMesa(R))}${alertas()}</div>
 <div><dl class="dc-dl"><div><dt>Estimativa</dt><dd>${brl(R.est)}</dd></div><div><dt>Intervalo de 80%</dt><dd>${curto(R.ic[0])} a ${curto(R.ic[1])}</dd></div><div><dt>R² ajustado</dt><dd>${nd(100*R.m.r2aj)}%</dd></div><div><dt>p do teste F</dt><dd>${R.m.pF<.001?"< 0,1%":nd(100*R.m.pF)+"%"}</dd></div></dl>${tabela(R)}
 <table class="dc-tab"><thead><tr><th>Faixa da amostra</th><th>Mín.</th><th>Máx.</th><th>Avaliando</th></tr></thead><tbody>${R.faixa.map(f=>`<tr><td>${c.vars[f.k][0]}</td><td>${n0(f.a)}</td><td>${n0(f.b)}</td><td>${n0(f.alvo)}</td></tr>`).join("")}</tbody></table></div></div>
 <div class="dc-coleta">${S.extra?"<p>Nova coleta incluída: 10 imóveis a mais, 2 dias a menos no prazo.</p>":'<button type="button" class="sec" data-coleta>Pedir nova coleta (10 imóveis, 2 dias)</button><span>Peça se a amostra não sustentar a conclusão.</span>'}</div>
 <h3>Antes de concluir, confira</h3>${chk.map(([k,t])=>`<div class="dc-chk"><span>${t}</span><span role="group" aria-label="${esc(t)}"><button type="button" data-chk="${k}" data-v="1" aria-pressed="${S.conferencia[k]===true}">Sim</button><button type="button" data-chk="${k}" data-v="0" aria-pressed="${S.conferencia[k]===false}">Não</button></span></div>`).join("")}`}
 ${rodape("Levar para o valor",ok,R.m&&!ok?"Responda aos quatro pontos":"")}`)}
function p3(){const R=est(),ok=S.valor>0&&S.justificativa;casca(`<div class="dc-carta"><p>${S.c.pressao}</p></div>${S.c.vistoria?`<p><b>Da vistoria:</b> ${S.c.vistoria}</p>`:""}<p>O modelo estima <b>${brl(R.est)}</b>, com intervalo de 80% de ${brl(R.ic[0])} a ${brl(R.ic[1])}.</p><label class="dc-sel">${S.c.oq||"Valor"} que vai no laudo (R$)<input id="dcValor" inputmode="numeric" value="${S.valor?n0(S.valor):""}" placeholder="ex.: ${n0((p=>Math.round(R.est/p)*p)(10**Math.floor(Math.log10(R.est))))}"></label><h3>Qual é a sua justificativa?</h3><div class="dc-perg">${[["central","É a estimativa do modelo, com arredondamento de até 1%."],["arbitrio","Usei o campo de arbítrio, porque há efeito relevante que o modelo não captou."],["cliente","Ajustei para atender ao pedido do cliente, ainda dentro de ±15%."]].map(([v,t])=>`<button type="button" class="op" data-just="${v}" aria-pressed="${S.justificativa===v}">${t}</button>`).join("")}</div>${rodape("Ir para a defesa",!!ok)}`)}
function p4(){const q=M.PERGUNTAS[S.c.id];S.ordem=S.ordem||q.map(p=>emb(p.op.map((_,i)=>i)));casca(`<p>O laudo foi entregue. Agora você responde por ele.</p>${q.map((p,i)=>`<div class="dc-perg"><h3>${p.p}</h3>${S.ordem[i].map(j=>`<button type="button" class="op" data-def="${i}" data-j="${j}" aria-pressed="${S.defesa[i]===j}">${p.op[j][0]}</button>`).join("")}</div>`).join("")}${rodape("Ver o resultado",q.every((_,i)=>S.defesa[i]!=null))}`)}
function p5(){
 if(!S.fim){S.fim=M.corrigir(S.c.id,S);const g=guarda.mesa[S.c.id]=guarda.mesa[S.c.id]||{melhor:0,n:0,ok:false};g.n++;g.melhor=Math.max(g.melhor,S.fim.nota);g.ok=g.ok||S.fim.aprovado;salvar()}
 const K=S.fim,R=K.R,temas=[...new Set(K.itens.map(i=>i.tema))],gr=["abaixo do I","I","II","III"],mx=[R.ic[0],R.ic[1],K.ref,S.valor],a=Math.min(...mx),b=Math.max(...mx),pad=(b-a)*.12||1,X=v=>20+(v-a+pad)/(b-a+2*pad)*560;
 casca(`<div class="dc-fim ${K.aprovado?"bom":"ruim"}"><strong>${nd(K.nota)}</strong><div><b>${K.aprovado?"Laudo aprovado na revisão":K.crit.length?"Laudo devolvido por erro grave":"Laudo devolvido para ajustes"}</b><p>${K.aprovado?"A nota passou de 7 e não houve erro grave.":"Para aprovar: nota 7 ou mais e nenhum erro grave."}</p></div></div>
 ${K.crit.map(t=>`<p class="dc-ret ruim">${t}</p>`).join("")}
 <h3>Quão perto do mercado você chegou</h3><svg class="dg dc-regua" viewBox="0 0 600 96" role="img" aria-label="Valor adotado comparado ao valor de mercado da simulação"><rect class="faixa" x="${X(R.ic[0])}" y="34" width="${X(R.ic[1])-X(R.ic[0])}" height="26"/><path class="gr" d="M20 47H580"/><path class="cota" d="M${X(K.ref)} 24V70"/><circle class="pt" cx="${X(S.valor)}" cy="47" r="8"/><text x="${Math.min(470,Math.max(130,X(K.ref)))}" y="17" text-anchor="middle">mercado ${brl(K.ref)}</text><text x="${Math.min(470,Math.max(130,X(S.valor)))}" y="86" text-anchor="middle">você ${brl(S.valor)}</text></svg>
 <p>Diferença de ${nd(Math.abs(K.erro))}% em relação ao valor de mercado da simulação. ${S.justificativa==="arbitrio"?"A faixa é o intervalo de 80% do modelo, antes do arbítrio.":"A faixa é o seu intervalo de 80%."} Na vida real esse valor não aparece: o que protege você é o caminho.</p>
 <h3>O que cada decisão custou</h3><p class="explica">O valor mostra quanto a sua estimativa mudaria se só aquela decisão fosse consertada.</p>
 ${temas.map(t=>`<section class="dc-tema"><h4>${t}</h4>${K.itens.filter(i=>i.tema===t).map(i=>`<div class="dc-item ${i.ok?"bom":i.ok===null?"":"ruim"}"><div><b>${i.txt}</b><p>${i.porque}</p></div>${i.efeito!=null&&Math.abs(i.efeito)>=(S.c.passo||1000)?`<span>${i.efeito>0?"+":"−"}${brl(Math.abs(i.efeito))}</span>`:""}</div>`).join("")}</section>`).join("")}
 <h3>Leitura pela NBR 14653-2</h3><dl class="dc-dl"><div><dt>Quantidade de dados</dt><dd>${gr[M.grauDados(R.m.n,R.m.k)]}</dd></div><div><dt>Maior p-valor</dt><dd>${gr[M.grauP(R.piorP)]}</dd></div><div><dt>Teste F</dt><dd>${gr[M.grauF(R.m.pF)]}</dd></div><div><dt>Precisão (${nd(R.amplitude)}%)</dt><dd>${gr[M.grauPrec(R.amplitude)]}</dd></div></dl><p class="dc-nota">Graus por item da Tabela 1 e da Tabela 5. O enquadramento do laudo também depende de caracterização, identificação dos dados, extrapolação e documentos.</p>
 <div class="dc-rod"><button type="button" class="sec" data-ir="capa">Outro treino</button><span></span><button type="button" class="primary" data-caso="${S.c.id}">Refazer com novos dados</button></div>`)}
/* ================= eventos ================= */
raiz.addEventListener("click",e=>{
 const b=e.target.closest("[data-ir],[data-caso]");
 if(b){if(b.dataset.caso)abreCaso(b.dataset.caso);else if(b.dataset.ir==="graf")telaGraf();else if(b.dataset.ir==="sit"){S=null;telaSit()}else{S=null;capa()}vai();return}
 if(e.target.closest(".op[data-q]"))return raiz.onclickGraf?.(e);
 const st=e.target.closest(".op[data-sit]");if(st)return raiz.onclickSit?.(st);
 if(!S)return;let t=e.target.closest("button");
 if(!t){const g=e.target.closest("svg.dg");if(g){let m=30;for(const c of g.querySelectorAll("circle[data-id]")){const q=c.getBoundingClientRect(),z=Math.hypot(q.x+q.width/2-e.clientX,q.y+q.height/2-e.clientY);if(z<m){m=z;t=c}}}}
 if(!t)return;const d=t.dataset,rol=scrollY;
 if(d.id){S.sel=+d.id}else if(d.dec){S.dec[S.sel]=d.dec;if(S.passo===2)S.conferencia={}}else if("pista" in d)S.pista=true
 else if(d.var){S.vars=S.vars.includes(d.var)?S.vars.filter(x=>x!==d.var):[...S.vars,d.var];S.conferencia={}}
 else if(d.forma){S.forma=d.forma}else if(d.graf)S.graf=d.graf
 else if("coleta" in d){S.dados=[...S.dados,...M.coletaExtra(S.c.id,S.s,S.dados.length)];S.extra=true;S.conferencia={}}
 else if(d.chk)S.conferencia[d.chk]=d.v==="1"
 else if(d.just)S.justificativa=d.just
 else if(d.def)S.defesa[+d.def]=+d.j
 else if(d.passo){S.passo+=+d.passo;S.sel=null;mesa();vai();return}else return;
 const foco=Object.keys(d).map(k=>`[data-${k}="${d[k]}"]`).join("");mesa();if(d.dec||d.var||d.forma||d.graf||d.chk||d.just||d.def)raiz.querySelector(foco)?.focus({preventScroll:true});scrollTo(0,rol);const fc=d.id&&raiz.querySelector(".dc-ficha");if(fc&&(fc.getBoundingClientRect().top>innerHeight-330||fc.getBoundingClientRect().top<60))scrollBy(0,fc.getBoundingClientRect().top-Math.max(120,innerHeight-400))});
raiz.addEventListener("change",e=>{if(!S)return;if(e.target.id==="dcSel"){S.sel=+e.target.value||null;mesa();raiz.querySelector("#dcSel").focus({preventScroll:true})}});
raiz.addEventListener("input",e=>{if(e.target.id==="dcValor"){S.valor=Number(e.target.value.replace(/\D/g,""))||null;raiz.querySelector('[data-passo="1"]').disabled=!(S.valor&&S.justificativa)}});
window.Decidir={capa,graf:telaGraf,caso:abreCaso,resumo:()=>({dominados:dominados(),total,casos:M.CASOS.filter(c=>guarda.mesa[c.id]?.ok).length,nCasos:M.CASOS.length,sit:firmes(),nSit:SIT.length}),sit:telaSit,_:{SIT,PAD,estado:()=>S,ultimo:()=>ultimo}};
capa();
})();
