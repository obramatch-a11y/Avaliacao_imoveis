/* Sugestor de modelos: testa combinações de variáveis e formas e mede o erro em imóveis que o modelo não viu.
   Só contas, sem tela. Roda no navegador. As sugestões finais são refeitas depois no motor do servidor. */
(function(raiz,fab){const x=fab(typeof require!=="undefined"&&typeof module!=="undefined"?require("./codigos-alocados.js"):raiz.IE.escala);if(typeof module!=="undefined"&&module.exports)module.exports=x;else raiz.Sugestor=x})(typeof window!=="undefined"?window:globalThis,function(ESC){
"use strict";
const T={nenhuma:x=>x,ln:x=>x>0?Math.log(x):null,raiz:x=>x>=0?Math.sqrt(x):null,inversa:x=>x!==0?1/x:null,quadrado:x=>x*x};
const INV={nenhuma:y=>y,ln:Math.exp,raiz:y=>y>=0?y*y:null,inversa:y=>y>0?1/y:null,quadrado:y=>y>=0?Math.sqrt(y):null};
const FY=["nenhuma","ln","raiz","inversa"],FX=["nenhuma","ln","raiz","inversa"],MULT={I:3,II:4,III:6},PMAX={I:.3,II:.2,III:.1},COBERTURA=.85,CORR=.8;
/* sentido que o mercado costuma mostrar no preço; só pesa na escolha, nunca apaga a variável */
const SENTIDO={idade:-1,vagas:1,suites:1,banheiros:1,elevador:1,piscina:1,varanda:1,vista_mar:1,padrao:1,conservacao:1,churrasqueira:1,portaria_24h:1};
const med=v=>{const s=[...v].sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
function numero(v){if(v===true)return 1;if(v===false)return 0;if(v==null||v==="")return null;const n=Number(v);return Number.isFinite(n)?n:null}
const campo=v=>v.campo||v.tecnico||v.nome;
function bruto(r,v){if(v.tipo==="derivada"){const d=v.derivada||{},a=numero(r[d.a]),b=numero(r[d.b]);if(a==null||b==null)return null;return d.op==="+"?a+b:d.op==="-"?a-b:d.op==="*"?a*b:b?a/b:null}const x=r[campo(v)];return x===""||x===undefined?null:x}
const temMapa=v=>!!v.mapa&&Object.keys(v.mapa).length>0;
/* ---------- quem pode entrar ---------- */
/* regras: {nome:"sempre"|"nunca"}. Devolve candidatas, motivos de quem ficou de fora e a base comum de imóveis. */
function preparar(regs,variaveis,regras={}){
 const dep=variaveis.find(v=>v.papel==="dependente");if(!dep)throw Error("Escolha a variável de preço em Variáveis.");
 const base=regs.filter(r=>numero(bruto(r,dep))>0),fora=[];let C=[];
 if(base.length<8)throw Error("São necessários pelo menos 8 imóveis com preço e área para procurar modelos.");
 for(const v of variaveis){if(v===dep||["valor_total","valor_unitario"].includes(campo(v))||campo(v)===campo(dep))continue;
  const x=base.map(r=>bruto(r,v)),cheios=x.filter(q=>q!=null).length,sempre=regras[v.nome]==="sempre",sai=(motivo,tipo)=>fora.push({nome:v.nome,campo:campo(v),motivo,tipo,cheios,total:base.length});
  if(regras[v.nome]==="nunca"){sai("você pediu para não usar","nunca");continue}
  if(v.tipo==="derivada"&&[(v.derivada||{}).a,(v.derivada||{}).b].some(k=>["valor_total","valor_unitario"].includes(k))){sai("usa o próprio preço na conta","preco");continue}
  if(!cheios){sai("sem nenhum dado","vazia");continue}
  let tipo="num",val;
  if(temMapa(v)&&["ordinal","proxy"].includes(v.tipo))val=x.map(q=>q==null?null:numero(v.mapa[String(q)]));
  else if(["nominal","ordinal"].includes(v.tipo)||x.every(q=>q==null||numero(q)==null)){tipo="texto";val=x.map(q=>q==null?null:String(q))}
  else val=x.map(numero);
  const uso=val.filter(q=>q!=null),cont=new Map;uso.forEach(q=>cont.set(q,(cont.get(q)||0)+1));
  if(cont.size<2){sai("igual em todos os imóveis","constante");continue}
  if(cont.size===2&&Math.min(...cont.values())<3){sai(`só ${Math.min(...cont.values())} imóvel(is) em uma das opções`,"rara");continue}
  if(uso.length<COBERTURA*base.length&&!sempre){sai(`preenchida em ${uso.length} de ${base.length}`,"faltando");continue}
  if(tipo==="texto"&&cont.size===2){const ref=[...cont].sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1))[0][0];tipo="dois";val=val.map(q=>q==null?null:q===ref?0:1)}
  C.push({v,nome:v.nome,campo:campo(v),tipo,val,sempre,cheios:uso.length,cats:tipo==="texto"?cont.size:0})}
 /* base comum: tira a variável com mais buracos até sobrar pelo menos 80% dos imóveis */
 const completos=l=>base.map((_,i)=>i).filter(i=>l.every(c=>c.val[i]!=null));let I=completos(C);
 while(I.length<.8*base.length){const l=C.filter(c=>!c.sempre).sort((a,b)=>a.cheios-b.cheios);if(!l.length||l[0].cheios===base.length)break;const s=l[0];C=C.filter(c=>c!==s);fora.push({nome:s.nome,campo:s.campo,motivo:`preenchida em ${s.cheios} de ${base.length}`,tipo:"faltando",cheios:s.cheios,total:base.length});I=completos(C)}
 const y=I.map(i=>numero(bruto(base[i],dep)));
 C=C.map(c=>({...c,val:I.map(i=>c.val[i])})).filter(c=>{const s=new Set(c.val);if(s.size>1)return true;fora.push({nome:c.nome,campo:c.campo,motivo:"igual em todos os imóveis",tipo:"constante"});return false});
 for(const c of C)c.formas=c.tipo==="texto"?[3,4,5].filter(g=>g<c.cats||g===3&&c.cats===3).map(String):c.tipo==="num"&&["continua","derivada","geografica","proxy"].includes(c.v.tipo)&&new Set(c.val).size>4?FX.filter(f=>c.val.every(x=>T[f](x)!=null)):[c.tipo==="num"&&c.val.every(x=>(T[c.v.transformacao]||T.nenhuma)(x)!=null)?c.v.transformacao||"nenhuma":"nenhuma"];
 return{dep,y,C,fora,ids:I.map(i=>base[i].id),semDado:base.filter((_,i)=>!I.includes(i)).map(r=>r.id),total:regs.length}}
/* código por faixa de preço mediano, calculado só com os imóveis indicados */
function codigos(val,y,g,idx){const c=ESC.categorias(idx.map(i=>({cat:val[i],y:y[i]})));return ESC.sugerir(c,+g)}
function coluna(c,f,y,treino){if(c.tipo!=="texto")return c.val.map(T[f]);const m=codigos(c.val,y,f,treino),meio=med(Object.values(m));return c.val.map(q=>m[q]??meio)}
/* ---------- mínimos quadrados ---------- */
function resolve(A,b){const n=b.length,L=A.map(r=>r.slice()),inv=Array.from({length:n},(_,i)=>{const r=new Array(n).fill(0);r[i]=1;return r}),x=b.slice();
 for(let i=0;i<n;i++){let p=i;for(let j=i+1;j<n;j++)if(Math.abs(L[j][i])>Math.abs(L[p][i]))p=j;if(Math.abs(L[p][i])<1e-9)return null;[L[i],L[p]]=[L[p],L[i]];[inv[i],inv[p]]=[inv[p],inv[i]];[x[i],x[p]]=[x[p],x[i]];
  const d=L[i][i];for(let k=0;k<n;k++){L[i][k]/=d;inv[i][k]/=d}x[i]/=d;for(let j=0;j<n;j++)if(j!==i&&L[j][i]){const q=L[j][i];for(let k=0;k<n;k++){L[j][k]-=q*L[i][k];inv[j][k]-=q*inv[i][k]}x[j]-=q*x[i]}}return{x,inv}}
/* colunas padronizadas: a matriz vira a de correlações e o limite de singularidade fica comparável */
function padrao(v){const n=v.length,m=v.reduce((a,b)=>a+b,0)/n,s=Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0));return s>1e-12?{z:v.map(q=>(q-m)/s),m,s}:null}
const dot=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=a[i]*b[i];return s};
function lgama(z){const c=[76.18009172947146,-86.50532032941677,24.01409824083091,-1.231739572450155,.001208650973866179,-.000005395239384953];let x=z,t=z+5.5;t-=(z+.5)*Math.log(t);let s=1.000000000190015;for(const q of c)s+=q/++x;return-t+Math.log(2.5066282746310005*s/z)}
function beta(a,b,x){if(x<=0)return 0;if(x>=1)return 1;const f=Math.exp(lgama(a+b)-lgama(a)-lgama(b)+a*Math.log(x)+b*Math.log(1-x)),cf=(a,b,x)=>{let c=1,d=1-(a+b)*x/(a+1);d=1/(Math.abs(d)<1e-30?1e-30:d);let h=d;for(let m=1;m<200;m++){let q=m*(b-m)*x/((a+2*m-1)*(a+2*m));d=1+q*d;c=1+q/c;d=1/(d||1e-30);h*=d*c;q=-(a+m)*(a+b+m)*x/((a+2*m)*(a+2*m+1));d=1+q*d;c=1+q/c;d=1/(d||1e-30);const e=d*c;h*=e;if(Math.abs(e-1)<1e-12)break}return h};return x<(a+1)/(a+b+2)?f*cf(a,b,x)/a:1-f*cf(b,a,1-x)/b}
const pT=(t,gl)=>beta(gl/2,.5,gl/(gl+t*t));
/* erro em imóveis não vistos: 5 partes, 3 sorteios fixos; os códigos são refeitos em cada parte */
function sorteios(n,rep=3,k=5){const l=[];let s=20261227;const rnd=()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296};for(let r=0;r<rep;r++){const o=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[o[i],o[j]]=[o[j],o[i]]}for(let q=0;q<Math.min(k,n);q++)l.push(new Set(o.filter((_,i)=>i%k===q)))}return l}
function validar(B,m,S){const n=B.y.length,yy=B.y.map(T[m.fy]),soma=new Array(n).fill(0),vez=new Array(n).fill(0);let e=0,pc=0,t=0;
 for(const teste of S){const tr=[];for(let i=0;i<n;i++)if(!teste.has(i))tr.push(i);
  const X=m.xs.map(({c,f})=>coluna(c,f,B.y,tr)),P=X.map(x=>padrao(tr.map(i=>x[i])));if(P.some(p=>!p))return null;const Y=tr.map(i=>yy[i]),my=Y.reduce((a,b)=>a+b,0)/Y.length,r=resolve(P.map(a=>P.map(b=>dot(a.z,b.z))),P.map(a=>dot(a.z,Y)));if(!r)return null;
  for(const i of teste){let q=my;P.forEach((p,j)=>q+=r.x[j]*(X[j][i]-p.m)/p.s);const v=INV[m.fy](q),o=B.y[i];const razao=v>0?Math.max(.05,Math.min(20,v/o)):.05;e+=Math.abs(Math.log(razao));pc+=Math.abs(razao-1);t++;soma[i]+=razao*o;vez[i]++}}
 return{erro:e/t,erroPct:100*pc/t,previsto:soma.map((s,i)=>s/vez[i])}}
