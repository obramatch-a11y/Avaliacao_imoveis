/* Checklist do modelo dentro do projeto: bloco no alto da Modelagem, tela própria, caminhos simulados e conferência do laudo. */
(function(){
"use strict";
const IE=window.IE,CK=window.ChecklistModelo;if(!IE||!CK)return;
const esc=IE.u.esc,nd=(v,d=0)=>v==null?"–":v.toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d});
/* Hipóteses valem para o projeto. O "conferi" vale só para o modelo em que foi marcado. Nada disso altera o cálculo. */
function estado(R){const P=IE.P,c=P.checklist=P.checklist||{meta:"II",hipoteses:{},vistos:{},laudo:{}};
 if(c.assinatura!==R.matriz.assinatura){c.assinatura=R.matriz.assinatura;c.vistos={}}c.hipoteses=c.hipoteses||{};c.laudo=c.laudo||{};return c}
IE.estadoChecklist=estado;
const guarda=()=>IE.salvar(true,true);
/* ---------- laudo: observações e erros comuns ---------- */
function documentos(R){const P=IE.P,us=P.amostras.filter(a=>a.usar),tem=(a,k)=>{const v=IE.valor(a,k);return v!=null&&v!==""},ind=P.variaveis.filter(v=>v.papel==="independente"),usa=k=>ind.some(v=>v.campo===k);
 const semEnd=us.filter(a=>!tem(a,"endereco")).length,semFonte=us.filter(a=>!tem(a,"fonte")&&!tem(a,"url")).length,ofertas=us.filter(a=>/venda|transa/i.test(String(IE.valor(a,"natureza")||""))).length===0;
 const casas=us.filter(a=>/casa/i.test(String(IE.valor(a,"tipo")||""))).length>us.length/2,cod=ind.filter(v=>["ordinal","dicotomica","nominal","proxy"].includes(v.tipo)&&!String(v.justificativa||v.descricao||"").trim()),ln=R.checklist.transformacao_dependente==="ln",l=[];
 l.push([ln?"atencao":"ok","Forma do preço",ln?"O preço está em ln. O curso recomenda evitar isso em laudo de credenciamento. A norma não proíbe. Compare com raiz e inversa em “Testar caminhos”.":"O preço não usa ln."]);
 l.push([R.estimativa?"ok":"rever","Dados do avaliando",R.estimativa?"Preenchidos, com projeção calculada.":"Faltam dados do avaliando para projetar o valor."]);
 l.push([semEnd||semFonte?"rever":"ok","Endereço e fonte de cada imóvel",semEnd||semFonte?`${semEnd} sem endereço e ${semFonte} sem fonte, de ${us.length} usados.`:`Os ${us.length} imóveis usados têm endereço e fonte.`]);
 l.push([cod.length?"atencao":"ok","Critério das variáveis por categoria",cod.length?"Escreva o critério de enquadramento de: "+cod.map(v=>v.nome).join(", ")+".":"Nenhuma variável por categoria sem critério."]);
 if(casas)l.push([usa("area_construida")&&usa("area_territorial")?"ok":"rever","Casas: duas áreas no modelo",usa("area_construida")&&usa("area_territorial")?"Área construída e área do terreno estão no modelo.":"A amostra é de casas. Use área construída e área do terreno."]);
 l.push([ofertas?"atencao":"ok","Amostra só de ofertas",ofertas?"Todos os dados são ofertas. Anúncio costuma ter margem de negociação. Você pode descontá-la no campo de arbítrio, até 15%, com fonte para o percentual (pesquisa local ou índice setorial). Quem adota valor diferente da tendência central não alcança o Grau III.":"Há venda efetiva na amostra."]);
 [["matricula","Conferi a matrícula. Diferença entre área documentada e área real foi informada ao contratante e está no laudo"],["fotos","A vistoria tem pelo menos seis fotos, incluindo fachada, cômodos e áreas comuns. Se não houve acesso, o laudo declara situação paradigma"],["telefone","Nome e telefone de cada informante estão na tabela de dados"],["itens","O laudo segue a itemização da seção 10 da NBR 14653-2"],["memoria","A memória de cálculo e os dados foram anexados"],["liquidez","A liquidez é a mesma na capa e no corpo do laudo"]].forEach(([k,t])=>l.push(["manual",t,"",k]));return l}
