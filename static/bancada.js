/* Bancada de ajuste: corrigir dado, retirar imóvel, mudar variável e completar o avaliando sem sair do checklist.
   Cada mudança refaz o modelo no lugar e mostra antes e depois. Usa os mesmos registros e histórico das telas de origem. */
(function(){
"use strict";
const IE=window.IE,CK=window.ChecklistModelo;if(!IE||!CK)return;
const u=IE.u,esc=u.esc,num=u.num,nd=(v,d=0)=>v==null||!Number.isFinite(v)?"–":v.toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d}),br=v=>v==null?"":String(v).replace(".",",");
const FORMA={nenhuma:"Direta (x)",ln:"ln(x)",raiz:"√x",inversa:"1/x",quadrado:"x²"},MOTIVOS=["Área ou preço errado no anúncio","Imóvel não comparável","Anúncio repetido"];
const E={proj:null,abertos:new Set(),painel:null,sel:null,antes:null,pilha:[],erro:"",rodando:false};
function doProjeto(){if(E.proj!==IE.P){Object.assign(E,{proj:IE.P,abertos:new Set(),painel:null,sel:null,antes:null,pilha:[],erro:"",rodando:false})}return E}
const amostra=id=>IE.P.amostras.find(a=>String(a.id)===String(id));
const indep=()=>IE.P.variaveis.filter(v=>v.papel==="independente");
const lerAv=k=>{const A=IE.P.avaliando;return k in A?A[k]:(A.extras||{})[k]};
function gravarAv(k,v){const A=IE.P.avaliando;if(k in A)A[k]=v;else(A.extras=A.extras||{})[k]=v;if(k==="padrao")A.padrao_id="personalizado";if(k==="conservacao")A.conservacao_cod=""}
/* campos de origem das variáveis do modelo (a derivada depende de duas colunas) */
const origens=()=>[...new Set(indep().flatMap(v=>v.tipo==="derivada"?[(v.derivada||{}).a,(v.derivada||{}).b]:[v.campo]))].filter(k=>k&&!["valor_total","valor_unitario"].includes(k));
function medida(m){const R=m.R,O=R.observacoes,x=R.estimativa,c=CK.contar(R.checklist,IE.estadoChecklist(R)),r=O.map(o=>Math.abs(o.relativo??0));
 return{n:R.modelo.n,k:R.modelo.k,r2:R.modelo.r2_ajustado,rever:c.rever,erro:100*Math.max(...r),central:x?x.escala_original.estimativa:null}}
/* ---------- refazer no lugar ---------- */
let atual=null; /* {m, el, refaz, item} da tela aberta */
const rolador=el=>{for(let p=el.parentElement;p;p=p.parentElement)if(/auto|scroll/.test(getComputedStyle(p).overflowY)&&p.scrollHeight>p.clientHeight)return p;return document.scrollingElement};
async function roda(desfaz,tipo,texto){
 const at=atual;if(!at||E.rodando)return;
 const ref=E.item&&at.el.querySelector(`[data-item="${E.item}"]`)||at.el.querySelector(".bc"),y=ref.getBoundingClientRect().top,rol=rolador(at.el),item=ref.dataset.item;
 if(desfaz)E.pilha.push({desfaz,texto,antes:E.antes});
 E.antes=tipo==="desfazer"?null:{...medida(at.m),texto};E.erro="";E.rodando=true;at.el.classList.add("bc-rodando");
 const st=at.el.querySelector("[data-bc-st]");if(st)st.textContent="Refazendo o modelo…";
 let erro="";try{await at.refaz()}catch(e){erro=e.message||"Não foi possível refazer o modelo."}
 E.rodando=false;if(E.proj!==IE.P||!atual||!atual.el.isConnected)return;
 atual.el.classList.remove("bc-rodando");
 if(erro){E.erro=erro;pinta();atual.el.querySelector(".bc").scrollIntoView({block:"nearest"});return}
 if(E.sel!=null){const p=atual.el.querySelector(`[data-item="${E.item}"] circle[data-ck="${CSS.escape(String(E.sel))}"]`);if(p)p.dispatchEvent(new MouseEvent("click",{bubbles:true}));else E.sel=null}
 const novo=item&&atual.el.querySelector(`[data-item="${item}"]`)||atual.el.querySelector(".bc");rol.scrollTop+=novo.getBoundingClientRect().top-y}