function ajuste(B,m,cols){const n=B.y.length,X=cols||m.xs.map(({c,f})=>coluna(c,f,B.y,[...Array(n).keys()])),P=X.map(padrao);if(P.some(p=>!p))return null;const Y=padrao(B.y.map(T[m.fy])),k=P.length,r=resolve(P.map(a=>P.map(b=>dot(a.z,b.z))),P.map(a=>dot(a.z,Y.z)));if(!r)return null;
 const rss=Math.max(1e-12,1-P.reduce((s,p,j)=>s+r.x[j]*dot(p.z,Y.z),0)),gl=n-k-1;if(gl<1)return null;const s2=rss/gl;return{r2aj:1-s2*(n-1),p:r.x.map((b,j)=>pT(b/Math.sqrt(s2*r.inv[j][j]),gl)),sinal:r.x.map(Math.sign)}}
/* ---------- procura ---------- */
const chave=m=>m.xs.map(x=>x.c.nome).sort().join("|");
function* procurar(B,op={}){const n=B.y.length,meta=op.meta||"II",fixas=B.C.filter(c=>c.sempre),S=sorteios(n),todos=[...Array(n).keys()];
 let kmax=Math.max(1,Math.min(6,Math.floor(n/MULT[meta])-1));kmax=Math.max(kmax,fixas.length);let testados=0;const achados=[];
 const col=new Map;for(const c of B.C)for(const f of c.formas)col.set(c.nome+"\n"+f,padrao(coluna(c,f,B.y,todos)));
 for(const fy of op.formasPreco||FY){const Y=padrao(B.y.map(T[fy])),R=new Map,cache=new Map,z=(c,f)=>col.get(c.nome+"\n"+f),cy=(c,f)=>{const k=c.nome+"\n"+f;if(!R.has(k))R.set(k,dot(z(c,f).z,Y.z));return R.get(k)},cc=(a,fa,b,fb)=>{const k=a.nome+"\n"+fa+"\n"+b.nome+"\n"+fb;if(!cache.has(k)){const v=dot(z(a,fa).z,z(b,fb).z);cache.set(k,v);cache.set(b.nome+"\n"+fb+"\n"+a.nome+"\n"+fa,v)}return cache.get(k)};
  /* critério: AIC corrigido; cada grau a mais nos códigos também paga, porque foi escolhido olhando o preço */
  const nota=xs=>{testados++;const A=xs.map(a=>xs.map(b=>a===b?1:cc(a.c,a.f,b.c,b.f)));for(let i=0;i<xs.length;i++)for(let j=0;j<i;j++)if(Math.abs(A[i][j])>=CORR)return Infinity;const b=xs.map(a=>cy(a.c,a.f)),r=resolve(A,b);if(!r)return Infinity;const rss=Math.max(1e-9,1-dot(r.x,b)),k=2+xs.reduce((s,x)=>s+(x.c.tipo==="texto"?+x.f-1:1),0);return n-k-1>0?n*Math.log(rss)+2*k+2*k*(k+1)/(n-k-1):Infinity};
  const refina=xs=>{let m=nota(xs);for(let v=0;v<2;v++)for(let i=0;i<xs.length;i++)for(const f of xs[i].c.formas){if(f===xs[i].f)continue;const t=xs.slice();t[i]={c:xs[i].c,f};const q=nota(t);if(q<m-1e-9){m=q;xs=t}}return{xs,nota:m}};
  const inicio=c=>c.formas.reduce((a,f)=>Math.abs(cy(c,f))>Math.abs(cy(c,a))?f:a,c.formas[0]);
  let livres=B.C.filter(c=>!c.sempre).sort((a,b)=>Math.abs(cy(b,inicio(b)))-Math.abs(cy(a,inicio(a)))).slice(0,14);
  const lista=[],fix=fixas.map(c=>({c,f:inicio(c)})),anda=(i,xs)=>{if(xs.length){const q=nota(xs);if(q<Infinity)lista.push({xs,nota:q})}if(xs.length>=kmax)return;for(let j=i;j<livres.length;j++)anda(j+1,xs.concat({c:livres[j],f:inicio(livres[j])}))};
  anda(0,fix);lista.sort((a,b)=>a.nota-b.nota);
  const vistos=new Set,melhores=lista.slice(0,40).map(l=>refina(l.xs));
  /* garante também o melhor de cada tamanho, para haver opção simples */
  for(let k=1;k<=kmax;k++){const l=lista.find(x=>x.xs.length===k);if(l)melhores.push(refina(l.xs))}
  for(const m of melhores.sort((a,b)=>a.nota-b.nota)){const q=m.xs.map(x=>x.c.nome).sort().join("|");if(vistos.has(q)||vistos.size>=24)continue;vistos.add(q);const M={fy,xs:m.xs},a=ajuste(B,M),v=a&&validar(B,M,S);if(!v)continue;
   const contra=M.xs.filter((x,j)=>{const s=(op.sentidos||{})[x.c.nome]??(x.c.tipo==="num"?SENTIDO[x.c.campo]:0),inv=(x.f==="inversa"?-1:1)*(fy==="inversa"?-1:1);return s&&a.sinal[j]*inv!==s}).map(x=>x.c.nome);
   achados.push({...M,...a,...v,contra,fracas:a.p.filter(p=>p>PMAX[meta]).length,k:M.xs.length})}
  yield{fy,testados}}
 return{achados,testados,S}}
