/* Caminho principal da avaliação: botão com a próxima tela, igual no computador e no celular. */
(function(){
"use strict";
const IE=window.IE;if(!IE)return;
const NOME={avaliando:"Imóvel avaliando",pesquisa:"Pesquisa de mercado",base:"Base amostral",laboratorio:"Laboratório",modelo:"Modelagem",minuta:"Minuta",exportar:"Exportação"};
/* Para onde seguir a partir de cada tela. Telas de apoio voltam para a Modelagem. */
function proximo(id,P){if(!P)return null;const tem=P.amostras.length>0;
 switch(id){case"painel":return P.avaliando&&IE.u.num(P.avaliando.area_privativa)?(tem?"base":"pesquisa"):"avaliando";case"avaliando":case"diagnostico":return tem?"base":"pesquisa";case"pesquisa":return tem?"base":null;case"base":case"geografia":case"exploratoria":case"variaveis":return tem?"laboratorio":"pesquisa";case"laboratorio":return"modelo";case"checklist":case"modelo":case"fatores":case"custos":return"minuta";case"matriz":return"modelo";case"minuta":return"exportar"}return null}
const b=document.createElement("a");b.id="proximo";b.className="btn pri";b.hidden=true;document.querySelector("#top .save")?.after(b);
IE.on("tela",id=>{const k=proximo(id,IE.P);b.hidden=!k;if(k){b.href="#"+k;b.textContent=NOME[k]+" →";b.setAttribute("aria-label","Próxima etapa: "+NOME[k])}
 const c=document.querySelector("#tabs .phone-nav a");if(c&&k){c.href="#"+k;c.textContent=NOME[k].split(" ")[0]+" →";c.setAttribute("aria-label","Próxima etapa: "+NOME[k])}});
IE.proximaTela=proximo;
})();