/* dados das amostras: usa o desfazer que o projeto já tem */
function mudouDados(texto){const l=IE.undo.at(-1);roda(()=>{if(IE.undo.at(-1)!==l){u.toast("Houve outra mudança depois desta. Desfaça na Base amostral.",true);return false}IE.desfazer()},"dados",texto)}
function mudaConfig(texto,f){const P=IE.P,v=JSON.stringify(P.variaveis),a=JSON.stringify(P.avaliando);f();P.historico_projeto.push({t:u.agora(),tipo:"modelo",nota:"Ajuste: "+texto});IE.salvar();
 roda(()=>{P.variaveis=JSON.parse(v);P.avaliando=JSON.parse(a);P.historico_projeto.push({t:u.agora(),tipo:"modelo",nota:"Desfeito: "+texto});IE.salvar()},"config",texto)}
function desfazer(){const p=E.pilha.at(-1);if(!p||E.rodando||p.desfaz()===false)return;E.pilha.pop();roda(null,"desfazer",p.texto)}
/* ---------- campos ---------- */
function campo(k,v,ph){const d=IE.colDef(k),vr=IE.P.variaveis.find(x=>x.campo===k),mapa=vr&&vr.mapa&&Object.keys(vr.mapa).length&&["ordinal","proxy"].includes(vr.tipo)?vr.mapa:null,r=`<label class="f">${esc(d.label)}`;
 if(d.tipo==="bool"||vr&&vr.tipo==="dicotomica")return r+`<select data-k="${esc(k)}" data-t="num">${[["","–"],["1","Sim"],["0","Não"]].map(([q,t])=>`<option value="${q}"${String(v===true?1:v===false?0:v??"")===q?" selected":""}>${t}</option>`).join("")}</select></label>`;
 if(d.tipo==="num")return r+`<input data-k="${esc(k)}" data-t="num" inputmode="decimal" value="${esc(br(v))}"></label>`;
 const l=[...new Set((mapa?Object.keys(mapa):IE.P.amostras.map(a=>IE.valor(a,k))).concat(v??[]).filter(x=>x!=null&&x!=="").map(String))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
 return r+`<select data-k="${esc(k)}" data-t="txt"><option value="">–</option>${l.map(x=>`<option${String(v??"")===x?" selected":""}>${esc(x)}</option>`).join("")}</select></label>`}
/* lê os campos; devolve null e marca o campo se houver número inválido */
function leitura(raiz){const o={};for(const c of raiz.querySelectorAll("[data-k]")){const s=c.value.trim();let v=s===""?null:s;if(v!=null&&c.dataset.t==="num"){v=num(s);const pos=/^(valor_total|area_)/.test(c.dataset.k);if(v==null||!Number.isFinite(v)||pos&&v<=0){const m=raiz.querySelector("[data-bc-msg]");if(m)m.textContent="Confira o número em "+IE.colDef(c.dataset.k).label+".";c.focus();return null}}o[c.dataset.k]=v}return o}
/* ---------- ficha do imóvel, ao lado do gráfico ---------- */
const gravidade={cook:o=>o.cook,relativos:o=>Math.abs(o.relativo??0)};
function ficha(host,id,item){const a=amostra(id);if(!a)return;const R=atual.m.R,o=R.observacoes.find(x=>String(x.id)===String(id));
 const ks=[...new Set(["valor_total","area_privativa",...origens()])],url=/^https?:\/\//i.test(a.url||"")?a.url:"";
 let nav="";if(o){const g=gravidade[item]||(x=>Math.abs(x.residuo_dp)),l=[...R.observacoes].sort((x,y)=>g(y)-g(x)),i=l.indexOf(o);
  nav=`<div class="bc-nav"><button type="button" data-ir="${i?esc(l[i-1].id):""}"${i?"":" disabled"}>Anterior</button><span>${i+1}º desvio de ${l.length}</span><button type="button" data-ir="${i<l.length-1?esc(l[i+1].id):""}"${i<l.length-1?"":" disabled"}>Próximo</button></div>`}
 host.innerHTML=`<div class="bc-cab"><b>Imóvel #${esc(a.id)}${a.bairro?" · "+esc(a.bairro):""}</b>${url?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Ver anúncio</a>`:""}<button type="button" class="bc-x" data-fecha aria-label="Fechar">✕</button></div>
 ${o&&o.estimado_original!=null?`<p>O modelo estima <b>${nd(o.estimado_original)}</b> e o anúncio diz <b>${nd(o.observado_original)}</b> ${esc(R.unidade_y||"")}. Diferença de ${nd(100*(o.relativo??0),1)}%.</p>`:""}
 <form><div class="bc-campos">${ks.map(k=>campo(k,IE.valor(a,k))).join("")}</div><p class="bc-msg" data-bc-msg role="alert"></p>
 <div class="bc-bts"><button class="pri">Salvar e refazer</button>${a.usar?'<button type="button" data-tirar>Retirar do modelo</button>':'<button type="button" data-volta>Devolver ao modelo</button>'}</div>
 <div class="bc-motivo" hidden><p>Por que retirar? O motivo fica no histórico. Erro grande, sozinho, não é motivo.</p><div class="bc-bts">${MOTIVOS.map(t=>`<button type="button" data-mot="${t}">${t}</button>`).join("")}</div><div class="bc-outro"><input data-outro placeholder="Outro motivo" aria-label="Outro motivo"><button type="button" data-mot="">Retirar</button></div></div></form>${nav}`;
 const f=host.querySelector("form"),msg=host.querySelector("[data-bc-msg]");
 f.oninput=()=>{msg.textContent="";const v=num(f.querySelector('[data-k="valor_total"]').value),ar=num(f.querySelector('[data-k="area_privativa"]').value);msg.dataset.u=v>0&&ar>0?"R$ "+nd(v/ar,2)+" por m²":""};f.oninput();
 f.onsubmit=e=>{e.preventDefault();if(E.rodando)return;const x=leitura(f);if(!x)return;const l=[];for(const k in x){const de=IE.valor(a,k);if(typeof x[k]==="number"?num(de)!==x[k]:(de??"")!==(x[k]??""))IE.setVal(a,k,x[k],l)}
  if(!l.length){msg.textContent="Nada mudou.";return}E.sel=a.id;IE.commit(l);mudouDados("imóvel #"+a.id+" corrigido")};
 host.onclick=e=>{const q=s=>e.target.closest(s);let b;if(q("[data-fecha]")){host.remove();E.sel=null;return}if(E.rodando)return;
  if(q("[data-tirar]")){const m=host.querySelector(".bc-motivo");m.hidden=!m.hidden;return}
  if(b=q("[data-mot]")){const t=(b.dataset.mot||host.querySelector("[data-outro]").value).trim();if(!t){host.querySelector("[data-outro]").focus();return}E.sel=null;IE.definirUsar([a.id],false,t);mudouDados("imóvel #"+a.id+" retirado");return}
  if(q("[data-volta]")){E.sel=null;IE.definirUsar([a.id],true);mudouDados("imóvel #"+a.id+" devolvido");return}
  if(b=q("[data-ir]")){const c=atual.el.querySelector(`[data-item="${item}"] circle[data-ck="${CSS.escape(b.dataset.ir)}"]`);if(c){const y=b.getBoundingClientRect().top,r=rolador(atual.el);c.dispatchEvent(new MouseEvent("click",{bubbles:true}));const n=atual.el.querySelector(`.bc-ficha [data-ir]`);if(n)r.scrollTop+=n.getBoundingClientRect().top-y}}};
 host.onkeydown=e=>{if(e.key==="Enter"&&e.target.matches("[data-outro]")){e.preventDefault();host.querySelector('[data-mot=""]').click()}}}
function aoPonto(id,f,b){const li=b.closest("[data-item]"),fig=b.closest("figure")||li.querySelector(".ck-graf figure")||f;atual.el.querySelectorAll(".bc-ficha").forEach(x=>x.remove());
 E.sel=id;E.item=li.dataset.item;const h=document.createElement("div");h.className="bc-ficha";
 /* tela larga: ao lado do gráfico, no alto da coluna de texto; estreita: logo abaixo do gráfico tocado */
 const txt=li.querySelector(".ck-txt"),graf=li.querySelector(".ck-graf"),lado=txt&&txt.getBoundingClientRect().left>=graf.getBoundingClientRect().right-1&&fig===graf.querySelector("figure");
 if(lado)txt.prepend(h);else fig.after(h);ficha(h,id,E.item);if(!E.rodando)h.scrollIntoView({block:"nearest"})}
/* ---------- painéis da barra ---------- */
function pVariaveis(){const P=IE.P,R=atual.m.R,dep=P.variaveis.find(v=>v.papel==="dependente"),p={};R.matriz.colunas.forEach((c,i)=>(p[c.origem]=p[c.origem]||[]).push(R.modelo.p_valores[i+1]));
 const sel=(v,i)=>["continua","discreta","derivada","proxy","geografica"].includes(v.tipo)?`<select data-forma="${i}" aria-label="Forma de ${esc(v.nome)}">${Object.entries(FORMA).map(([k,t])=>`<option value="${k}"${(v.transformacao||"nenhuma")===k?" selected":""}>${t}</option>`).join("")}</select>`:v.tipo==="ordinal"?`<button type="button" data-escala="${i}">Editar códigos</button>`:"<span></span>";
 const lin=v=>{const i=P.variaveis.indexOf(v),q=p[v.nome]||[],pior=q.length?Math.max(...q):null;return`<li><span><b>${esc(v.nome)}</b><small${pior>.3?' class="ruim"':""}>${v===dep?"Preço":pior==null?"":"significância "+(pior<.0001?"< 0,01":nd(100*pior,2))+"%"+(q.length>1?" · "+q.length+" colunas":"")}</small></span>${sel(v,i)}${v===dep?"<span></span>":`<button type="button" data-fora="${i}">Retirar</button>`}</li>`};
 const fora=P.variaveis.filter(v=>v.papel==="ignorar"&&!["valor_total","valor_unitario"].includes(v.campo));
 return`<ul class="bc-vars">${dep?lin(dep):""}${indep().map(lin).join("")}</ul>${fora.length?`<label class="f">Incluir variável<select data-inclui><option value="">Escolha</option>${fora.map(v=>`<option value="${P.variaveis.indexOf(v)}">${esc(v.nome)}</option>`).join("")}</select></label>`:""}<p class="bc-nota">Significância até 10% serve ao Grau III, até 20% ao II e até 30% ao I. Mude uma por vez.</p>`}
function motivoFora(a){const h=[...(a.hist||[])].reverse().find(x=>x.tipo==="exclusao");return h?h.nota:"desmarcado na base"}
function pFora(){const ex=atual.m.R.matriz.excluidos,off=IE.P.amostras.filter(a=>!a.usar),lin=(id,t,b)=>`<li><span><b>${esc(atual.m.info(id))}</b><small>${esc(t)}</small></span><button type="button" data-editar="${esc(id)}">${b}</button></li>`;
 return`${ex.length?`<h4>Sem algum dado do modelo: ${ex.length}</h4><ul class="bc-fora">${ex.slice(0,40).map(e=>lin(e.id,e.motivos.join("; "),"Completar")).join("")}</ul>`:""}${off.length?`<h4>Retirados: ${off.length}</h4><ul class="bc-fora">${off.slice(0,40).map(a=>lin(a.id,motivoFora(a),"Abrir")).join("")}</ul>${off.length>40?'<p class="bc-nota">Mostrando 40. Os demais estão na Base amostral.</p>':""}`:""}${ex.length+off.length?"":"<p>Todos os imóveis do projeto estão no modelo.</p>"}`}
function pAvaliando(){const ks=origens();if(IE.P.variaveis.some(v=>v.papel==="dependente"&&v.campo==="valor_unitario")&&!ks.includes("area_privativa"))ks.unshift("area_privativa");
 return`<form data-av><p>Dados do imóvel que você está avaliando, nas variáveis deste modelo.</p><div class="bc-campos">${ks.map(k=>campo(k,lerAv(k))).join("")}</div><p class="bc-msg" data-bc-msg role="alert"></p><div class="bc-bts"><button class="pri">Salvar e refazer</button></div></form>`}
const PAINEL={vars:pVariaveis,fora:pFora,av:pAvaliando};
function faixa(){if(E.erro)return`<p class="bc-res mau">O modelo não fechou com essa mudança: ${esc(E.erro)} Os gráficos abaixo ainda são do modelo anterior.</p>`;
 const a=E.antes;if(!a)return"";const d=medida(atual.m),it=(t,x,y,f)=>`<span>${t} <b>${f(x)} → ${f(y)}</b></span>`;
 return`<p class="bc-res"><span>${esc(a.texto[0].toUpperCase()+a.texto.slice(1))}:</span>${it("R² ajustado",a.r2,d.r2,v=>nd(v,2))}${it("maior erro",a.erro,d.erro,v=>nd(v,1)+"%")}${it("para rever",a.rever,d.rever,v=>nd(v))}${a.central!=null||d.central!=null?it("valor central",a.central,d.central,v=>nd(v,Math.abs(v)<100?2:0)):""}</p>`}
function pinta(){const el=atual.el.querySelector(".bc"),m=atual.m,ex=m.R.matriz.excluidos.length,off=IE.P.amostras.filter(a=>!a.usar).length,bt=(k,t)=>`<button type="button" data-p="${k}" aria-expanded="${E.painel===k}">${t}</button>`;
 el.innerHTML=`<div class="bc-linha"><span data-bc-st role="status">${nd(m.R.modelo.n)} imóveis no modelo</span><div class="bc-bts">${bt("vars","Variáveis")}${bt("av","Avaliando"+(m.falta.length?" (falta dado)":""))}${bt("fora","Fora"+(ex+off?" ("+(ex+off)+")":""))}${E.pilha.length?'<button type="button" data-desfaz>Desfazer</button>':""}</div></div>${faixa()}${E.painel?`<div class="bc-painel">${PAINEL[E.painel]()}</div>`:""}`}
function abrePainel(k){E.painel=k;pinta();atual.el.querySelector(".bc").scrollIntoView({block:"nearest"})}
function eventos(el){
 el.onclick=e=>{const q=s=>e.target.closest(s);let b;if(E.rodando)return;const V=IE.P.variaveis;
  if(b=q("[data-p]")){E.painel=E.painel===b.dataset.p?null:b.dataset.p;return pinta()}
  if(q("[data-desfaz]"))return desfazer();
  if(b=q("[data-fora]")){const v=V[+b.dataset.fora];return mudaConfig(v.nome+" retirada",()=>{v.papel="ignorar"})}
  if(b=q("[data-escala]")){const v=V[+b.dataset.escala],a=JSON.stringify(v);return IE.escala.abrir(v,{tipo:"ordinal",salvo:()=>escala(v,a,"códigos de "+v.nome)})}
  if(b=q("[data-editar]")){let h=b.closest("li").nextElementSibling;el.querySelectorAll(".bc-ficha").forEach(x=>x.remove());h=document.createElement("li");h.className="bc-ficha";b.closest("li").after(h);E.item=null;ficha(h,b.dataset.editar)}};
 /* a escala já foi gravada na variável quando o editor avisa; refaz a foto anterior para o desfazer valer */
 function escala(v,antes,texto,papel){const novo=JSON.stringify(v),i=IE.P.variaveis.indexOf(v),por=s=>{Object.keys(v).forEach(k=>delete v[k]);Object.assign(v,JSON.parse(s))};if(i<0)return;por(antes);mudaConfig(texto,()=>{por(novo);if(papel)v.papel="independente"})}
 el.onchange=e=>{const t=e.target,V=IE.P.variaveis;if(E.rodando)return;
  if(t.dataset.forma!=null){const v=V[+t.dataset.forma];return mudaConfig(v.nome+" em "+FORMA[t.value],()=>{v.transformacao=t.value})}
  if("inclui" in t.dataset&&t.value){const v=V[+t.value],texto=v.nome+" incluída",pede=IE.escala.falta(v);
   if(!pede)return mudaConfig(texto,()=>{v.papel="independente"});
   const a=JSON.stringify(v),fim=()=>escala(v,a,texto,true);t.value="";IE.escala.abrir(v,{tipo:pede,salvo:fim,indicadoras:pede==="ordinal"?fim:null})}};
 el.onsubmit=e=>{if(!e.target.matches("[data-av]"))return;e.preventDefault();if(E.rodando)return;const x=leitura(e.target);if(!x)return;const l=Object.keys(x).filter(k=>String(lerAv(k)??"")!==String(x[k]??""));if(!l.length){e.target.querySelector("[data-bc-msg]").textContent="Nada mudou.";return}
  mudaConfig("dados do avaliando",()=>l.forEach(k=>gravarAv(k,x[k]??"")))}}
/* chamada pelo checklist do projeto a cada montagem */
IE.bancada={campo,
 /* abre o checklist já no imóvel pedido; sem número, na lista de quem ficou fora */
 abrirEm(id){doProjeto();E.pedido={id};if(id==null)E.painel="fora";else E.abertos.add("relativos");IE.ir("checklist")},
 pronto(){const p=E.pedido;if(!p||!atual)return;E.pedido=null;const c=p.id!=null&&atual.el.querySelector(`[data-item="relativos"] circle[data-ck="${CSS.escape(String(p.id))}"]`);if(c){c.closest("[data-item]").scrollIntoView();rolador(atual.el).scrollTop-=110;c.dispatchEvent(new MouseEvent("click",{bubbles:true}))}else if(p.id!=null)abrePainel("fora")},
 abertos:()=>doProjeto().abertos,aoPonto,abrePainel,mudaConfig,
 montar(el,m,refaz){doProjeto();if(!E.rodando){E.pilha=[];E.antes=null}atual={el,m,refaz};E.erro="";eventos(el.querySelector(".bc"));pinta()}};
})();