function blocoLaudo(el,R,E){const S={ok:["ok","✓","Certo"],atencao:["atencao","!","Atenção"],rever:["rever","✕","Rever"]};
 el.innerHTML=`<section class="ck-sec"><h3>Antes de entregar o laudo</h3><p>Observações e erros comuns de quem confere laudos. Os itens com caixa só você pode marcar.</p><ul class="ck-doc">${documentos(R).map(([s,t,d,k])=>s==="manual"?`<li><label><input type="checkbox" data-laudo="${k}"${E.laudo[k]?" checked":""}><span>${t}</span></label></li>`:`<li><span class="ck-sit ${S[s][0]}"><span aria-hidden="true">${S[s][1]}</span>${S[s][2]}</span><div><b>${t}</b><p>${esc(d)}</p></div></li>`).join("")}</ul></section>`;
 el.onchange=e=>{const k=e.target.dataset.laudo;if(k){E.laudo[k]=e.target.checked;guarda()}}}
/* ---------- caminhos simulados ---------- */
async function caminhos(el,m,E){el.innerHTML='<p class="note" role="status">Testando outras formas do modelo…</p>';const P=IE.P;
 try{const r=await fetch("/api/checklist/caminhos",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({registros:m.payload.registros,variaveis:m.payload.variaveis,ids_usados:m.payload.ids_usados,avaliando:m.payload.avaliando,meta:E.meta||"II"})}),j=await r.json();if(!el.isConnected||P!==IE.P)return;if(!r.ok)throw new Error(j.erro);
  const lin=(c,i)=>`<tr><td><b>${esc(c.titulo)}</b>${c.tipo==="diagnostico"?"<br><small>Só para ver o efeito. Para retirar um imóvel, toque nele num gráfico e registre o motivo.</small>":""}</td><td data-t="Para rever" class="n">${c.rever}</td><td data-t="Atenção" class="n">${c.atencao}</td><td data-t="Normalidade" class="n">${c.normalidade.map(v=>nd(v)).join(" / ")}</td><td data-t="R² ajustado" class="n">${nd(c.r2_ajustado,2)}</td><td data-t="Valor central" class="n">${nd(c.estimativa)}</td><td data-t="">${i==null?"Modelo atual":c.tipo==="diagnostico"?"":`<button type="button" data-usar="${i}">Usar este</button>`}</td></tr>`;
  el.innerHTML=`<section class="ck-sec"><h3>Caminhos testados</h3><p>Cada linha refaz o modelo com uma mudança. Menos itens para rever é melhor, mas a escolha precisa fazer sentido no mercado. A normalidade ideal é 68 / 90 / 95.</p><div class="ck-cam"><table><thead><tr><th>Mudança</th><th class="n">Rever</th><th class="n">Atenção</th><th class="n">Normalidade</th><th class="n">R² aj.</th><th class="n">Valor central</th><th></th></tr></thead><tbody>${lin(j.atual)}${j.caminhos.map(lin).join("")}</tbody></table></div></section>`;
  el.onclick=e=>{const b=e.target.closest("[data-usar]");if(!b)return;const c=j.caminhos[+b.dataset.usar];if(!confirm("Usar no projeto: "+c.titulo+"?\n\nO modelo será ajustado de novo. Você pode desfazer."))return;
   IE.bancada.mudaConfig(c.titulo,()=>P.variaveis.forEach(v=>{if(c.muda&&v.nome in c.muda)v.transformacao=c.muda[v.nome];if(c.retira===v.nome)v.papel="ignorar"}))}
 }catch(e){if(el.isConnected)el.innerHTML=`<p class="warnbox">${esc(e.message||"Não foi possível testar agora.")}</p>`}}
