/* Decisões e contas · tela. Rodada de 10 misturadas ou treino por tema, com correção na hora. */
(()=>{
"use strict";
const D=window.PraticaDados;if(!D)return;
const CH="obramatch.academia.pratica.v1",TAM=10,esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let G;try{G=JSON.parse(localStorage.getItem(CH))||{}}catch{G={}}G.ex=G.ex||{};
const salvar=()=>{try{localStorage.setItem(CH,JSON.stringify(G))}catch{}};
const firme=id=>(G.ex[id]?.seq||0)>=2,firmes=l=>l.filter(e=>firme(e.id)).length,doTema=t=>D.EX.filter(e=>e.tema===t),mist=l=>l.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
/* primeiro o que ainda não está firme, com quem errou por último na frente */
const peso=e=>{const g=G.ex[e.id];return firme(e.id)?2:g&&g.seq===0?0:1},fila=l=>mist(l).sort((a,b)=>peso(a)-peso(b)).map(e=>e.id);
let raiz,J=null;
const topo=()=>raiz.scrollIntoView({block:"start"});
const cab=(t,d,volta)=>`<button type="button" class="voltar" ${volta?'data-pr="inicio"':'data-ir="capa"'}>‹ ${volta?"Decisões e contas":"Decidir"}</button><div class="dc-topo"><h2>${t}</h2><span>${d}</span></div>`;
function inicio(){J=null;const n=D.EX.length,f=firmes(D.EX);
 raiz.innerHTML=cab("Decisões e contas",`${f} de ${n} firmes`)+`<progress max="${n}" value="${f}" aria-label="Exercícios firmes"></progress><p class="explica">São as contas e as escolhas que aparecem em todo laudo. Os números mudam a cada vez. Resolva com calculadora e papel antes de tocar na resposta. Um exercício fica firme com dois acertos seguidos.</p>
 <button type="button" class="dc-abre2" data-pr="rodada"><b>Rodada de ${TAM}</b><span>Exercícios de todos os temas, começando pelos que você ainda não domina. No fim você vê o que rever.</span><em>${G.rodada?`Última rodada: ${G.rodada} de ${TAM}`:"Ainda não feita"}</em></button>
 <h3>Por tema</h3><div class="dc-casos">${Object.entries(D.TEMAS).map(([k,t])=>{const l=doTema(k);return`<button type="button" data-pr="tema" data-v="${k}"><b>${t}</b><span>${D.SOBRE[k]}</span><em>${firmes(l)} de ${l.length} firmes</em></button>`}).join("")}</div>
 <p class="dc-nota">Dados simulados. As respostas seguem a NBR 14653-2:2011 e a NBR 14653-1:2019 nos itens que o app confere. O treino não substitui a leitura da norma nem a revisão de um avaliador experiente.</p>`}
const comeca=(tit,ids,tema)=>{J={tit,ids,tema,i:0,res:[]};passo()};
function passo(){const id=J.ids[J.i];J.q=D.abrir(id,Math.floor(Math.random()*4294967295));J.resp=null;const q=J.q;
 raiz.innerHTML=cab(J.tit,`${J.i+1} de ${J.ids.length}`,1)+`<progress max="${J.ids.length}" value="${J.i}" aria-label="Andamento"></progress><div class="dc-perg pr-ex"><h3>${esc(q.tit)}</h3><p class="dc-fato">${esc(q.c)}</p>${tab(q.t)}<p class="pr-q"><b>${esc(q.p)}</b></p>${q.op.map((o,i)=>`<button type="button" class="op" data-pr="op" data-v="${i}">${esc(o[0])}</button>`).join("")}<div id="prR"></div></div>`;topo()}
const tab=t=>t?`<div class="ck-tab"><table class="dc-tab pr-tab"><thead><tr>${t[0].map((c,i)=>`<th scope="col"${i&&t.slice(1).some(l=>l[i].length>24)?' class="tx"':""}>${esc(c)}</th>`).join("")}</tr></thead><tbody>${t.slice(1).map(l=>`<tr>${l.map((c,i)=>`<td${i&&c.length>24?' class="tx"':""}>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`:"";
function responde(i){if(J.resp!=null)return;J.resp=i;const q=J.q,o=q.op[i],ok=!!o[1],g=G.ex[q.id]=G.ex[q.id]||{n:0,seq:0};g.n++;g.seq=ok?g.seq+1:0;J.res.push([q.id,ok]);salvar();
 raiz.querySelectorAll(".op").forEach((b,j)=>{b.disabled=true;if(q.op[j][1])b.classList.add("certa");else if(j===i)b.classList.add("errada")});
 const fim=J.i+1===J.ids.length;
 raiz.querySelector("#prR").innerHTML=`<div class="dc-ret ${ok?"bom":"ruim"}" role="status"><b>${ok?"Isso mesmo.":"Não é isso."}</b>${!ok&&o[2]?`<p>${esc(o[2])}</p>`:""}</div><h3>Como se resolve</h3><ol class="dc-aj">${q.conta.map(c=>`<li>${esc(c)}</li>`).join("")}</ol><p class="dc-fato"><b>Para levar:</b> ${esc(q.leva)}</p>
 <div class="dc-rod"><button type="button" class="sec" data-pr="outro">Mesmo tipo, outros números</button><span></span><button type="button" class="primary" data-pr="prox">${fim?"Ver resultado":"Próximo"}</button></div>`;
 const r=raiz.querySelector("#prR .dc-ret");r.scrollIntoView({block:"nearest"});raiz.querySelector("#prR .primary").focus({preventScroll:true})}
function fim(){const c=J.res.filter(x=>x[1]).length,n=J.res.length,er=[...new Set(J.res.filter(x=>!x[1]).map(x=>x[0]))];if(!J.tema&&J.ids.length===TAM&&!J.rever){G.rodada=J.primeiras.filter(Boolean).length;salvar()}
 raiz.innerHTML=cab(J.tit,"Resultado",1)+`<div class="dc-ret ${er.length?"ruim":"bom"}" role="status"><b>Você acertou ${c} de ${n}.</b><p>${er.length?"Refaça os que errou agora, com outros números, enquanto a explicação está fresca.":"Nenhum erro. Repita em outro dia para confirmar que ficou."}</p></div>${er.length?`<h3>Para rever</h3><ul class="dc-aj">${er.map(id=>`<li>${esc(D.ex(id).tit)} <small>${D.TEMAS[D.ex(id).tema]}</small></li>`).join("")}</ul>`:""}
 <div class="dc-rod"><button type="button" class="sec" data-pr="inicio">Ver os temas</button><span></span>${er.length?`<button type="button" class="primary" data-pr="rever">Refazer os que errei</button>`:`<button type="button" class="primary" data-pr="${J.tema?"tema":"rodada"}" data-v="${J.tema||""}">Nova rodada</button>`}</div>`;J.er=er;topo()}
function clique(ev){const b=ev.target.closest("[data-pr]");if(!b||b.disabled)return;const a=b.dataset.pr,v=b.dataset.v;
 if(a==="inicio"){inicio();topo()}
 else if(a==="rodada"){comeca(`Rodada de ${TAM}`,mist(fila(D.EX).slice(0,TAM)));J.primeiras=[]}
 else if(a==="tema")comeca(D.TEMAS[v],fila(doTema(v)),v);
 else if(!J)return;
 else if(a==="op"){const novo=J.primeiras&&J.primeiras.length===J.i;responde(+v);if(novo)J.primeiras.push(J.res.at(-1)[1])}
 else if(a==="outro")passo();
 else if(a==="prox"){if(++J.i<J.ids.length)passo();else fim()}
 else if(a==="rever"){const t=J.tema,er=J.er;comeca("Refazer os que errei",er,t);J.rever=1}}
window.Pratica={abrir(r){raiz=r;if(!r.dataset.pr1){r.dataset.pr1=1;r.addEventListener("click",clique)}inicio()},resumo:()=>`${firmes(D.EX)} de ${D.EX.length} firmes`,_:{J:()=>J}};
})();
