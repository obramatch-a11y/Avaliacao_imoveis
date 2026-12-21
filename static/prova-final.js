/* Prova final integradora por módulo (AV01 a AV14).
   Monta 12 questões práticas (4 cálculos, 4 múltipla escolha, 4 verdadeiro/falso) sorteando, entre as aulas do módulo,
   questões dos mesmos bancos das aulas (caso guiado, estatística, normas e Professor). Os números mudam a cada tentativa.
   Aprovação: pelo menos 9 de 12. É um treino de fixação: não é certificação, não tem reconhecimento do MEC e não substitui
   a revisão de um engenheiro de avaliações. Estado: localStorage "obramatch.academia.provasfinais.v1". */
(()=>{
"use strict";
const AP=typeof module!=="undefined"?require("./avaliacao-pratica.js"):window.AvaliacaoPratica;
const CUR=typeof module!=="undefined"?require("./curriculo.js"):window.Curriculo;
const CHAVE="obramatch.academia.provasfinais.v1";
const emb=(r,l)=>{const a=l.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
/* fontes (banco, índice) de um módulo; ignora atividades sem banco de questões (casos integrais e laboratórios) */
function fontes(mid){
  const out=[];
  for(const id of CUR.doModulo(mid)){
    let f=null;
    if(/^u\d$/.test(id))f=["guiado",+id.slice(1)];
    else if(/^s\d$/.test(id))f=["estatistica",+id.slice(1)];
    else if(/^n\d$/.test(id))f=["normas",+id.slice(1)];
    else if(/^m\d\db?$/.test(id))f=["prof:"+id,0];
    if(f&&AP.bancos[f[0]]&&AP.bancos[f[0]][f[1]])out.push(f);
  }
  return out;
}
function gerador(mid){
  const fs=fontes(mid);
  return r=>{
    const sementes=fs.map(()=>AP.H.int(r,1,999999));
    const provas=fs.map((f,k)=>AP.prova(f[1],sementes[k],f[0],r.legado));
    const ordem=emb(r,fs.map((_,k)=>k));
    const pega=(tipo,n)=>{const out=[];
      for(let volta=0;out.length<n&&volta<2;volta++)
        for(const k of ordem){if(out.length>=n)break;
          const q=provas[k].filter(x=>x.tipo===tipo)[volta];if(q)out.push(q)}
      return out};
    return[...pega("calc",4),...pega("mc",4),...pega("vf",4)];
  };
}
/* registra o banco "final:AVxx" (índice 0); exige que os bancos das aulas já estejam registrados */
function registrar(mid){const nome="final:"+mid;if(!fontes(mid).length)return null;AP.bancos[nome]=[gerador(mid)];return nome}
const api={fontes,gerador,registrar,CHAVE};
if(typeof module!=="undefined"){module.exports=api;return}
/* ---------- tela ---------- */
const root=document.createElement("section");root.id="provasFinais";
const alvo=document.querySelector("#jornada");
if(!alvo||!AP||!CUR)return;
alvo.after(root);
const ler=()=>{try{return JSON.parse(localStorage.getItem(CHAVE))||{}}catch{return {}}};
const gravar=e=>{try{localStorage.setItem(CHAVE,JSON.stringify(e))}catch{
  root.querySelector(".pf-resumo").textContent="Falha ao salvar a prova neste navegador. Não feche a página.";
}};
const h=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
let carregou=false;
async function preparar(){
  if(carregou)return;
  const todas=await AP.carregarLicoes();
  const pit=Object.values(todas).map(x=>x.pitfall);
  for(const [id,l] of Object.entries(todas))AP.registrarLicao(id,l,pit);
  carregou=true;
}
function desenhar(){
  const st=ler(),ap=CUR.modulos.filter(m=>st[m.id]?.pratica?.aprovado).length;
  root.replaceChildren();
  root.append(h("h2","Provas finais por módulo"),
    h("p","Cada prova reúne 12 questões práticas das aulas do módulo (4 cálculos, 4 de múltipla escolha e 4 de verdadeiro ou falso), com números novos a cada tentativa. Passa quem acerta 9 ou mais. É um treino para dar segurança no dia a dia; não é certificação nem substitui a revisão de um engenheiro de avaliações."),
    h("p",ap+" de "+CUR.modulos.length+" provas finais aprovadas neste navegador.","pf-resumo"));
  const lista=h("div");
  for(const m of CUR.modulos){
    const d=h("details");d.dataset.mod=m.id;
    const sm=h("summary",m.id+" · "+m.nome+(st[m.id]?.pratica?.aprovado?" · aprovada":""));
    const corpo=h("div");d.append(sm,corpo);
    d.addEventListener("toggle",async()=>{
      if(!d.open||corpo.dataset.ok)return;corpo.dataset.ok="1";
      corpo.textContent="Carregando a prova…";
      try{
        await preparar();
        const nome=registrar(m.id);
        if(!nome){corpo.textContent="Este módulo ainda não tem questões práticas suficientes para uma prova final.";return}
        const est={pratica:{0:ler()[m.id]?.pratica}};
        if(!est.pratica[0])delete est.pratica[0];
        const salvar=()=>{const e=ler();e[m.id]={pratica:est.pratica[0]};gravar(e)};
        const box=AP.montar(corpo,0,est,salvar,()=>{const q=ler();sm.textContent=m.id+" · "+m.nome+" · aprovada";root.querySelector(".pf-resumo").textContent=CUR.modulos.filter(x=>q[x.id]?.pratica?.aprovado).length+" de "+CUR.modulos.length+" provas finais aprovadas neste navegador."},nome,
          {titulo:"Prova final · "+m.id+" · 12 questões",intro:"Reúne situações das aulas de "+m.nome+". 4 cálculos (os números mudam a cada tentativa), 4 de múltipla escolha e 4 de verdadeiro ou falso. Aprovação com pelo menos 9 acertos em 12."});
        corpo.replaceChildren(box);
      }catch{corpo.textContent="Não foi possível carregar a prova agora. Recarregue a página e tente de novo.";corpo.dataset.ok=""}
    });
    lista.append(d);
  }
  root.append(lista);
}
desenhar();
})();
