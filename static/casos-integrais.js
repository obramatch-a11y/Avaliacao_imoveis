/* Dez casos integrais. Todos os clientes, imóveis, preços e documentos são FICTÍCIOS. */
(()=>{
"use strict";
const median=a=>{const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const mean=a=>a.reduce((s,v)=>s+v,0)/a.length;
function regression(x,y){const mx=mean(x),my=mean(y),sxx=x.reduce((s,v)=>s+(v-mx)**2,0),
  b=x.reduce((s,v,i)=>s+(v-mx)*(y[i]-my),0)/sxx;return {b,a:my-b*mx}}
/* decisão: [pergunta, [[opção, consequência]], índice correto, crítica] */
const D=(q,options,right,critical=false)=>({q,options,right,critical});
const cases=[
{title:"Apartamento residencial",method:"Comparativo direto",norm:"Parte 1:2019, 6.3 e 6.4 · Parte 2:2011, 8.2.1",
 request:"Lia vai decidir o preço de anúncio de um apartamento de 82 m² e pede o valor de mercado.",purpose:"Orientar venda. Valor de mercado.",
 docs:"Cópia simples da matrícula e planta. Habite-se não apresentado.",property:"82 m² privativos, 2 quartos, 1 vaga, 8 anos. Vistoria externa e interna simulada.",
 restrictions:"Data de referência e documentação atualizada a confirmar.",sketch:["Sala","Quarto","Quarto","Cozinha"],
 columns:["Dado","Área privativa m²","Preço R$","Natureza"],rows:[["A",75,390000,"venda"],["B",80,424000,"venda"],["B (2º anúncio)",80,424000,"venda"],["C",85,442000,"venda"],["D",90,495000,"venda"],["E",82,520000,"oferta"]],
 problem:"Trate repetições e use só vendas distintas. Adote, como critério do exercício, a mediana do preço unitário.",
 numbers:[["Mediana do preço unitário das vendas distintas (R$/m²)",median([390000/75,424000/80,442000/85,495000/90]),"Divida preço por área privativa, uma vez por imóvel."],["Referência para 82 m² (R$)",82*median([390000/75,424000/80,442000/85,495000/90]),"Multiplique o unitário central pela área do avaliando."]],
 decisions:[D("O dado B aparece em dois anúncios. O que fazer?",[["Contar duas vezes, há dois registros","O imóvel ganha peso dobrado e o centro da amostra se desloca sem evidência nova."],["Confirmar que é a mesma unidade, contar uma vez e guardar as duas fontes","Rastreabilidade preservada."],["Excluir os dois","Perde-se um dado válido de mercado."]],1),
  D("E é uma oferta 18% acima das vendas. Como tratar?",[["Incluir como venda","Mistura intenção de preço com transação e infla a referência."],["Apagar do arquivo","A decisão deixa de ser auditável."],["Manter registrado fora deste cálculo, com o motivo","O descarte fica explicado e pode ser revisto."]],2),
  D("Lia pede que o laudo afirme o valor sem citar a documentação pendente.",[["Aceitar para agilizar","O leitor decide sem saber de uma condição que pode mudar o valor. Entrega inaceitável."],["Declarar a pendência como premissa e limitação","A conclusão fica condicionada de forma transparente."],["Aplicar desconto de 10% e não explicar","Percentual arbitrário substitui a diligência."]],1,true)]},
{title:"Casa residencial",method:"Comparativo direto com fator de oferta",norm:"Parte 2:2011, 8.2.1 e Anexo B",
 request:"Banco simulado pede referência para uma casa de 140 m² dada em garantia.",purpose:"Garantia. Valor de mercado.",
 docs:"Matrícula e IPTU com áreas iguais.",property:"Casa térrea, 140 m² construídos, lote de 250 m², conservação regular.",
 restrictions:"O fator de oferta 0,90 é premissa didática do exercício. Em trabalho real precisa de pesquisa que o sustente.",sketch:["Sala","Quartos","Serviço","Quintal"],
 columns:["Dado","Área m²","Preço R$","Natureza"],rows:[["1",130,520000,"venda"],["2",150,630000,"venda"],["3",120,560000,"oferta"],["4",160,688000,"venda"],["5",145,725000,"oferta"]],
 problem:"Aplique 0,90 somente às ofertas e use a mediana dos unitários homogeneizados.",
 numbers:[["Mediana dos unitários homogeneizados (R$/m²)",median([4000,4200,4200,4300,4500]),"Primeiro homogeneíze a oferta, depois divida pela área."],["Referência para 140 m² (R$)",140*4200,"Unitário central vezes a área do avaliando."]],
 decisions:[D("A quais dados se aplica o fator de oferta?",[["A todos","As vendas sofrem um desconto que já está no preço efetivado."],["Somente aos preços pedidos","A direção do ajuste fica correta."],["A nenhum, sem explicar","Ofertas entram com margem de negociação embutida."]],1,true),
  D("De onde deve vir o fator em um laudo real?",[["Do costume do avaliador","Não há como outro profissional reproduzir."],["De pesquisa com pedidos e fechamentos do mesmo mercado","O fator ganha origem, data e domínio."],["De um número redondo de outra cidade","Outro mercado, sem prova de validade."]],1),
  D("A vistoria encontra uma edícula que não está na matrícula.",[["Somar a área sem comentar","O banco aceita como regular uma área sem respaldo."],["Registrar a divergência, medir e informar o tratamento adotado","O risco fica visível para quem decide."],["Ignorar a edícula","O laudo descreve um imóvel diferente do vistoriado."]],1)]},
{title:"Terreno urbano",method:"Comparativo direto",norm:"Parte 2:2011, 7 e 8.2.1",
 request:"Ivo quer vender um lote residencial de 360 m².",purpose:"Venda. Valor de mercado.",
 docs:"Matrícula e consulta de zoneamento simulada: zona residencial.",property:"Lote de 360 m², 12 × 30 m, plano.",
 restrictions:"Topografia e zoneamento devem ser confirmados.",sketch:["Frente 12 m","Lote 360 m²","Fundos 12 m","30 m"],
 columns:["Lote","Área m²","Preço R$","Zona"],rows:[["P",300,255000,"residencial"],["Q",360,316800,"residencial"],["R",400,360000,"residencial"],["S",330,287100,"residencial"],["T",350,525000,"comercial de esquina"]],
 problem:"Separe o segmento e use a mediana dos unitários residenciais.",
 numbers:[["Mediana dos unitários do segmento (R$/m²)",875,"Compare apenas lotes com o mesmo potencial de uso."],["Referência para 360 m² (R$)",315000,"Unitário central vezes a área do lote."]],
 decisions:[D("O lote T vale 1.500 R$/m². Qual o tratamento?",[["Manter, amostra maior é sempre melhor","Segmento diferente contamina a referência."],["Separar e justificar pelo zoneamento e pela posição","A exclusão tem causa verificável."],["Excluir porque é o mais caro","Preço alto sozinho não justifica exclusão."]],1,true),
  D("Falta a topografia de um comparável.",[["Presumir plano","Uma premissa vira dado."],["Buscar a informação ou registrar a limitação","A incerteza fica explícita."],["Inventar um fator de 0,95","Ajuste sem evidência."]],1),
  D("O cliente informa que ouviu falar em mudança de zoneamento.",[["Avaliar com o potencial futuro","Valor apoiado em norma que não existe na data de referência."],["Conferir a legislação vigente na data e citar a proposta apenas como informação","Data de referência respeitada."],["Ignorar o assunto","Omite fato que o leitor pode precisar conhecer."]],1)]},
{title:"Imóvel comercial",method:"Comparativo direto",norm:"Parte 2:2011, 7 e 8.2.1",
 request:"Ana precisa do valor de uma loja térrea de 100 m² para partilha societária.",purpose:"Partilha. Valor de mercado.",
 docs:"Matrícula e planta. Contrato de locação encerrado.",property:"Loja térrea, frente para rua comercial, 100 m².",
 restrictions:"Fundo de comércio não integra o objeto.",sketch:["Vitrine","Salão","Depósito","Sanitário"],
 columns:["Dado","Área m²","Preço R$","Pavimento"],rows:[["L1",90,720000,"térreo"],["L2",110,924000,"térreo"],["L3",100,820000,"térreo"],["L4",100,450000,"sobreloja"]],
 problem:"Use a média dos unitários das lojas térreas.",
 numbers:[["Média dos unitários comparáveis (R$/m²)",mean([8000,8400,8200]),"Selecione o mesmo pavimento antes da média."],["Referência para a loja (R$)",820000,"Unitário médio vezes 100 m²."]],
 decisions:[D("Por que a sobreloja não entra?",[["Porque baixa o resultado","Escolha guiada pelo resultado."],["Porque o fluxo de clientes e a função a colocam em outro segmento, sem base para ajustar","Critério de comparabilidade declarado."],["Sobrelojas nunca podem ser usadas","Generalização sem base. Com dados e ajuste sustentado poderia."]],1),
  D("Um sócio quer incluir o faturamento da loja no valor do imóvel.",[["Somar o faturamento anual","Mistura empresa com imóvel."],["Delimitar o objeto ao imóvel e indicar avaliação própria para o negócio","Objeto e responsabilidade ficam claros."],["Aumentar o unitário informalmente","Ajuste oculto e sem rastro."]],1,true),
  D("Com três dados, o que declarar?",[["Precisão alta porque os valores são próximos","Proximidade em três dados não demonstra o mercado."],["A limitação da amostra e a necessidade de ampliar a pesquisa","O leitor entende o alcance da conclusão."],["Nada, a média basta","Esconde a fragilidade."]],1)]},
{title:"Benfeitorias relevantes",method:"Quantificação de custo com depreciação",norm:"Parte 2:2011, 8.3",
 request:"Um proprietário rural-urbano pede o custo depreciado das benfeitorias de um lote urbano.",purpose:"Seguro e gestão patrimonial. Custo de reedição.",
 docs:"Planta da casa e notas parciais da piscina.",property:"Casa de 180 m², piscina e 80 m de muro.",
 restrictions:"Custos unitários e percentuais de depreciação são premissas fictícias. Não são SINAPI nem CUB.",sketch:["Casa 180 m²","Piscina","Muro 80 m","Jardim"],
 columns:["Benfeitoria","Quantidade","Custo novo","Depreciação %"],rows:[["Casa",180,"R$ 2.500/m²",25],["Piscina",1,"R$ 60.000/un",40],["Muro",80,"R$ 500/m",50]],
 problem:"Calcule o custo novo de cada item, depreciado separadamente.",
 numbers:[["Custo de reedição depreciado da casa (R$)",337500,"Quantidade × custo × (1 − depreciação)."],["Total depreciado das três benfeitorias (R$)",393500,"Deprecie item a item antes de somar."]],
 decisions:[D("Aplicar um único percentual ao total é adequado?",[["Sim, simplifica","Idades e estados diferentes se misturam."],["Não, depreciar cada item com sua evidência","Cada perda fica rastreável."],["Sim, usando o maior","Subestima os itens conservados."]],1),
  D("O cliente chama esse total de valor de mercado.",[["Concordar","Custo de benfeitorias não é valor do imóvel: faltam terreno e comercialização."],["Explicar que é custo depreciado e não inclui terreno nem fator de comercialização","Evita uso indevido do resultado."],["Somar 20% e chamar de mercado","Fator sem pesquisa."]],1,true),
  D("Como comprovar quantidades?",[["Estimativa de memória","Não há como conferir."],["Medição em vistoria, plantas e fotos identificadas","Outro profissional reproduz."],["Somente o relato do dono","Fonte única e interessada."]],1)]},
{title:"Método evolutivo",method:"Evolutivo",norm:"Parte 2:2011, 8.2.4",
 request:"Caio pede o valor de uma casa em setor com poucas vendas de casas prontas.",purpose:"Venda. Valor de mercado.",
 docs:"Matrícula, planta e orçamento de reprodução simulado.",property:"Terreno de 300 m² e construção de 150 m².",
 restrictions:"Fator de comercialização 1,08 é premissa fictícia a ser demonstrada.",sketch:["Terreno 300 m²","Casa 150 m²","Recuo","Garagem"],
 columns:["Parcela","Quantidade","Unitário R$","Depreciação %"],rows:[["Terreno",300,900,0],["Construção",150,2800,20]],
 problem:"Reedição, terreno e fator de comercialização.",
 numbers:[["Custo de reedição da construção (R$)",336000,"Custo novo menos a depreciação."],["Valor pelo evolutivo (R$)",654480,"(terreno + reedição) × fator."]],
 decisions:[D("O terreno sofre a depreciação da construção?",[["Sim","Perda física da edificação aplicada ao solo."],["Não","A depreciação incide sobre a benfeitoria."],["Metade dela","Critério sem fundamento."]],1),
  D("Não há pesquisa que sustente o fator 1,08.",[["Manter e não mencionar","Parcela relevante do valor sem prova."],["Pesquisar ou declarar o fator como cenário e não concluir como valor de mercado","A conclusão acompanha a evidência."],["Escolher o fator que dá o preço pedido","Resultado dirigido. Falha ética grave."]],1,true),
  D("Que teste ajuda a defender?",[["Variar o fator e mostrar o efeito no valor","A sensibilidade fica visível."],["Aumentar casas decimais","Precisão aparente."],["Omitir a memória","Impede revisão."]],0)]},
{title:"Base com inconsistências",method:"Saneamento amostral",norm:"Parte 2:2011, 7 e 8.2.1.3",
 request:"Bia entrega uma planilha de anúncios para um apartamento de 70 m².",purpose:"Referência exploratória.",
 docs:"Planilha sem fontes completas. Uma ligação simulada confirma que o dado 6 foi vendido por R$ 424.000.",property:"70 m² privativos.",
 restrictions:"Não impute informações ausentes.",sketch:["Base bruta","Conferência","Base tratada","Cálculo"],
 columns:["ID","Área privativa m²","Área total m²","Preço R$","Observação"],rows:[[1,70,"",357000,"venda"],[2,65,"",338000,"venda"],[3,65,"",338000,"mesmo imóvel do 2"],[4,72,95,374400,"venda"],[5,"",88,400000,"sem área privativa"],[6,80,"",424,"preço digitado em milhares"],[7,75,"",390000,"venda"]],
 problem:"Monte a base tratada e calcule a mediana dos unitários privativos.",
 numbers:[["Quantos dados válidos e distintos?",5,"Trate duplicata, área ausente e unidade de preço separadamente."],["Referência para 70 m² (R$)",364000,"Mediana dos unitários privativos vezes 70."]],
 decisions:[D("Dado 4: qual área usar?",[["A total, é maior","Unitário incomparável com os demais."],["A privativa, a mesma natureza dos outros","Medidas coerentes."],["A média das duas","Grandeza sem significado."]],1),
  D("Dado 5 sem área privativa.",[["Estimar pela proporção do dado 4","Cria dado que ninguém observou."],["Diligenciar e, sem resposta, deixar fora com motivo","Nada é inventado."],["Usar a área total","Mistura definições."]],1,true),
  D("Dado 6 corrigido de 424 para 424.000.",[["Corrigir sem registro","Ninguém sabe que o original era outro."],["Corrigir após confirmação, preservando o original e a fonte","Alteração auditável."],["Excluir por ser outlier","Perde dado que a diligência recuperou."]],1)]},
{title:"Modelo com problemas estatísticos",method:"Regressão linear",norm:"Parte 2:2011, Anexo A",
 request:"Davi pede revisão de um relatório com R² de 0,9999 para uma unidade de 85 m².",purpose:"Auditoria de modelo.",
 docs:"Relatório de terceiro usa o preço por m² como variável explicativa do preço.",property:"85 m². O relatório também estima uma unidade de 130 m².",
 restrictions:"Amostra de cinco dados serve só ao treino. É insuficiente para um laudo.",sketch:["Dados","Modelo","Resíduos","Domínio"],
 columns:["Área m²","Preço R$ mil"],rows:[[60,312],[70,355],[80,405],[90,448],[100,500]],
 problem:"Refaça sem a variável que usa o próprio preço: regressão simples do preço pela área.",
 numbers:[["Inclinação do modelo refeito (R$ por m²)",Math.round(regression([60,70,80,90,100],[312,355,405,448,500]).b*1000),"Mínimos quadrados. Atenção: a tabela está em milhares."],["Previsão para 85 m² (R$)",Math.round((r=>r.a+r.b*85)(regression([60,70,80,90,100],[312,355,405,448,500]))*1000),"Intercepto + inclinação × 85."]],
 decisions:[D("Por que o R² de 0,9999 não aprova o relatório?",[["Porque deveria ser 1","R² não mede validade."],["Porque há vazamento: a explicativa contém o preço a estimar","O ajuste reproduz a própria resposta."],["Porque a amostra é cara","Sem relação com o problema."]],1,true),
  D("E a previsão para 130 m²?",[["Aceitar, a reta continua","Extrapolação sem dados que a sustentem."],["Declarar extrapolação e buscar dados na faixa","O limite do modelo é respeitado."],["Multiplicar por um fator de segurança","Não corrige a falta de evidência."]],1),
  D("Qual verificação vem a seguir?",[["Resíduos, influência, domínio e erro fora da amostra","Diagnóstico completo."],["Apenas procurar indicadores verdes","Um indicador isolado não valida o modelo."],["Excluir pontos até o R² subir","Manipula a amostra."]],0)]},
{title:"Renda imobiliária",method:"Capitalização da renda",norm:"Parte 2:2011, 8.2.3",
 request:"Um fundo simulado quer a referência de um conjunto comercial alugado.",purpose:"Aquisição. Valor pela renda.",
 docs:"Contrato e demonstrativo de 12 meses.",property:"Conjunto de salas, aluguel de R$ 8.000 mensais.",
 restrictions:"Vacância de 8%, despesas de R$ 1.200 mensais e taxa de 8% ao ano são premissas fictícias. Perpetuidade supõe renda estável.",sketch:["Aluguel","Vacância","Despesas","Renda líquida"],
 columns:["Premissa","Valor","Período"],rows:[["Aluguel",8000,"mensal"],["Vacância %",8,"sobre o aluguel"],["Despesas do proprietário",1200,"mensal"],["Taxa %",8,"anual"]],
 problem:"Renda líquida anual e capitalização pela taxa anual.",
 numbers:[["Renda líquida anual (R$)",73920,"Desconte vacância e despesas e anualize."],["Valor pela capitalização (R$)",924000,"Renda anual dividida pela taxa anual."]],
 decisions:[D("Dividir a renda mensal pela taxa anual:",[["É aceitável","O valor sai doze vezes menor."],["É incompatibilidade de períodos","Fluxo e taxa precisam do mesmo período."],["Depende do cliente","Matemática não depende do cliente."]],1,true),
  D("O contrato vence em 6 meses e não há renovação.",[["Manter perpetuidade sem ressalva","Premissa de estabilidade sem suporte."],["Modelar cenários de fluxo e informar a incerteza","A decisão considera o risco."],["Zerar o valor","O imóvel continua existindo e pode ser relocado."]],1),
  D("A taxa de 8% precisa de:",[["Fonte, data e compatibilidade com o risco","Premissa verificável."],["Nada, é padrão","Não existe taxa universal."],["Ajuste até atingir o preço pedido","Resultado dirigido."]],0)]},
{title:"Avaliação integradora",method:"Comparativo conferido pelo evolutivo",norm:"Parte 1:2019, 6 e 7 · Parte 2:2011, 8 e 10",
 request:"Perícia simulada pede o valor de uma casa de 120 m² e a defesa frente a um assistente técnico.",purpose:"Apoio a decisão judicial simulada.",
 docs:"Matrícula, planta, vistoria, pesquisa e orçamento.",property:"Casa de 120 m² com reforma parcial.",
 restrictions:"Os dois métodos usam dados fictícios. A conferência não autoriza média automática.",sketch:["Comparativo","Evolutivo","Confronto","Conclusão"],
 columns:["Elemento","Valor"],rows:[["Unitários comparáveis R$/m²","5000; 5150; 5250; 5300; 5600"],["Terreno R$",250000],["Reedição R$",320000],["Fator de comercialização",1.05]],
 problem:"Calcule os dois métodos e a diferença relativa ao comparativo.",
 numbers:[["Valor pelo evolutivo (R$)",598500,"(terreno + reedição) × fator."],["Diferença do evolutivo em relação ao comparativo (%, em módulo)",5,"Comparativo = mediana × 120. Divida a diferença por ele."]],
 decisions:[D("Os métodos divergem 5%. Como concluir?",[["Tirar a média","Mistura bases sem justificar qual é mais confiável."],["Escolher o método mais sustentado pelos dados, explicar e usar o outro como conferência","Conclusão fundamentada."],["Adotar o maior","Escolha sem critério técnico."]],1,true),
  D("O assistente técnico questiona o maior unitário.",[["Retirar para encerrar a discussão","Altera a base por pressão."],["Mostrar fonte, comparabilidade e sensibilidade sem o dado","O questionamento é respondido com evidência."],["Recusar responder","A defesa é parte do trabalho."]],1),
  D("Surge documento novo após a entrega mostrando área menor.",[["Manter o laudo calado","Conclusão possivelmente errada em uso."],["Analisar, informar o efeito e emitir revisão identificada","Histórico e responsabilidade preservados."],["Trocar o arquivo sem registrar","Destrói a rastreabilidade."]],1)]}
];
const laudo=["Solicitante, objetivo, finalidade e data de referência","Documentação e vistoria","Caracterização do imóvel e do mercado","Método escolhido e justificativa","Dados, tratamentos e memória de cálculo","Resultado, limitações e pressupostos"];
function number(text){
  const s=String(text??"").trim().replace(/^R\$\s*/,"").replace(/\s*%$/,"");
  if(!/^(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/.test(s))return NaN;
  return Number(s.replace(/\./g,"").replace(",","."));
}
/* Cinco itens de 2 pontos. Aprovação acima de 7 e sem erro crítico. */
function grade(i,answer){
  const c=cases[i],errors=[];
  if(String(answer.justification??"").trim().length<80||String(answer.defense??"").trim().length<80)
    return {complete:false,message:"Entrega incompleta. Escreva a justificativa e a defesa com pelo menos 80 caracteres cada."};
  let points=0,critical=false;
  c.numbers.forEach(([label,expected,hint],k)=>{
    const v=number(answer.numbers?.[k]);
    if(Math.abs(v-expected)<=0.05)points+=2;else errors.push(label+" · "+hint);
  });
  c.decisions.forEach((d,k)=>{
    const chosen=answer.decisions?.[k];
    if(chosen===d.right)points+=2;
    else{if(d.critical)critical=true;errors.push(d.q+" · "+(d.options[chosen]?.[1]||"Sem resposta."))}
  });
  return {complete:true,points,critical,pass:points>7&&!critical,errors};
}
const csv=i=>"\ufeff"+[cases[i].columns,...cases[i].rows].map(r=>r.map(v=>{
  const s=typeof v==="number"?String(v).replace(".",","):String(v);
  return /[;"\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s}).join(";")).join("\r\n");
const api={cases,grade,number,csv,laudo};
if(typeof module!=="undefined"){module.exports=api;return}
window.CasosIntegrais=api;
const root=document.querySelector("#casosIntegrais");
if(!root)return;
const key="obramatch.casos.integrais.v1";
let state={i:0,cases:{}},locked=false;
try{const s=JSON.parse(localStorage.getItem(key));if(s&&s.cases&&cases[s.i])state=s}catch{locked=true}
const save=()=>{try{if(locked)throw 0;localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}};
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e};
function download(name,type,content){const a=el("a");a.href=URL.createObjectURL(new Blob([content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
const approved=i=>state.cases[i]?.history?.some(h=>h.pass);
function sketch(c,i){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 320 150");svg.setAttribute("role","img");svg.setAttribute("aria-label","Ilustração esquemática fictícia: "+c.sketch.join(", "));
  c.sketch.forEach((t,k)=>{const r=document.createElementNS(ns,"rect"),x=4+(k%2)*156,y=4+Math.floor(k/2)*73;
    for(const [a,v] of Object.entries({x,y,width:152,height:69,fill:"#eff5ff",stroke:"#0a3d91"}))r.setAttribute(a,v);
    const tx=document.createElementNS(ns,"text");tx.setAttribute("x",x+76);tx.setAttribute("y",y+39);tx.setAttribute("text-anchor","middle");tx.setAttribute("font-size","13");tx.textContent=t;svg.append(r,tx)});
  return svg;
}
function render(){
  const i=state.i,c=cases[i];
  const rec=state.cases[i]||={draft:{numbers:[],decisions:[],justification:"",defense:"",laudo:[]},history:[]};
  root.replaceChildren(el("h2","Dez casos profissionais"),el("p","Tudo aqui é fictício e simulado. Concluir não comprova experiência profissional, habilitação nem substitui revisão humana.","aviso"));
  const select=el("select");select.id="casoIntegral";select.setAttribute("aria-label","Escolher caso");
  cases.forEach((x,k)=>select.add(new Option((approved(k)?"✓ ":"")+(k+1)+" · "+x.title,k,false,k===i)));
  select.onchange=()=>{state.i=+select.value;save();render()};
  const count=cases.filter((_,k)=>approved(k)).length;
  root.append(el("p",count+" de 10 casos aprovados"),select,el("h3",c.title+" · "+c.method));
  const dl=el("dl");
  for(const [t,v] of [["Solicitação",c.request],["Finalidade",c.purpose],["Documentação",c.docs],["Imóvel",c.property],["Restrições",c.restrictions],["Fundamentação de referência",c.norm+". Confira o texto vigente."],["Problema a resolver",c.problem]])dl.append(el("dt",t),el("dd",v));
  root.append(dl,sketch(c,i),el("small","Ilustração esquemática, sem escala. Não é fotografia."));
  const wrap=el("div",null,"rolar"),table=el("table");
  [c.columns,...c.rows].forEach((r,k)=>{const tr=el("tr");r.forEach(v=>tr.append(el(k?"td":"th",typeof v==="number"?v.toLocaleString("pt-BR"):v)));table.append(tr)});
  wrap.append(table);
  const get=el("button","Baixar base (CSV para Excel)");get.type="button";get.onclick=()=>download("caso-"+(i+1)+"-ficticio.csv","text/csv;charset=utf-8",csv(i));
  root.append(wrap,get);
  const form=el("form"),out=el("div",null,"resultado");out.setAttribute("role","status");
  const d=rec.draft;
  const changed=()=>{out.textContent=save()?"Rascunho salvo. Corrija para atualizar a nota.":"Sem gravação neste navegador. Baixe o laudo antes de sair."};
  const field=(label,node,value,set)=>{const l=el("label",label);node.value=value??"";node.oninput=()=>{set(node.value);changed()};l.append(node);form.append(l);return node};
  c.numbers.forEach(([label],k)=>{const n=field(label,el("input"),d.numbers[k],v=>d.numbers[k]=v);n.name="n"+k;n.inputMode="decimal"});
  c.decisions.forEach((q,k)=>{const f=el("fieldset");f.append(el("legend",q.q));
    /* ordem exibida varia por caso, para a posição não entregar a resposta */
    q.options.map((_,n)=>(n+i+2*k)%3).forEach(j=>{const text=q.options[j][0],l=el("label",null,"opcao"),r=el("input");r.type="radio";r.name="d"+k;r.value=j;r.checked=d.decisions[k]===j;r.onchange=()=>{d.decisions[k]=j;changed()};l.append(r,document.createTextNode(" "+text));f.append(l)});form.append(f)});
  field("Justificativa técnica",el("textarea"),d.justification,v=>d.justification=v).name="justification";
  field("Defesa da conclusão: o que faria você mudar de opinião?",el("textarea"),d.defense,v=>d.defense=v).name="defense";
  const model=el("details");model.append(el("summary","Modelo de laudo do caso"));
  laudo.forEach((t,k)=>{const l=el("label",t),a=el("textarea");a.value=d.laudo[k]??"";a.oninput=()=>{d.laudo[k]=a.value;changed()};l.append(a);model.append(l)});
  const exp=el("button","Baixar laudo simulado (.txt)");exp.type="button";
  exp.onclick=()=>download("laudo-simulado-caso-"+(i+1)+".txt","text/plain;charset=utf-8",["LAUDO SIMULADO · DADOS FICTÍCIOS · SEM VALIDADE PROFISSIONAL","Caso "+(i+1)+" · "+c.title,"",...laudo.flatMap((t,k)=>[t,d.laudo[k]||"(não preenchido)",""]),"Justificativa",d.justification,"","Defesa",d.defense].join("\n"));
  model.append(exp);
  const send=el("button","Corrigir e ver minha nota","primary");
  form.append(model,el("p","5 itens de 2 pontos. Aprovação com mais de 7 e sem erro crítico. Justificativa e defesa são obrigatórias, mas seu mérito não é corrigido automaticamente."),send,out);
  function report(h){
    out.replaceChildren(el("strong","Nota "+h.points+"/10 · "+(h.pass?"aprovado":h.critical?"reprovado por erro crítico":"refaça")));
    h.errors.forEach(e=>out.append(el("p",e)));
    if(h.pass){
      out.append(el("p","Resultados de referência: "+c.numbers.map(n=>n[0]+" = "+n[1].toLocaleString("pt-BR")).join(" · ")));
      if(i<9){const n=el("button","Ir para o próximo caso");n.type="button";n.onclick=()=>{state.i=i+1;save();render();root.scrollIntoView()};out.append(n)}
    }else out.append(el("p","Revise os pontos acima, ajuste suas respostas e corrija novamente. As tentativas ficam no histórico."));
    if(rec.history.length>1)out.append(el("small",rec.history.length+" tentativas registradas."));
  }
  form.onsubmit=ev=>{ev.preventDefault();
    const g=grade(i,d);
    if(!g.complete){out.textContent=g.message;return}
    rec.history.push({at:Date.now(),points:g.points,critical:g.critical,pass:g.pass,errors:g.errors});
    const ok=save();report(rec.history.at(-1));
    if(!ok)out.append(el("p","Não foi possível salvar a tentativa neste navegador."));
    if(g.pass)select.options[i].textContent="✓ "+(i+1)+" · "+c.title;
    document.dispatchEvent(new Event("academia:progresso"));
  };
  root.append(form);
  if(rec.history.length){report(rec.history.at(-1))}
}
render();
document.addEventListener("academia:abrir-caso",e=>{if(cases[e.detail]){state.i=e.detail;save();render()}});
})();