/* botão que abre, na barra de ajuste, o que resolve aquele item */
const ATALHO={quantidade:"vars",r2:"vars",regressores:"vars",f:"vars",modelo:"vars",hipoteses:"vars",correlacoes:"vars",maximos:"vars",normalidade:"vars",homocedasticidade:"vars",relativos:"vars",micronumerosidade:"vars",precisao:"av",extrapolacao:"av"};
const atalho=id=>ATALHO[id]?`<p class="ck-acoes" style="margin-top:14px"><button type="button" data-atalho="${ATALHO[id]}">${ATALHO[id]==="av"?"Dados do avaliando":"Mudar variáveis"}</button></p>`:"";
function monta(el,m,completo,refaz){const E=estado(m.R);el.classList.add("ck-proj");
 el.innerHTML=`${completo?"":'<h3 style="margin-top:0">Checklist do modelo</h3>'}<p class="note">Toque num item para ver o gráfico. Toque num imóvel do gráfico para corrigir ou retirar aqui mesmo: o modelo se refaz sozinho.${m.falta.length?" Para projetar o valor, falta no avaliando: "+esc(m.falta.join(", "))+".":""}</p><div class="bc" role="region" aria-label="Ajustar o modelo"></div><div data-ck-l></div><div class="ckm" data-ck-c></div><div class="ckm" data-ck-d></div>`;
 const l=el.querySelector("[data-ck-l]"),c=el.querySelector("[data-ck-c]"),d=el.querySelector("[data-ck-d]");
 IE.bancada.montar(el,m,refaz);
 CK.montar(l,{abertos:IE.bancada.abertos(),aoPonto:IE.bancada.aoPonto,atalho,R:m.R,estado:E,info:m.info,chave:completo?"t":"m",aoMudar:guarda,acoes:'<button type="button" class="pri" data-cam>Testar caminhos</button><button type="button" data-treino>Treinar na Academia</button>'});
 IE.bancada.pronto();
 l.addEventListener("click",e=>{const a=e.target.closest("[data-atalho]");if(a)return IE.bancada.abrePainel(a.dataset.atalho);if(e.target.closest("[data-cam]")){caminhos(c,m,E);c.scrollIntoView({block:"nearest"})}else if(e.target.closest("[data-treino]"))location.href="/static/estudo.html#decidir"});
 if(completo)blocoLaudo(d,m.R,E);else d.innerHTML='<p style="margin-top:14px"><a href="#checklist">Abrir em tela cheia, com a conferência do laudo</a></p>'}
IE.checklistModelagem=(el,m)=>{if(m.R.checklist)monta(el,m,false,m.refaz)};
IE.SUB.splice(IE.SUB.indexOf("modelo")+1,0,"checklist");IE.SUBN.checklist="Checklist do modelo";
IE.registrar("checklist","Checklist do modelo",async v=>{const P=IE.P;
 v.innerHTML='<div class="page"><h2>Checklist do modelo</h2><div data-ck-r><p class="note" role="status">Ajustando o modelo…</p></div></div>';const r=v.querySelector("[data-ck-r]");
 const vazio=(t,h,b)=>r.innerHTML=`<div class="infobox">${esc(t)} <a href="#${h}">${b}</a></div>`;
 if(!P.amostras.some(a=>a.usar))return vazio("Este projeto ainda não tem imóveis em uso.","base","Abrir a base amostral");
 if(!P.variaveis.some(x=>x.papel==="independente"))return vazio("Escolha as variáveis do modelo.","variaveis","Abrir variáveis");
 try{const m=await IE.modeloAtual();if(!r.isConnected||P!==IE.P)return;r.className="card";const refaz=async()=>{const n=await IE.modeloAtual();if(r.isConnected&&P===IE.P)monta(r,n,true,refaz)};monta(r,m,true,refaz)}catch(e){if(r.isConnected)vazio(e.message||"Não foi possível ajustar o modelo.","modelo","Abrir a modelagem")}});
})();
