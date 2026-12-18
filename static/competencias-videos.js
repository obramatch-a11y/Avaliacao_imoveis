/* Navegação para fontes públicas complementares. A validação audiovisual permanece pendente.
   Não altera o catálogo de trechos aprovados nem carrega YouTube sem ação do aluno. */
(()=>{
"use strict";
const map={amostra:["39WzfSxVP7A"],regressao:["nk2CQITm_eo"],intervalos:["QkTl-jj8Qbo"],diagnostico:["IOj-egKmDNE"],inferencia:["nk2CQITm_eo"],norma:["6XWnJk-Uk4I","eB10F7-myYI"],vistoria:["MMjRrM-JFh4"],renda:["SH-rz7m3Qzo"],defesa:["eB10F7-myYI"]};
let cache;
async function mount(topic){
 const root=document.getElementById("video-opcional");
 root.replaceChildren();root.hidden=true;
 const ids=map[topic]||[];
 if(!ids.length)return;
 try{
   const data=await(cache||=(fetch("/static/triagem-videos.json?v=2").then(r=>{if(!r.ok)throw Error();return r.json()})));
   if(document.getElementById("tema").value!==topic)return;
   const selected=data.filter(v=>ids.includes(v.id));
   if(!selected.length)return;
   const el=(tag,text,parent)=>{const n=document.createElement(tag);n.textContent=text;parent.append(n);return n};
   el("summary","Videoaulas complementares em revisão",root);
   el("p","Links opcionais, sem aprovação audiovisual. O conteúdo escrito é suficiente para resolver o treino. Abra apenas se desejar.",root);
   selected.forEach(v=>{
     el("h3",v.title,root);el("p",v.channel+" · "+(v.duration?Math.floor(v.duration/60)+" min "+v.duration%60+" s":v.durationApproxMinutes?"aprox. "+v.durationApproxMinutes+" min":"duração integral não confirmada"),root);
     if(v.authorChapter)el("p","Capítulos indicados pelo canal: "+Math.floor(v.authorChapter.start/60)+":"+String(v.authorChapter.start%60).padStart(2,"0")+" a "+Math.floor(v.authorChapter.end/60)+":"+String(v.authorChapter.end%60).padStart(2,"0")+". Revisão de som e imagem pendente.",root);
     if(v.beforeDraft)el("p","Antes: "+v.beforeDraft,root);
     const a=el("a","Abrir no YouTube",root);a.href=v.url+(v.authorChapter?"&t="+v.authorChapter.start+"s":"");a.target="_blank";a.rel="noopener noreferrer";
     if(v.afterDraft)el("p","Depois: "+v.afterDraft,root);
   });root.hidden=false;
 }catch{ /* a prática não depende do vídeo */ }
}
window.CompetenciasVideos={mount};
})();
