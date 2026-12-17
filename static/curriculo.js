/* Fonte única da matriz curricular da Academia (14 módulos canônicos, IDs estáveis AV01–AV14).
   Os identificadores já gravados pelos alunos (m01…m16b, u0…, s0…, lab0…, c0…) não mudam:
   esta tabela apenas diz a qual módulo cada atividade pertence. Nenhuma migração apaga dados. */
(()=>{
"use strict";
const modulos=[
 ["AV01","Fundamentos da engenharia de avaliações",20,"Delimitar objeto, objetivo, finalidade e data de referência"],
 ["AV02","Normas, legislação e ética",25,"Distinguir exigência normativa, condição contratual e responsabilidade"],
 ["AV03","Vistoria e caracterização",25,"Confrontar documentos e campo; registrar restrições e estado de conservação"],
 ["AV04","Pesquisa imobiliária e segmentação",30,"Planejar coleta, separar segmentos e tratar ofertas"],
 ["AV05","Estatística descritiva e exploratória",35,"Resumir e explorar a amostra antes de modelar"],
 ["AV06","Inferência e regressão",45,"Estimar coeficientes, testes e intervalos"],
 ["AV07","Base amostral e saneamento",30,"Auditar duplicatas, ausências e unidades com rastreabilidade"],
 ["AV08","Modelagem múltipla",40,"Especificar variáveis, transformações e comparar modelos"],
 ["AV09","Diagnóstico e validação de modelos",40,"Resíduos, influência, colinearidade, extrapolação e validação"],
 ["AV10","Método comparativo e fatores",25,"Homogeneizar com fatores de origem e direção explícitas"],
 ["AV11","Método evolutivo e engenharia de custos",35,"Terreno, reedição, depreciação, SINAPI/CUB e comercialização"],
 ["AV12","Involutivo e capitalização da renda",20,"Fluxos, taxas, vacância e sensibilidade"],
 ["AV13","Laudo, fundamentação e precisão",20,"Enquadrar, redigir e conciliar evidências"],
 ["AV14","Residência, revisão e defesa",30,"Conduzir uma demanda completa e defender a conclusão"]
].map(([id,nome,horas,produto])=>({id,nome,horas,produto}));
/* Atividade → módulo. Comentários indicam conteúdo dos 16 módulos antigos preservado em outro módulo. */
const atividades={
 // Professor (32 lições, antigos M01–M16)
 m01:"AV01",m01b:"AV01",m02:"AV07",m02b:"AV07",m03:"AV04",m03b:"AV04",m04:"AV03",m04b:"AV03",
 m05:"AV05",m05b:"AV05",m06:"AV06",m06b:"AV06",m07:"AV08",m07b:"AV08",m08:"AV09",m08b:"AV09",
 m09:"AV10",m09b:"AV10",m10:"AV11",m10b:"AV11",m11:"AV12",m11b:"AV12",
 m12:"AV03",m12b:"AV03",   // antigo M12, diagnóstico de manifestações → caracterização do estado
 m13:"AV11",m13b:"AV11",   // antigo M13, reparo → custo e depreciação
 m14:"AV11",m14b:"AV11",   // antigo M14, composições SINAPI → engenharia de custos
 m15:"AV13",m15b:"AV13",   // antigo M15, precisão → enquadramento no laudo
 m16:"AV14",m16b:"AV14",   // antigo M16, integração → residência e defesa
 // Caso guiado (estudo.html)
 u0:"AV01",u1:"AV07",u2:"AV08",u3:"AV07",u4:"AV06",u5:"AV09",u6:"AV09",u7:"AV13",u8:"AV13",u9:"AV14",
 // Aulas de estatística
 s0:"AV05",s1:"AV05",s2:"AV06",s3:"AV08",s4:"AV06",s5:"AV06",s6:"AV09",s7:"AV09",s8:"AV08",s9:"AV06",
 // Oficinas V6
 lab0:"AV03",lab1:"AV10",lab2:"AV12",lab3:"AV12",lab4:"AV11",lab5:"AV13",lab6:"AV13",lab7:"AV09",lab8:"AV10",
 // Normas, legislação e ética (aulas próprias do AV02)
 n0:"AV02",n1:"AV02",n2:"AV02",n3:"AV02",n4:"AV02",n5:"AV02",
 // Casos integrais (decisões éticas também contam para AV02)
 c0:"AV10",c1:"AV10",c2:"AV04",c3:"AV04",c4:"AV11",c5:"AV11",c6:"AV07",c7:"AV09",c8:"AV12",c9:"AV14"
};
const extras={AV02:["c0","c3","c5"]}; // decisões críticas de responsabilidade profissional
const modulo=id=>modulos.find(m=>m.id===atividades[id])||null;
const doModulo=mid=>[...Object.keys(atividades).filter(k=>atividades[k]===mid),...(extras[mid]||[])];
/* Lê os estados já gravados (não altera nenhum). Retorna, por módulo, atividades tentadas e aprovadas. */
function progresso(d={},right=[]){
  const ok={},tent={};
  const mark=(id,pass)=>{tent[id]=true;if(pass)ok[id]=true};
  for(const [i,a] of Object.entries(d.guiado?.answers||{}))mark("u"+i,a===right[i]);
  for(const [i,a] of Object.entries(d.estatistica?.answers||{}))mark("s"+i,a===1-i%2);
  for(const h of d.v6?.history||[])if(h.lab!=null)mark("lab"+h.lab,h.correct);
  for(const [i,ok2] of Object.entries(d.normas?.result||{}))mark("n"+i,ok2===true);
  for(const [i,c] of Object.entries(d.casos?.cases||{}))if(c.history?.length){const v=c.history.filter(h=>h.nivel!=="guiado").at(-1);mark("c"+i,!!v?.pass)}
  const last=new Map();for(const h of d.professor||[])last.set(h.id,h);
  for(const [id,h] of last)mark(id,h.pass);
  return modulos.map(m=>{const ids=doModulo(m.id);
    return {...m,total:ids.length,tentadas:ids.filter(i=>tent[i]).length,aprovadas:ids.filter(i=>ok[i]).length}});
}
const api={modulos,atividades,modulo,doModulo,progresso,horas:modulos.reduce((s,m)=>s+m.horas,0)};
if(typeof module!=="undefined")module.exports=api;
if(typeof window!=="undefined")window.Curriculo=api;
})();
