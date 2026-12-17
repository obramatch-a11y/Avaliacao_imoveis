/* Mostra o vídeo indicado como cartão visível (miniatura + play), em vez de uma linha fechada.
   Reaproveita o catálogo static/videoaulas.json e mantém o painel completo do OMVideos abaixo. */
(()=>{
"use strict";
if(!window.OMVideos)return;
let catalogo;
const carregar=()=>catalogo||=fetch("/static/videoaulas.json").then(r=>r.ok?r.json():null).catch(()=>null);
const mmss=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
function cartao(v,compacto){
  const c=v.chapters?.[0]||{start:0,end:v.duration},min=Math.max(1,Math.round((c.end-c.start)/60));
  const card=el("article","vd-card"+(compacto?" vd-compacto":""));
  const tela=el("button","vd-tela");tela.type="button";tela.setAttribute("aria-label","Assistir trecho: "+v.title);
  /* Capa local: nada é carregado do YouTube antes do clique do aluno. */
  const capa=el("span","vd-capa");capa.append(el("small",null,"AV"+String(v.module).padStart(2,"0")),el("strong",null,v.topic||v.title));
  tela.append(capa,el("span","vd-play","▶"),el("span","vd-tempo",mmss(c.start)+"–"+mmss(c.end)));
  const info=el("div","vd-info");
  info.append(el("small","vd-rotulo","Videoaula · trecho de "+min+" min"),el("h4",null,v.title),el("p","vd-autor",(v.teacher||v.channel||"").replace(/ \(.*\)$/,"")));
  if(v.before)info.append(el("p","vd-pergunta","Enquanto assiste, pense: "+v.before));
  const fonte=el("a","vd-link","Abrir no YouTube");fonte.href="https://www.youtube.com/watch?v="+v.id+"&t="+c.start+"s";fonte.target="_blank";fonte.rel="noopener";
  info.append(fonte);
  tela.onclick=()=>{
    const f=el("iframe");f.allow="autoplay; encrypted-media; picture-in-picture";f.allowFullscreen=true;f.title=v.title;
    f.src="https://www.youtube-nocookie.com/embed/"+v.id+"?start="+c.start+"&end="+c.end+"&autoplay=1&rel=0";
    const box=el("div","vd-tela vd-ativo");box.append(f);tela.replaceWith(box);
    if(v.summary){const d=el("p","vd-depois","Depois do vídeo: "+v.summary);info.append(d)}
  };
  card.append(tela,info);
  return card;
}
const original=window.OMVideos.mount;
window.OMVideos.mount=(parent,code,library=false)=>{
  const box=original(parent,code,library);
  if(!box||library)return box;
  box.hidden=true;
  carregar().then(rows=>{
    if(!rows){box.hidden=false;return} // sem catálogo: painel original mostra o aviso
    const alvo=String(code).replace(/^case/,"case");
    const lista=rows.filter(v=>v.links?.includes(alvo)&&v.available!==false);
    if(!lista.length)return;
    const sec=el("section","vd-destaque");
    sec.append(el("h3",null,lista.length>1?"Aprenda também em vídeo · "+lista.length+" trechos":"Aprenda também em vídeo"));
    lista.slice(0,2).forEach(v=>sec.append(cartao(v,true)));
    const antes=parent.querySelector(":scope > .task");
    (antes||box).before(sec);
    box.hidden=false;
    box.querySelector("summary").textContent="Mais recursos do vídeo · anotações e outros trechos";
  });
  return box;
};
window.OMDestaque={carregar,cartao};
})();