/* escolhe até `q` modelos diferentes: menor erro, mais simples e os melhores sem ressalva */
function escolher(achados,q=5){if(!achados.length)return[];const pena=m=>m.erro*(1+.12*m.fracas+.15*m.contra.length),porVar=new Map;for(const m of [...achados].sort((a,b)=>pena(a)-pena(b)))if(!porVar.has(chave(m)))porVar.set(chave(m),m);
 /* ganho menor que 4% não paga uma variável a mais */
 const L=[...porVar.values()],melhor=L.filter(m=>pena(m)<=pena(L[0])*1.04).sort((a,b)=>a.k-b.k||pena(a)-pena(b))[0],perto=L.filter(m=>m.erro<=melhor.erro*1.15),simples=[...perto].sort((a,b)=>a.k-b.k||a.erro-b.erro)[0],erro=[...L].sort((a,b)=>a.erro-b.erro)[0];return[...new Set([melhor,simples,erro,...L])].slice(0,q)}
/* aplica o modelo escolhido numa cópia das variáveis do projeto */
function aplicar(B,m,variaveis){const usa=new Map(m.xs.map(x=>[x.c.nome,x]));return variaveis.map(o=>{const v=JSON.parse(JSON.stringify(o));if(v.papel==="dependente"){v.transformacao=m.fy;return v}const x=usa.get(v.nome);if(!x){v.papel="ignorar";return v}v.papel="independente";
 if(x.c.tipo==="texto"){v.tipo="ordinal";v.codificacao="codigos_alocados";v.transformacao="nenhuma";v.referencia="";delete v.niveis;delete v.indicadorasEscolhidas;v.mapa=codigos(x.c.val,B.y,x.f,B.y.map((_,i)=>i));v.justificativa=`Categorias de ${v.nome} agrupadas em ordem crescente do preço mediano da amostra (1 = menor). Escala sugerida pelo app, a conferir pelo avaliador.`}else v.transformacao=x.c.tipo==="num"?x.f:"nenhuma";return v})}
/* modelo que está no projeto, na mesma base, para comparar; null se alguma variável não couber */
function atual(B,variaveis){const xs=[];for(const v of variaveis.filter(v=>v.papel==="independente")){const c=B.C.find(c=>c.nome===v.nome);if(!c||c.tipo==="texto")return null;const f=c.tipo==="num"?v.transformacao||"nenhuma":"nenhuma";if(c.val.some(x=>T[f](x)==null))return null;xs.push({c,f})}return xs.length?{fy:B.dep.transformacao||"nenhuma",xs}:null}
/* imóveis que os melhores modelos erram juntos */
function suspeitos(B,modelos,lim=.4){return B.y.map((o,i)=>{const r=modelos.map(m=>m.previsto[i]/o-1);return{id:B.ids[i],real:o,previsto:med(modelos.map(m=>m.previsto[i])),min:Math.min(...r.map(Math.abs)),mesmo:r.every(x=>x>0)||r.every(x=>x<0)}}).filter(x=>x.mesmo&&x.min>lim).sort((a,b)=>b.min-a.min)}
return{preparar,procurar,escolher,aplicar,atual,ajuste,validar,sorteios,suspeitos,pT,T,INV,chave,MULT};
});
