/* Laboratório local. Preços em milhares de reais. */
(function(){
"use strict";
const motor=typeof module==='object'?require('./motor-v6.js'):AcademiaV6;
const sum=a=>a.reduce((s,x)=>s+x,0),mean=a=>sum(a)/a.length,sq=x=>x*x;
const fmt=x=>Number.isFinite(x)?x.toLocaleString('pt-BR',{maximumFractionDigits:4}):'indefinido';
const prices=[291,302,351,345,411,399,468,471,508,506,568,575];
const base=()=>prices.map((total,i)=>({area:50+i*5,total,z:[0,1,1,0,0,1,0,1,1,0,1,0][i]}));
function model(rows,target=85,extra=false){
 const n=rows.length,p=extra?3:2,y=rows.map(r=>r.total),m=mean(y),ss=sum(y.map(v=>sq(v-m)));
 const fit=motor.fit(rows,target),zfit=motor.fit(rows.map(r=>({...r,total:r.z})),target);
 // Frisch–Waugh–Lovell: projetar z no complemento de [1, área].
 const z=zfit.points.map(r=>r.e),zz=sum(z.map(sq)),zm=mean(rows.map(r=>r.z));
 if(extra&&zz<1e-10)throw Error('A variável adicional repete a área. Não há coeficiente único.');
 const c=extra?sum(fit.points.map((r,i)=>r.e*z[i]))/zz:0;
 const points=fit.points.map((r,i)=>{
  const e=r.e-c*z[i],H=r.H+(extra?sq(z[i])/zz:0);
  return {...r,e,H,fitted:r.total-e,loo:e/(1-H)};
 });
 const rss=sum(points.map(r=>sq(r.e))),s=Math.sqrt(rss/(n-p)),r2=ss?1-rss/ss:NaN;
 const b=fit.b-c*zfit.b,a=m-b*mean(rows.map(r=>r.area))-c*zm;
 const sorted=y.slice().sort((a,b)=>a-b),sd=Math.sqrt(ss/(n-1)),last=points.at(-1);
 const spread=list=>Math.sqrt(mean(list.map(r=>sq(r.e))));
 const xx=sum(rows.map(r=>sq(r.area-mean(rows.map(t=>t.area)))));
 const vif=sum(rows.map(r=>sq(r.z-zm)))/zz;
 return {points,m,ss,rss,r2,adj:1-(1-r2)*(n-1)/(n-p),b,a,c,sd,
 median:(sorted[Math.floor(n/2)]+sorted[Math.floor((n-1)/2)])/2,
 range:sorted.at(-1)-sorted[0],corr:fit.b*Math.sqrt(xx/ss),
 rmse:Math.sqrt(mean(points.map(r=>sq(r.loo)))),vif,
 t:b/Math.sqrt(sq(s)*(extra?vif:1)/xx),H:last.H,cook:sq(last.e/s)*last.H/(p*sq(1-last.H)),
 e:last.e,fan:spread(points.slice(n/2))/spread(points.slice(0,n/2)),
 skew:mean(points.map(r=>(r.e/spread(points))**3)),
 se:s*Math.sqrt(fit.h),value:a+b*target};
}
const experiments=[
 ['Média e mediana','m','Eleve só a última oferta. Compare a média com a mediana, definida pelas posições centrais.',r=>r.at(-1).total+=300],
 ['Extremos','range','Reduza o primeiro preço pela metade. A amplitude usa só os extremos. Confira se houve erro de unidade.',r=>r[0].total/=2],
 ['Desvio padrão','sd','Reduza pela metade as distâncias à média. O desvio amostral volta à unidade dos preços.',r=>r.forEach(d=>d.total=(d.total+mean(prices))/2)],
 ['Correlação','corr','Inverta a ordem dos preços. O sinal descreve o sentido da associação linear.',r=>r.forEach((d,i)=>d.total=prices.at(-i-1))],
 ['Associação e causa','corr','Some 100 mil a todos por uma mudança de data. A correlação não identifica o efeito causal da data.',r=>r.forEach(d=>d.total+=100)],
 ['Reta de mínimos quadrados','b','Some 2 mil por m². A inclinação indica a variação prevista por m² e minimizamos a soma dos erros quadráticos.',r=>r.forEach(d=>d.total+=2*d.area)],
 ['Resíduo','e','Aumente a última venda em 60 mil e reajuste. A reta também se move, absorvendo parte da mudança.',r=>r.at(-1).total+=60],
 ['R²','r2','Reduza o preço do maior imóvel em 180 mil. Compare a parcela residual com a variação total.',r=>r.at(-1).total-=180],
 ['Penalização','adj','Inclua a etiqueta aleatória Z. O ajuste perde um grau de liberdade. Compare os dois R².',null,true],
 ['Variável sem justificativa','r2','Inclua Z, etiqueta sem relação econômica definida. Ganho amostral pode ser acaso.',null,true],
 ['Teste de inclinação','t','Triplique os resíduos em torno da reta. Com erro padrão maior, o mesmo efeito oferece menos evidência contra inclinação zero. t clássico pressupõe erros independentes e homocedásticos e, para inferência exata, normais.',r=>motor.fit(r,85).points.forEach((d,i)=>r[i].total+=2*d.e)],
 ['Colinearidade','vif','Faça Z acompanhar a área com pequenas diferenças. VIF = 1/(1−R² auxiliar). Compare a redundância dos candidatos antes de ajustar.',r=>r.forEach(d=>d.z+=d.area),true],
 ['Influência','cook','Desloque a última área para 160 m². Observe alavancagem e Cook. Verifique a fonte antes de excluir.',r=>r.at(-1).area=160],
 ['Variância desigual','fan','Amplie os desvios na metade de maior área. Compare as raízes dos erros quadráticos médios entre metades. É uma pista visual, não um teste formal.',r=>motor.fit(r,85).points.forEach((d,i)=>{if(i>=6)r[i].total+=3*d.e})],
 ['Normalidade','skew','Eleve o sexto preço em 180 mil. A assimetria dos resíduos pode indicar cauda longa. Mesmo simetria perfeita não prova normalidade. Examine também um gráfico Q-Q.',r=>r[5].total+=180],
 ['Escala logarítmica','r2','Troque Y por ln(preço em milhares). Os R² passam a descrever respostas diferentes. Compare previsões na escala original com cuidado ao retrans­formar.',r=>r.forEach(d=>d.total=Math.log(d.total))],
 ['Extrapolação','se','Avalie a incerteza da média em 145 m² em vez de 85. Fora do suporte observado, a relação pode mudar.',null,false,145],
 ['Tamanho da amostra','se','Retire quatro vendas alternadas. Menos informação pode ampliar o erro padrão da média. O efeito também depende da dispersão restante.',r=>[10,7,4,1].forEach(i=>r.splice(i,1))],
 ['Sobreajuste','rmse','Inclua Z. Valide omitindo uma venda por vez. O erro de validação pode subir mesmo com R² maior.',null,true],
 ['Modelos concorrentes','rmse','Use Z como vaga simulada e acrescente 50 mil a quem tem vaga nos dois ajustes. Compare área isolada e área com vaga na mesma amostra.',null,true]
];
function scenario(i){
 const before=base();if(i===19)before.forEach(d=>d.total+=50*d.z);
 const rows=structuredClone(before),[,key,,change,extra,target]=experiments[i];
 change?.(rows);
 return {before,rows,key,A:model(before),B:model(rows,target,extra)};
}
if(typeof module==='object'){module.exports={model,experiments,scenario,base};return}
window.OFICINA_V7_N=experiments.length;
const names={m:'Média',median:'Mediana',range:'Amplitude',sd:'Desvio padrão',corr:'Correlação',a:'Intercepto',b:'Inclinação',c:'Coeficiente Z',e:'Último resíduo',r2:'R²',adj:'R² ajustado',t:'t da área',vif:'VIF entre área e Z',H:'Última alavancagem',cook:'Cook do último',fan:'Razão de dispersão',skew:'Assimetria',se:'Erro padrão da média estimada',rmse:'RMSE de validação',ss:'SQ total',rss:'SQ residual'};
function graph(f,log=false){
 const X=x=>36+(x-50)*2.3,Y=y=>185-160*(y-lo)/(hi-lo);
 const ys=f.points.flatMap(d=>[d.total,d.fitted]),lo=Math.min(...ys)-.1,hi=Math.max(...ys)+.1;
 const line=(x,y,u,v,color,dash='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+color+'" stroke-width="2" stroke-dasharray="'+dash+'"/>';
 return `<svg viewBox="0 0 312 220" role="img" aria-label="Preços por área. Cada segmento laranja liga a observação ao ajuste. Valores na tabela seguinte.">
 <text x="4" y="13">${log?'ln do preço em milhares':'Preço (R$ mil)'}</text>
 ${line(36,Y(f.m),298,Y(f.m),'#586474','4 3')}
 ${f.c?'':line(X(50),Y(f.a+50*f.b),X(f.points.at(-1).area),Y(f.a+f.b*f.points.at(-1).area),'#0A3D91')}
 ${f.points.map(d=>line(X(d.area),Y(d.total),X(d.area),Y(d.fitted),'#FF6F00')+`<circle cx="${X(d.area)}" cy="${Y(d.total)}" r="3" fill="#17283a"/><circle cx="${X(d.area)}" cy="${Y(d.fitted)}" r="2" fill="#0A3D91"/>`).join('')}
 <text x="1" y="30">${hi.toFixed(log?1:0)}</text><text x="1" y="186">${lo.toFixed(log?1:0)}</text>
 <text x="30" y="205">50</text><text x="129" y="205">Área (m²)</text><text x="272" y="205">160</text></svg>
 <small>Preto • observado · azul • estimado · laranja • resíduo · tracejado • média. ${f.c?'Com Z, cada previsão depende de duas variáveis.':''}</small>
 <details><summary>Conferir os ${f.points.length} imóveis</summary>${f.points.map(d=>`<p>${d.area} m² · Z = ${d.z}<br>Observado ${fmt(d.total)} · previsto ${fmt(d.fitted)} · resíduo ${fmt(d.e)}</p>`).join('')}</details>`;
}
function run(box,mem,store){
 const q=s=>box.querySelector(s),entries=mem.entries||{};
 let i=mem.i??7;
 function show(){
 const {A,B,key}=scenario(i),[, ,desc]=experiments[i],old=entries[i];
 const diff=B[key]-A[key],answer=Math.abs(diff)<1e-9?'igual':diff>0?'aumenta':'diminui';
 box.innerHTML=`<label>Experimento <select class="choice">${experiments.map(([t],k)=>`<option value="${k}" ${k===i?'selected':''}>${k+1} · ${t}</option>`).join('')}</select></label>
 <p>${desc}</p><strong>${names[key]} antes · ${fmt(A[key])}</strong>
 <div class="plot">${graph(A)}</div>
 <label>O que você acredita que acontecerá com o indicador?
 <select class="guess"><option value="">Escolha uma previsão</option><option>aumenta</option><option>diminui</option><option>igual</option></select></label>
 <button type="button" class="test">Testar previsão</button>
 <div class="result" aria-live="polite"></div>
 <details><summary>Experimentar outro preço</summary><label>Preço do último imóvel em R$ mil<input class="price" type="range" min="200" max="900" step="5" value="575"></label><output></output><button type="button" class="reset">Restaurar dados</button></details>`;
 q('.choice').onchange=ev=>{i=+ev.target.value;show();q('.choice').focus()};
 q('.price').oninput=ev=>{const r=base();r.at(-1).total=+ev.target.value;const f=model(r);
 q('output').innerHTML='Amostra inicial com último preço de R$ '+ev.target.value+' mil · R² '+fmt(f.r2)+' · Cook '+fmt(f.cook)+graph(f)};
 q('.reset').onclick=()=>{q('.price').value=575;q('output').replaceChildren()};
 function result(pred){
 q('.plot').innerHTML=graph(B,i===15);
 q('.result').innerHTML=`<p><b>${pred===answer?'Previsão confirmada':'Reveja a previsão'}.</b> Você marcou “${pred}”. Resultado · ${answer}. ${desc}</p>
 <table><thead><tr><th>Indicador</th><th>Antes</th><th>Depois</th></tr></thead><tbody>${[...new Set([key,...(i===0?['median']:[]),...(i===12?['H']:[]),'r2','adj','rmse','b','ss','rss'])].map(k=>`<tr><th>${names[k]}</th><td>${fmt(A[k])}</td><td>${fmt(B[k])}</td></tr>`).join('')}</tbody></table>
 <p>${i===15?'Depois, os erros estão na escala logarítmica.':i===18?'O RMSE subiu apesar do ganho de ajuste. Mantenha o modelo simples até obter evidência adicional.':i===19?'A vaga reduz o erro nesta simulação. Verifique se haverá dados confiáveis de vagas no mercado-alvo.':'Antes de recomendar o modelo, identifique o que mudou na amostra e qual conclusão ainda depende de evidência.'}</p>
 <label>Conclusão simulada · cite a mudança, uma limitação e a próxima verificação<textarea maxlength="900"></textarea></label>
 <button type="button" class="record">Registrar no caderno</button><p role="status"></p>`;
 q('textarea').value=entries[i]?.note||'';
 q('.record').onclick=async()=>{
 const note=q('textarea').value.trim();if(!note){q('textarea').focus();return}
 const e={pred,note,at:Date.now(),tries:(entries[i]?.tries||0)+1};
 const ok=await store({i,entries:{...entries,[i]:e}});
 if(ok){entries[i]=e;q('[role=status]').textContent='Registro salvo. Autoavaliação sem nota. Confira se citou a evidência e a limitação.'}
 };
 }
 q('.test').onclick=()=>{const pred=q('.guess').value;if(!pred){q('.guess').focus();return}result(pred)};
 if(old){q('.guess').value=old.pred;result(old.pred)}
 }
 show();
}
window.OficinaV7={run,graph,model,base,fmt};
})();
