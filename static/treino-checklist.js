/* Normalizar o modelo · treino. O aluno lê o checklist, decide o que não passa, mexe e entrega.
   O app só revela a situação depois da leitura e nunca aponta qual imóvel tem problema. */
(()=>{
"use strict";
const D=window.TreinoChecklistDados,CK=window.ChecklistModelo;if(!D||!CK)return;
const CH="obramatch.academia.checklist.v1",esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])),nd=(v,d=0)=>v==null?"–":Number(v).toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d}),rs=v=>"R$ "+(v<50000?nd(Math.round(v/10)*10):nd(Math.round(v/1000)*1000));
let G;try{G=JSON.parse(localStorage.getItem(CH))||{}}catch{G={}}G.casos=G.casos||{};G.ex=G.ex||{};
const salvar=()=>{try{localStorage.setItem(CH,JSON.stringify(G))}catch{}};
const HIP=D.hipoteses(),EST={meta:"II",hipoteses:HIP,vistos:{maximos:1}},FORMA={nenhuma:"Sem transformar",ln:"ln",raiz:"Raiz",inversa:"Inversa"};
const sorte=l=>l[Math.floor(Math.random()*l.length)],feitos=()=>D.CASOS.filter(c=>G.casos[c.id]?.ok).length,firmes=()=>Object.values(G.ex).filter(x=>x.seq>=2).length;
let raiz,J=null,vez=0,aba="ap";
async function calcula(q,e){const r=await fetch("/api/modelo",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(D.pedido(q,e))}),j=await r.json();if(!r.ok){const x=new Error(j.erro||"Não foi possível ajustar.");x.modelo=true;throw x}return j}
const sit=(R,id)=>CK.situacao(R.checklist.itens.find(i=>i.id===id),EST),conta=R=>CK.contar(R.checklist,EST),passam=R=>conta(R).ok;
const topo=()=>raiz.scrollIntoView({block:"start"});
const cab=(t,d="",volta="capa")=>`<button type="button" class="voltar" ${volta==="capa"?'data-ir="capa"':'data-nc="inicio"'}>‹ ${volta==="capa"?"Decidir":"Normalizar o modelo"}</button><div class="dc-topo"><h2>${t}</h2><span>${d}</span></div>`;
const espera=t=>`<p class="dc-ctx" role="status">${t}</p>`;
function falha(e,volta){raiz.innerHTML=cab("Normalizar o modelo","","x")+`<div class="dc-ret ruim"><b>O cálculo não respondeu.</b><p>${e.modelo?esc(e.message):"Este treino usa o servidor do app para calcular. Confira a internet e tente de novo."}</p></div><div class="dc-rod"><span></span><button type="button" class="primary" data-nc="${volta}">Tentar de novo</button></div>`}
/* ---------- início ---------- */
function inicio(){J=null;vez++;
 raiz.innerHTML=cab("Normalizar o modelo",`${feitos()} de ${D.CASOS.length} casos resolvidos`)+`<p class="explica">Você recebe um modelo pronto e o checklist de verificação. Primeiro diga o que não passa. Depois mexa nos dados, nas variáveis e na forma até o modelo se sustentar. Alguns casos já estão bons: saber parar também conta.</p>
 <button type="button" class="dc-abre2" data-nc="ex"><b>Exercícios de gráfico</b><span>Um item do checklist por vez, com dados novos a cada rodada. Leia o gráfico e diga se passa e em que grau.</span><em>${firmes()} de 15 itens firmes</em></button>
 <h3>Casos completos</h3><div class="dc-abas" role="group" aria-label="Tipo de imóvel">${Object.entries(D.GRUPOS).map(([k,x])=>{const l=D.CASOS.filter(c=>(c.g||"ap")===k);return`<button type="button" data-nc="grupo" data-v="${k}" aria-pressed="${k===aba}">${x.nome} ${l.filter(c=>G.casos[c.id]?.ok).length}/${l.length}</button>`}).join("")}</div>
 <div class="dc-casos">${D.CASOS.filter(c=>(c.g||"ap")===aba).map(c=>{const g=G.casos[c.id];return`<button type="button" data-nc="caso" data-id="${c.id}"><b>${c.titulo}</b><span>${c.local}</span><span>${c.pedido}</span><em>${g?g.ok?"Resolvido":"Ainda não resolvido":"Ainda não feito"}</em></button>`}).join("")}</div><p class="dc-nota">Dados simulados. As faixas do checklist que a norma não exige estão identificadas em cada item.</p>
 <details class="ck-num"><summary>Para estudar mais</summary><ul class="nc-fontes">${[["https://itl.nist.gov/div898/handbook/pmd/section4/pmd453.htm","NIST: o que fazer quando os erros não são normais (em inglês)"],["https://itl.nist.gov/div898/handbook/pri/section2/pri24.htm","NIST: como conferir os resíduos (em inglês)"],["https://biblioteca.ibape-nacional.com.br/wp-content/uploads/2021/11/Analise-Estatística-na-Regressão-Radegaz-Nasser-Júnior.pdf","IBAPE: análise estatística na regressão, Radegaz Nasser Júnior"],["https://biblioteca.ibape-nacional.com.br/wp-content/uploads/2020/02/PARTICULARIDADES-DA-REGRESSÃO-LINEAR-Ana-Maria-de-Biazzi.pdf","IBAPE: particularidades da regressão linear, Ana Maria de Biazzi"],["https://repositorio.ufmg.br/bitstream/1843/BUBD-A9SED5/1/homologa__o_de_laudos_rev14.pdf","UFMG: homologação de laudos no serviço público, com os erros que mais reprovam"]].map(([u,t])=>`<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join("")}</ul></details>`}
/* ---------- caso ---------- */
async function caso(id){const c=D.caso(id);aba=c.g||"ap";const s=D.SEMENTES[id],ant=G.casos[id]?.semente,op=s.filter(x=>x!==ant),semente=sorte(op.length?op:s),q=D.abrir(id,semente),n=++vez;
 raiz.innerHTML=cab(c.titulo,"","x")+espera("Ajustando o modelo…");topo();
 try{const e=D.inicio(c),R=await calcula(q,e);if(n!==vez)return;J={c,q,e,R,R0:R,semente,fase:"ler",resp:{},abertos:new Set(),hist:[{t:"Modelo recebido",R}],erro:""};R.checklist.itens.forEach(i=>J.resp[i.id]="ok");pinta()}catch(x){if(n===vez){J=null;raiz.dataset.ult=id;falha(x,"denovo")}}}
const julga=i=>i.id!=="aderencia";
/* "Atenção" em item sem grau aceita as duas leituras: ali o checklist pede cuidado, não reprova. */
/* Faixa da normalidade estourada por um só imóvel: o app tolera, mas quem marcou "não passa" leu o número certo. */
const certo=(i,v)=>{const s=CK.situacao(i,EST);if(i.id==="normalidade"&&s==="ok"&&i.dados.faixas.some(f=>f.situacao==="atencao"))return true;return s==="ok"||s==="olhar"?v==="ok":s==="atencao"&&!("grau" in i)?true:v==="nao"};
const imovel=id=>D.vistos(J.q,J.e).find(p=>String(p.id)===String(id));
const dado=(p,k)=>J.e.certo.includes(p.id)&&p.certo&&k in p.certo?p.certo[k]:p[k];
const nm=k=>D.nome(J.c,k),un=k=>({"m²":" m²",km:" km",m:" m",anos:" anos"})[D.V[k].unidade]||"";
const info=id=>{const p=imovel(id);return p?`Imóvel ${p.id}: ${nd(dado(p,"area_privativa"))} m², R$ ${nd(dado(p,"valor_total"))}`:"#"+id};
function ficha(id){const p=imovel(id),fora=J.e.fora.includes(p.id),cor=J.e.certo.includes(p.id);return`<b>Imóvel ${p.id}</b>: ${D.candidatas(J.q).map(k=>`${nm(k).toLowerCase()} ${D.V[k].tipo==="dicotomica"?(p[k]?"sim":"não"):dado(p,k).toLocaleString("pt-BR")+un(k)}`).join(", ")}. Preço R$ ${nd(dado(p,"valor_total"))}.<br>${esc(p.ficha)} <small>${esc(p.fonte)}</small>${J.fase==="ajustar"?`<span class="ck-acoes" style="margin:10px 0 0">${p.certo?`<button type="button" data-nc="corrigir" data-id="${p.id}">${cor?"Desfazer a correção":"Corrigir pela fonte"}</button>`:""}<button type="button" data-nc="excluir" data-id="${p.id}">${fora?"Voltar para o modelo":"Retirar do modelo"}</button></span>`:""}`}
function pinta(){const{c,fase}=J;
 raiz.innerHTML=cab(c.titulo,fase==="ler"?"1. Leitura":"2. Ajuste","x")+`<div class="dc-carta"><p>${c.pedido}</p></div>`+(fase==="ler"?`<p class="dc-ctx">Abra os itens, veja os gráficos e marque o que <b>não passa</b>. A meta é o Grau II.</p>`:`<div id="ncR"></div>${mesa()}`)+`<h3>Checklist</h3><div id="ncC"></div>
 <div class="dc-rod"><span></span>${fase==="ler"?'<button type="button" class="primary" data-nc="conferir">Conferir minha leitura</button>':'<button type="button" class="primary" data-nc="entregar">Entregar o modelo</button>'}</div>`;
 if(fase==="ajustar")raiz.querySelector("#ncR").innerHTML=J.leitura;
 CK.montar(raiz.querySelector("#ncC"),{R:J.R,estado:EST,info,chave:"n",abertos:J.abertos,treino:{julga,respostas:J.resp,revelar:fase!=="ler",cab:"Marque só o que não passa."},aoPonto:(id,f)=>{f.innerHTML=ficha(id)}})}
function mesa(){const e=J.e,q=J.q,ch=(a,t,on)=>`<button type="button" ${a} aria-pressed="${on}">${t}</button>`;
 return`<section class="nc-mesa"><h3>O que você quer mudar?</h3><div class="nc-g"><h4>Forma do preço por m²</h4><div class="dc-abas">${Object.entries(FORMA).map(([k,t])=>ch(`data-nc="y" data-v="${k}"`,t,e.y===k)).join("")}</div></div>
 ${Object.keys(e.vars).filter(k=>D.V[k].forma).map(k=>`<div class="nc-g"><h4>Forma: ${nm(k).toLowerCase()}</h4><div class="dc-abas">${Object.entries(FORMA).map(([v,t])=>ch(`data-nc="x" data-k="${k}" data-v="${v}"`,t,e.vars[k]===v)).join("")}</div></div>`).join("")}
 <div class="nc-g"><h4>Variáveis no modelo</h4><div class="dc-abas">${D.candidatas(q).map(k=>ch(`data-nc="var" data-v="${k}"`,nm(k),k in e.vars)).join("")}</div></div>
 <div class="nc-g"><h4>Dados</h4><p>Toque num ponto de qualquer gráfico para abrir a ficha do imóvel.${e.fora.length?` Fora do modelo: ${e.fora.map(i=>`<button type="button" class="nc-lk" data-nc="excluir" data-id="${i}">imóvel ${i}, voltar</button>`).join(" ")}`:""}</p><div class="dc-abas">${ch('data-nc="coleta"',"Pedir mais uma semana de coleta",e.coleta)}</div>${J.aviso?`<p role="status">${J.aviso}</p>`:""}
 <details class="ck-num nc-pl"><summary>Ver a planilha</summary><div class="ck-tab"><table><thead><tr><th>Nº</th>${D.candidatas(q).map(k=>`<th class="n">${nm(k)}</th>`).join("")}<th class="n">Preço (R$)</th></tr></thead><tbody>${D.vistos(q,e).map(p=>`<tr><td><button type="button" class="nc-lk" data-nc="ver" data-id="${p.id}">${p.id}</button></td>${D.candidatas(q).map(k=>`<td class="n">${dado(p,k).toLocaleString("pt-BR")}</td>`).join("")}<td class="n">${nd(dado(p,"valor_total"))}</td></tr>`).join("")}</tbody></table></div></details><div id="ncF" class="dc-ficha" hidden></div></div>
 ${J.erro?`<div class="dc-ret ruim" role="alert"><p>${esc(J.erro)}</p></div>`:""}${J.hist.length>1?`<h4>Suas tentativas</h4>${historico()}`:""}</section>`}
const historico=()=>`<div class="ck-tab nc-hist"><table><thead><tr><th>Mudança</th><th class="n">Passam</th><th class="n">R² aj.</th><th class="n">Valor</th></tr></thead><tbody>${J.hist.map(h=>`<tr><td>${esc(h.t)}</td><td class="n">${passam(h.R)}/15</td><td class="n">${nd(h.R.modelo.r2_ajustado,2)}</td><td class="n">${rs(h.R.estimativa.escala_original.estimativa*J.q.alvo.area_privativa)}</td></tr>`).join("")}</tbody></table></div>`;
async function muda(t,f){const antes=structuredClone(J.e),n=++vez,y=scrollY;J.erro="";J.aviso="";f(J.e);
 raiz.querySelectorAll(".nc-mesa button").forEach(b=>b.disabled=true);
 try{const R=await calcula(J.q,J.e);if(n!==vez)return;J.R=R;J.hist.push({t,R})}catch(x){if(n!==vez)return;J.e=antes;J.erro=x.modelo?x.message:"O cálculo não respondeu. Tente de novo."}
 pinta();scrollTo(0,y)}
function conferir(){const l=J.R.checklist.itens.filter(julga),er=l.filter(i=>!certo(i,J.resp[i.id])),pior=l.filter(i=>!["ok","olhar"].includes(CK.situacao(i,EST)));J.lidos=l.length-er.length;J.fase="ajustar";J.abertos.clear();
 J.leitura=`<div class="dc-ret ${er.length?"ruim":"bom"}" role="status"><b>Você leu certo ${J.lidos} de ${l.length} itens.</b>${er.length?`<p>${er.map(i=>`${i.titulo}: ${J.resp[i.id]==="ok"?"não passa":"passa"}`).join(". ")}.</p>`:""}<p>${pior.length?`${pior.length===1?"Um item pede":pior.length+" itens pedem"} providência. Descubra a causa antes de mexer: muitas vezes um só problema derruba vários itens.`:"Todos os itens passam. Decida se há algo a mudar ou se o modelo já pode ser entregue."}</p></div>`;pinta();topo()}
/* ---------- entrega ---------- */
function entregar(){const{c,q,e,R}=J,ds=D.vistos(q,e),sem=ds.filter(p=>e.fora.includes(p.id)&&!p.motivo),ruim=ds.filter(p=>p.motivo&&!e.fora.includes(p.id)&&!e.certo.includes(p.id)),pend=R.checklist.itens.filter(i=>["rever","pendente"].includes(CK.situacao(i,EST))||("grau" in i&&CK.situacao(i,EST)==="atencao")),alvo=c.quer.filter(k=>!["ok","olhar"].includes(sit(R,k))),val=x=>x.estimativa.escala_original.estimativa*q.alvo.area_privativa,er=100*(val(R)/q.verdade-1),er0=100*(val(J.R0)/q.verdade-1);
 const pr=[];if(ruim.length)pr.push("Ficou na amostra um imóvel com problema na ficha: "+ruim.map(p=>"imóvel "+p.id).join(", ")+".");
 if(sem.length)pr.push(`Você retirou ${sem.length===1?"um imóvel":sem.length+" imóveis"} sem motivo na ficha. Numa perícia, essa exclusão não se sustenta.`);
 const itens=[...new Set([...pend.map(i=>i.id),...alvo])];if(itens.length)pr.push("Ainda não passam: "+itens.map(k=>R.checklist.itens.find(i=>i.id===k).titulo.toLowerCase()).join(", ")+".");
 if(Math.abs(er)>10)pr.push(`O valor ficou ${nd(Math.abs(er))}% ${er>0?"acima":"abaixo"} do mercado da simulação, mesmo com o checklist melhor.`);
 const ok=!pr.length,mexeu=J.hist.length>1,g=G.casos[c.id]=G.casos[c.id]||{n:0,ok:false};g.n++;g.ok=g.ok||ok;g.semente=J.semente;salvar();
 raiz.innerHTML=cab(c.titulo,"3. Resultado","x")+`<div class="dc-ret ${ok?"bom":"ruim"}" role="status"><b>${ok?"Modelo sustentável.":"Este modelo ainda não se sustenta."}</b>${pr.map(t=>`<p>${t}</p>`).join("")}${ok&&!c.quer.length&&mexeu&&J.hist.length>1?"<p>O modelo recebido já atendia. A mudança não atrapalhou, mas também não era necessária.</p>":""}</div>
 <h3>O problema deste caso</h3><p class="dc-ctx">${c.problema}.</p><h3>Caminho de referência</h3><ol class="dc-aj">${c.passos.map(p=>`<li>${p}</li>`).join("")}</ol>${c.cuidado?`<p class="dc-fato"><b>Cuidado:</b> ${c.cuidado}</p>`:""}
 <h3>Antes e depois</h3><table class="dc-tab"><thead><tr><th></th><th>Recebido</th><th>Entregue</th></tr></thead><tbody>${[["Itens que passam",x=>passam(x)+" de 15"],["Normalidade",x=>x.checklist.itens.find(i=>i.id==="normalidade").dados.faixas.map(f=>nd(f.pct)).join(" / ")],["Maior erro relativo",x=>nd(100*Math.max(...x.observacoes.map(o=>Math.abs(o.relativo??0))))+"%"],["R² ajustado",x=>nd(x.modelo.r2_ajustado,2)],["Valor do avaliando",x=>rs(val(x))]].map(([t,f])=>`<tr><td>${t}</td><td>${f(J.R0)}</td><td><b>${f(R)}</b></td></tr>`).join("")}</tbody></table>
 <p class="dc-fato"><b>Mercado da simulação:</b> ${rs(q.verdade)}. O modelo recebido errava ${nd(Math.abs(er0),1)}%, e o seu erra ${nd(Math.abs(er),1)}%. Na vida real esse valor não aparece.</p>
 <div class="dc-rod">${ok?"":'<button type="button" class="sec" data-nc="voltar">Voltar e ajustar mais</button>'}<button type="button" class="sec" data-nc="caso" data-id="${c.id}">Refazer com outros dados</button><span></span><button type="button" class="primary" data-nc="prox">Próximo caso</button></div>`;topo()}
/* ---------- exercícios ---------- */
let ultEx=null;
async function exercicio(){const n=++vez;J=null;raiz.innerHTML=cab("Exercícios de gráfico",`${firmes()} de 15 itens firmes`,"x")+espera("Preparando os dados…");topo();
 try{let R,i,x;for(let k=0;k<10;k++){const c=sorte(D.CASOS),q=D.abrir(c.id,sorte(D.SEMENTES[c.id]));R=await calcula(q,Math.random()<.35?D.resolver(c,q):D.inicio(c));if(n!==vez)return;
   const l=R.checklist.itens.map(i=>({i,x:CK.exercicio(i,R,EST)})).filter(o=>o.x&&o.i.id!==ultEx),mal=l.filter(o=>!["ok","III"].includes(o.x.certa)),bem=l.filter(o=>["ok","III"].includes(o.x.certa)),g=Math.random()<.55?mal:bem,nv=g.filter(o=>(G.ex[o.i.id]?.seq||0)<2),e=nv.length?nv:g;
   if(e.length){({i,x}=sorte(e));break}}
  if(!i)throw new Error("sem exercício");ultEx=i.id;
  raiz.innerHTML=cab("Exercícios de gráfico",`${firmes()} de 15 itens firmes`,"x")+`<div class="dc-graf"><div id="ncX"></div><div class="dc-perg"><h3>${esc(i.titulo)}: qual é a sua leitura?</h3>${x.op.map(([v,t])=>`<button type="button" class="op" data-nc="resp" data-v="${v}">${t}</button>`).join("")}<details><summary>Como ler este gráfico</summary><p>${CK.TEXTOS[i.id].le}</p></details><div id="ncY"></div></div></div>`;
  CK.mostrar(raiz.querySelector("#ncX"),{R,id:i.id,estado:EST});J={ex:i,cer:x.certa,bom:["ok","III"].includes(x.certa)}}catch(e){if(n===vez)falha(e,"ex")}}
function resposta(b){const{ex:i,cer,bom}=J,ok=b.dataset.v===cer,g=G.ex[i.id]=G.ex[i.id]||{n:0,seq:0};g.n++;g.seq=ok?g.seq+1:0;salvar();
 raiz.querySelectorAll('.op[data-nc="resp"]').forEach(x=>{x.disabled=true;if(x.dataset.v===cer)x.classList.add("certa");else if(x===b)x.classList.add("errada")});
 raiz.querySelector("#ncY").innerHTML=`<div class="dc-ret ${ok?"bom":"ruim"}" role="status"><b>${ok?"Isso mesmo.":"Não é isso."}</b><p>${esc(i.valor)}. ${esc(i.criterio)}.</p>${i.origem==="pratica"?"<p>É referência prática: a norma não exige este limite.</p>":""}</div>${bom?"":`<h3>O que tentar, nesta ordem</h3><ol class="dc-aj">${CK.TEXTOS[i.id].faz.map(t=>`<li>${t}</li>`).join("")}</ol>`}<div class="dc-rod"><span></span><button type="button" class="primary" data-nc="ex">Próximo gráfico</button></div>`;
 raiz.querySelector("#ncY .primary").focus({preventScroll:true});raiz.querySelector("#ncY").scrollIntoView({block:"nearest"})}
/* ---------- eventos ---------- */
function clique(ev){const b=ev.target.closest("[data-nc]");if(!b||b.disabled)return;const a=b.dataset.nc,id=b.dataset.id,v=b.dataset.v;
 if(a==="inicio"){inicio();topo()}else if(a==="grupo"){const y=scrollY;aba=v;inicio();scrollTo(0,y)}else if(a==="caso")caso(id);else if(a==="denovo")caso(raiz.dataset.ult);else if(a==="ex")exercicio();else if(a==="resp"&&J?.ex)resposta(b);
 else if(a==="prox"){const l=D.CASOS.map(c=>c.id),i=l.indexOf(J.c.id),o=[...l.slice(i+1),...l.slice(0,i)];caso(o.find(x=>!G.casos[x]?.ok)||o[0])}
 else if(!J?.c)return;
 else if(a==="conferir")conferir();else if(a==="entregar")entregar();else if(a==="voltar"){pinta();topo()}
 else if(a==="ver"){const f=raiz.querySelector("#ncF");f.hidden=false;f.innerHTML=ficha(id);f.scrollIntoView({block:"nearest"})}
 else if(a==="y"&&v!==J.e.y)muda("Preço: "+FORMA[v].toLowerCase(),e=>e.y=v);
 else if(a==="x"&&v!==J.e.vars[b.dataset.k]){const k=b.dataset.k;muda(nm(k)+": "+FORMA[v].toLowerCase(),e=>e.vars[k]=v)}
 else if(a==="var"){const tem=v in J.e.vars;if(tem&&Object.keys(J.e.vars).length===1){J.erro="O modelo precisa de ao menos uma variável.";const y=scrollY;pinta();scrollTo(0,y);return}muda((tem?"Sem ":"Com ")+nm(v).toLowerCase(),e=>{tem?delete e.vars[v]:e.vars[v]="nenhuma"})}
 else if(a==="excluir"){const n=+id,tem=J.e.fora.includes(n);muda(`Imóvel ${n} ${tem?"de volta":"retirado"}`,e=>e.fora=tem?e.fora.filter(x=>x!==n):[...e.fora,n])}
 else if(a==="corrigir"){const n=+id,tem=J.e.certo.includes(n);muda(`Imóvel ${n} ${tem?"sem correção":"corrigido pela fonte"}`,e=>e.certo=tem?e.certo.filter(x=>x!==n):[...e.certo,n])}
 else if(a==="coleta"){if(J.e.coleta)return;if(!J.q.extra){J.aviso="A nova busca não trouxe outros imóveis comparáveis. Resolva com o que tem.";const y=scrollY;pinta();scrollTo(0,y);return}muda(`Mais ${J.q.extra.length} imóveis coletados`,e=>e.coleta=true)}}
window.TreinoChecklist={abrir(r){raiz=r;if(!r.dataset.nc1){r.dataset.nc1=1;r.addEventListener("click",clique)}inicio()},resumo:()=>({feitos:feitos(),total:D.CASOS.length,texto:`${feitos()} de ${D.CASOS.length} casos resolvidos e ${firmes()} de 15 itens firmes`}),_:{J:()=>J,caso,exercicio}};
})();
