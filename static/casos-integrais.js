/* Dez casos integrais. Todos os clientes, imóveis, preços e documentos são FICTÍCIOS.
   Os enunciados vêm de casos-integrais-dados.js. A correção é feita no servidor (POST /api/academia/casos/{i}/corrigir):
   o gabarito não existe neste arquivo nem no navegador. */
(()=>{
"use strict";
const dados=typeof module!=="undefined"?require("./casos-integrais-dados.js"):window.CasosIntegraisDados;
const cases=dados.cases,laudo=dados.laudo;
function number(text){
  const s=String(text??"").trim().replace(/^R\$\s*/,"").replace(/\s*%$/,"");
  if(!/^(\d{1,3}(\.\d{3})+|\d+)(,\d+)?$/.test(s))return NaN;
  return Number(s.replace(/\./g,"").replace(",","."));
}
/* Cinco itens de 2 pontos. Aprovação acima de 7 e sem erro crítico, decidida pelo servidor. */
async function corrigir(i,answer,fetchFn=typeof fetch==="function"?fetch:null,extra={}){
  if(!fetchFn)return {offline:true,message:"Sem conexão com o servidor."};
  let r;
  try{
    r=await fetchFn("/api/academia/casos/"+i+"/corrigir",{method:"POST",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({numbers:(answer.numbers||[]).map(v=>v==null?null:String(v)),decisions:(answer.decisions||[]).map(v=>Number.isInteger(v)?v:null),
        justification:String(answer.justification??""),defense:String(answer.defense??""),level:extra.level||"supervisionado",seed:extra.seed||0})});
  }catch{return {offline:true,message:"Sem conexão com o servidor."}}
  if(r.status===429)return {offline:true,message:"Muitas correções em pouco tempo. Aguarde alguns minutos e tente de novo."};
  if(!r.ok)return {offline:true,message:"O servidor não conseguiu corrigir agora (erro "+r.status+"). Seu rascunho está salvo."};
  try{return await r.json()}catch{return {offline:true,message:"Resposta inesperada do servidor. Seu rascunho está salvo."}}
}
const csv=(i,v=cases[i])=>"\ufeff"+[v.columns,...v.rows].map(r=>r.map(v=>{
  const s=typeof v==="number"?String(v).replace(".",","):String(v);
  return /[;"\n]/.test(s)?'"'+s.replaceAll('"','""')+'"':s}).join(";")).join("\r\n");
/* Base do caso no formato que o importador do Avalia reconhece pelo nome da coluna. Só casos com preço e área. */
const avaliaCsv=(i,v=cases[i])=>{
  const col=v.columns.map(h=>/^pre[cç]o/i.test(h)?"Preço total":/^[aá]rea (privativa|m²)/i.test(h)?"Área privativa":/^(dado|lote|id)$/i.test(h)?"ID":h);
  return col.includes("Preço total")&&col.includes("Área privativa")?csv(i,{columns:col,rows:v.rows}):null};
const api={cases,corrigir,number,csv,laudo,avaliaCsv};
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
/* Nível guiado é treino com a solução à vista: não conta como aprovação. Registros antigos, sem nível, valem como supervisionado. */
const approved=i=>state.cases[i]?.history?.some(h=>h.pass&&h.nivel!=="guiado");
const independente=i=>state.cases[i]?.history?.some(h=>h.pass&&h.nivel==="independente");
const variants={};
const NIVEIS=[["guiado","Guiado","Dicas e planilha com o passo a passo. Não conta como aprovação."],["supervisionado","Supervisionado","Corrige e explica cada erro. Conta como aprovação."],["independente","Independente","Valores novos, sem dicas na devolutiva. Precisa de internet."]];
const novaSemente=()=>1+Math.floor(Math.random()*999999);
async function carregarVariante(i,seed){
  const k=i+":"+seed;if(variants[k])return variants[k];
  const r=await fetch("/api/academia/casos/"+i+"/variante?semente="+seed);
  if(!r.ok)throw Error("variante");
  return variants[k]=await r.json();
}
/* Extensões simuladas. Separadas das entradas e notas originais. */
const revisoes=[
 ["Recife · apartamento","O corretor reapresentou a mesma unidade com outro telefone. O adquirente quer usar a média das duas ofertas.","Compare fotos, pavimento e datas. Registre uma unidade econômica, preserve as duas fontes e separe oferta de transação.","Que evidência tornaria as duas observações independentes?"],
 ["Jaboatão dos Guararapes · casa","O cadastro inclui uma varanda fechada sem documento de regularização. O solicitante quer somar toda a área.","Confronte planta, medição e registro. Separe área constatada da documental e condicione o uso à finalidade e às instruções da contratação.","Como sua conclusão muda se o banco não aceitar a área acrescida?"],
 ["Maceió · terreno","Um lote comparável de esquina tem o dobro da frente e restrição de acesso. A planta do avaliando está desatualizada.","Obtenha levantamento e restrições urbanísticas. Teste comparabilidade da testada e do aproveitamento antes de propor fatores.","Que informação faria você descartar esse comparável?"],
 ["Alto padrão · extensão do apartamento","Uma cobertura de 210 m² tem vista permanente e terraço descoberto. As três ofertas disponíveis são de unidades padrão, sem terraço. A área anunciada inclui vagas.","Segmente o mercado e confirme áreas e direitos de uso. Sem suporte para o diferencial, suspenda a estimativa. O dossiê de apartamento serve para comparar o procedimento, não para precificar a cobertura.","Como demonstraria o prêmio de vista sem arbitrar um percentual?"],
 ["Loja · partilha","A loja tem mezanino sem acesso independente. Um anúncio inclui equipamentos e o ponto comercial.","Defina os direitos avaliados. Separe componentes negociáveis e verifique se há evidência para alocar o preço entre imóvel e negócio.","Qual documento comprovaria o preço do imóvel isolado?"],
 ["Benfeitorias depreciadas","A cobertura foi substituída há dois anos. O restante da casa mantém instalações antigas. A proposta deduz a reforma inteira e aplica depreciação global.","Separe componentes, idades e estados de conservação. Concilie perda física e custo de reparo para evitar dupla dedução.","O que a nota fiscal comprova sobre o estado atual?"],
 ["Evolutivo · SINAPI e CUB","Orçamento simulado em PE. Terreno de R$ 220 mil, reedição de R$ 310 mil. A memória usa CUB de outra UF, repete pintura via SINAPI e propõe FC 1,08 sem pesquisa.","Confira UF, competência, projeto, inclusões e regime de encargos. VI = (VT + CB) × FC. Com FC hipotético 1,08, 530 mil × 1,08 = 572,4 mil. Cada 0,01 no fator muda R$ 5.300. Não conclua até revisar a reedição e fundamentar o fator.","Qual evidência de comercialização permitiria sair da análise de sensibilidade?"],
 ["Mercado escasso","Das cinco ofertas, duas repetem a mesma unidade e outra pertence a segmento distinto. O cliente exige uma regressão múltipla.","Registre a depuração e o limite de identificação. Justifique expansão temporal ou espacial antes de reunir mercados. Se faltar suporte, declare a insuficiência.","Qual incerteza persistiria mesmo após ampliar o raio de busca?"],
 ["Revisão estatística","O relatório combina R² quase unitário, preço por metro quadrado como explicativa do preço total e validação feita no próprio treino.","Remova o vazamento de informação e reconstrua os preditores com dados disponíveis antes de conhecer o preço. Valide por imóvel, mantendo duplicatas no mesmo grupo.","Que diferença entre ajuste e previsão invalidaria sua primeira recomendação?"],
 ["Defesa independente","O revisor discorda da conciliação entre métodos e pede a média simples sem examinar as bases.","Compare datas, escopos, incertezas e dependência entre fontes. Explique a confiança atribuída a cada evidência, documente a divergência e apresente a mudança de conclusão, se houver.","Quais premissas poderiam inverter a conclusão e qual diligência teria maior valor?"]
];
function escritorio(){
 const panel=el("details"),sel=el("select"),body=el("div");
 panel.append(el("summary","Escritório Virtual de Avaliações · 10 revisões simuladas"),sel,body);
 sel.setAttribute("aria-label","Demanda do escritório");
 revisoes.forEach(([t],i)=>sel.add(new Option((i+1)+" · "+t,i)));
 const links=[0,1,2,0,3,4,5,6,7,9];
 const fases=["Demanda e finalidade","Documentos recebidos","Pendências impeditivas","Plano de vistoria","Caracterização e restrições","Método e justificativa","Fontes de mercado","Comparabilidade","Tratamento e exclusões","Modelo ou razão para não modelar","Diagnósticos","Estimativa ou motivo para suspender","Incerteza","Referência normativa a conferir","Memória de cálculo","Minuta do laudo","Resposta ao revisor","Versão final e alterações"];
 const diary=state.escritorioV7||={};
 sel.value=String(diary.last||0);
 function paint(){
  const j=+sel.value,[title,request,guide,challenge]=revisoes[j];
  const rec=diary[j]||={notes:[],step:0};
  const k=rec.step,area=el("textarea"),status=el("p"),label=el("label",(k+1)+" de 18 · "+fases[k]);
  area.rows=5;area.maxLength=1800;area.value=rec.notes[k]||"";label.append(area);status.setAttribute("role","status");
  const record=()=>{diary.last=j;rec.notes[k]=area.value;const ok=save();status.textContent=ok?"Rascunho salvo neste navegador.":"Não foi possível salvar. Exporte antes de sair.";return ok};
  area.oninput=record;
  const btn=(t,fn)=>{const b=el("button",t);b.type="button";b.onclick=fn;return b};
  const go=dir=>{if(dir>0&&!area.value.trim()){status.textContent="Registre sua decisão ou justifique a falta de evidência.";area.focus();return}
   if(!record())return;rec.step+=dir;if(!save()){rec.step=k;status.textContent="Não foi possível registrar a etapa.";return}paint();body.querySelector("textarea").focus()};
  const guideBox=el("details");guideBox.append(el("summary","Parecer simulado para autoavaliação"),el("p",guide));
  const related=btn("Consultar dossiê relacionado · "+cases[links[j]].title,()=>{state.i=links[j];diary.last=j;save();render()});
  body.replaceChildren(el("p",request),el("p","Extensão fictícia independente. Use o dossiê abaixo como referência de procedimento. Não transfira preços ou documentos entre cenários."),related);
  if(k>=16)body.append(el("p","Revisor · "+challenge));
  body.append(label,status);
  if(k)body.append(btn("Etapa anterior",()=>go(-1)));
  if(k<17)body.append(btn("Registrar e avançar",()=>go(1)));
  if(j<4||k>=16)body.append(guideBox);
  body.append(el("p","Autoavaliação sem nota · identifique a fonte, demonstre o cálculo quando aplicável, registre o limite e defenda a decisão. Textos dependem de revisão humana. Use apenas dados fictícios."),
   btn("Exportar memorial",()=>download("revisao-simulada-"+(j+1)+".txt","text/plain;charset=utf-8",["SIMULAÇÃO",title,request,...fases.map((t,i)=>t+" — "+(rec.notes[i]||"Pendente"))].join("\n\n"))));
 }
 sel.onchange=()=>{diary.last=+sel.value;paint()};paint();return panel;
}
function sketch(c,i){
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 320 150");svg.setAttribute("role","img");svg.setAttribute("aria-label","Ilustração esquemática fictícia: "+c.sketch.join(", "));
  c.sketch.forEach((t,k)=>{const r=document.createElementNS(ns,"rect"),x=4+(k%2)*156,y=4+Math.floor(k/2)*73;
    for(const [a,v] of Object.entries({x,y,width:152,height:69,fill:"#eff5ff",stroke:"#0a3d91"}))r.setAttribute(a,v);
    const tx=document.createElementNS(ns,"text");tx.setAttribute("x",x+76);tx.setAttribute("y",y+39);tx.setAttribute("text-anchor","middle");tx.setAttribute("font-size","13");tx.textContent=t;svg.append(r,tx)});
  return svg;
}
/* Cada alternativa mantém o índice da decisão original no servidor.
   Revisão editorial dos casos fictícios, sem expor a chave de correção. */
const campo=[
[
["A imobiliária enviou duas fichas B. Fotos e preço coincidem, mas os códigos são diferentes. Como fechar a planilha?","Manter as duas linhas, pois cada imobiliária confirmou o preço.","Conferir unidade e matrícula, consolidando as fontes se for o mesmo bem.","Retirar as duas fichas para evitar que uma venda tenha peso duplicado."],
["O corretor de E diz que tem proposta firme. Você precisa entregar hoje a mediana das vendas. Onde fica E?","Usar o valor da proposta como fechamento na data da ligação.","Remover a ficha do arquivo para separar as negociações em andamento.","Guardar E como oferta e registrar por que ficou fora da mediana."],
["Lia ainda não encontrou o habite-se e quer divulgar o resultado. Como apresentar a pendência?","Considerar a planta entregue como confirmação da situação documental.","Indicar o que falta confirmar e como isso limita o uso do resultado.","Substituir a ressalva por uma redução de valor por risco documental."],
"Lia pergunta por que a sua conta tem menos imóveis que a planilha. Mostre o que aconteceu com B e E e explique o efeito na referência.",
"O corretor envia um comprovante de venda de E. O que você confere antes de refazer a conta?",
"Se B for outra unidade, qual característica permitiria distingui-la?"],
[
["Ao revisar a planilha, o banco percebe que o fator do exercício mudou alguns preços e outros não. Qual fórmula você mantém?","Aplicar o fator à coluna inteira para colocar tudo na mesma base.","Ajustar os pedidos e manter o preço das vendas confirmadas.","Usar os preços originais e deixar que a mediana absorva a negociação."],
["O gerente quer repetir o desconto no próximo bairro. Que levantamento daria suporte à decisão?","Recuperar a taxa usada nos últimos laudos do escritório, por tipologia.","Parear anúncios e fechamentos locais de imóveis semelhantes no período.","Comparar os anúncios de hoje com a média de vendas da cidade no ano passado."],
["Nos fundos há uma edícula usada como quarto. Ela não aparece na matrícula. Como fechar a ficha de vistoria?","Somar a área medida à da casa e atribuir o mesmo preço unitário.","Medir, fotografar e separar a divergência documental e seu tratamento.","Usar só a metragem registrada e encerrar o levantamento na casa principal."],
"O gerente pergunta por que duas casas parecidas tiveram tratamentos diferentes. Escolha uma oferta e uma venda e mostre a diferença na sua planilha.",
"Chegou o contrato de uma das ofertas. Que informação mudaria o preço usado? E se a edícula continuar sem documentação?",
"Seu texto distingue o desconto dado no exercício de uma taxa pesquisada no mercado?"],
[
["O proprietário aponta o lote T na esquina e pede o mesmo unitário. O que entra na memória de cálculo residencial?","Incluir T e deixar que a mediana reduza o peso do preço alto.","Separar T pelo uso permitido e pela posição, documentando a diferença.","Excluir T pelo desvio em relação à média dos demais lotes."],
["As fotos do comparável não mostram o fundo do terreno. O vendedor garante que é plano. Qual é o próximo passo?","Usar a cota da calçada como referência para toda a superfície.","Pedir levantamento ou vistoriar e registrar a incerteza se persistir.","Aplicar o redutor usado na rua vizinha, que tem desnível semelhante na frente."],
["O corretor envia a notícia de uma votação sobre o plano diretor. A data de referência é anterior. Como tratar o potencial construtivo?","Adotar o índice discutido na audiência por refletir expectativa local.","Conferir o regime vigente na data e distinguir a proposta ainda em discussão.","Usar a classificação fiscal do cadastro como prova suficiente de uso permitido."],
"Responda ao proprietário que quer o preço da esquina. Que diferença entre os lotes pesa mais na sua decisão?",
"Qual documento faria você rever o potencial considerado na data da avaliação?",
"Uma esquina cara e uma esquina com outro uso permitido são a mesma evidência?"],
[
["A sobreloja tem a mesma metragem da loja térrea. Por que você a deixou fora da média?","Seu unitário fica abaixo da faixa central das lojas da rua.","Acesso e exposição são diferentes e faltam pares para estimar o ajuste.","A convenção do escritório separa pavimentos mesmo quando o acesso é equivalente."],
["O sócio mostra o faturamento de dezembro e diz que o ponto vale mais. O contrato trata apenas do imóvel. O que responder?","Capitalizar as vendas da operação com a taxa de imóveis comerciais.","Separar o imóvel da operação e propor outro escopo para avaliar o negócio.","Usar o desempenho de dezembro como prêmio de localização no unitário."],
["Os três comparáveis térreos estão próximos entre si. Como descrever a segurança da estimativa ao sócio?","Tratar a pequena dispersão como garantia de alta precisão.","Mostrar a cobertura restrita dos dados e indicar onde ampliaria a busca.","Usar a proximidade física como evidência suficiente da cobertura do mercado."],
"O sócio contesta a retirada da sobreloja. Explique como um cliente chega a cada loja e por que isso afeta a comparação.",
"Se um novo acesso direto à rua fosse comprovado, que pares você buscaria?",
"Você separou vantagem do imóvel de resultado obtido pela empresa?"],
[
["A casa é antiga e o anexo foi reformado. A planilha tem uma taxa de depreciação para todo o conjunto. O que revisar?","Usar a idade da construção principal por concentrar a maior área.","Conferir condição e vida útil por componente antes de somar custos depreciados.","Usar o desgaste da parte mais antiga como margem para reparos ocultos."],
["O proprietário quer anunciar pelo total das benfeitorias depreciadas. O que representa essa soma?","O preço de venda provável, pois já considera a idade aparente.","O custo depreciado das obras, sem terreno e sem ajuste de mercado.","O preço de venda após acrescentar a margem habitual do construtor."],
["O empreiteiro questiona a quantidade de serviço. Qual anexo permite conferir a medição?","Estimativa por área do projeto original, com o custo por metro quadrado.","Croqui cotado, registros de campo e fotos vinculadas aos itens medidos.","Planilha de quantidades declaradas pelo proprietário e recibos de compra."],
"Explique ao cliente qual componente mais pesou no custo e por que não aplicou o mesmo desgaste a tudo.",
"Que evidência de reforma mudaria a depreciação de um componente específico?",
"Uma nota de compra prova que todo o material foi aplicado?"],
[
["Na planilha recebida, a idade da casa reduziu também o valor do terreno. O que você confere?","Manter a redução porque o comprador recebe um conjunto antigo.","Separar a parcela do terreno e depreciar as benfeitorias pertinentes.","Distribuir o desgaste entre terreno e obra conforme o peso de cada parcela."],
["O incorporador enviou um fator de comercialização sem memória de pesquisa. Como apresentar o cálculo?","Aceitar o fator porque veio de quem comercializa empreendimentos na região.","Levantar evidências locais ou mostrar apenas uma simulação condicionada.","Calibrar o fator até que a soma coincida com o último anúncio do imóvel."],
["Na reunião, o cliente pergunta quanto do resultado depende do fator. O que você mostra?","Uma tabela com a mesma base de custo e diferentes fatores justificados como cenários.","Uma planilha com maior precisão decimal no fator informado.","Uma comparação dos totais de duas obras com áreas e fatores diferentes."],
"O cliente quer saber quanto está pagando pelo terreno e quanto depende da comercialização. Abra essa conta em parcelas.",
"Que venda local seria útil para revisar o fator e quais custos você precisaria conhecer?",
"Para testar só o efeito do fator, que parcelas precisam ficar constantes?"],
[
["A ficha 4 tem área total e privativa. Como obter um unitário comparável ao restante da base?","Dividir pela área total que consta no anúncio comercial.","Usar a área privativa, conforme a base das outras observações.","Adotar a média das áreas para conciliar anúncio e matrícula."],
["O anunciante do dado 5 não atende. Você só tem a área total. O que fica na base tratada?","Converter a área usando a proporção observada na ficha 4.","Buscar confirmação e manter o registro fora do cálculo enquanto faltar a medida.","Usar o total no denominador e marcar que a área veio do anúncio."],
["O preço da ficha 6 parece estar expresso em milhares. Como deixar a correção auditável?","Padronizar pela escala mais frequente e sobrescrever o campo recebido.","Confirmar a unidade e guardar valor original, fonte e alteração.","Retirar a ficha como extrema antes de entrar em contato com a fonte."],
"Outro engenheiro vai refazer sua planilha. Descreva uma alteração de área e outra de preço que ele precisa conseguir rastrear.",
"Se a imobiliária enviar a área privativa que faltava, como você decide se o registro volta?",
"Quem recebeu só a planilha consegue localizar o dado original?"],
[
["Na revisão do banco, o ajuste quase perfeito chama atenção. Qual problema impede prever um imóvel cujo preço ainda é desconhecido?","A equação não reproduz exatamente todos os preços observados.","Uma explicativa depende do próprio preço que se quer estimar.","Os valores estão em milhares, o que por si só eleva o ajuste."],
["O gerente pede uma previsão para 130 m², além da faixa observada. O que registrar?","Usar a reta ajustada e adotar o erro médio dentro da amostra.","Identificar a extrapolação e procurar imóveis próximos da área solicitada.","Aplicar uma margem fixa de segurança sobre a previsão da reta."],
["Após retirar a informação indevida, qual revisão ajuda a decidir se o modelo serve ao banco?","Comparar resíduos, influência, faixa de uso e erro em vendas reservadas.","Comparar apenas o ajuste e a significância global das duas versões.","Retirar as maiores diferenças até recuperar o ajuste da versão anterior."],
"Explique ao gerente como a planilha conseguia adivinhar os próprios preços e por que isso falha no próximo imóvel.",
"Que teste com vendas ainda não usadas mudaria sua confiança na previsão para 130 m²?",
"No dia da vistoria você já conheceria cada informação usada na previsão?"],
[
["O administrador usou aluguel líquido mensal e taxa anual na mesma divisão. Como revisar o cálculo?","Manter a divisão se o contrato prevê reajuste a cada doze meses.","Compatibilizar os períodos da renda e da taxa antes de capitalizar.","Manter os períodos se a apresentação final for em reais por imóvel."],
["O locatário confirmou saída ao fim do contrato. Faltam seis meses. O que apresentar ao investidor?","Projetar o aluguel atual em perpetuidade com o reajuste contratado.","Separar renda contratada e cenários de vacância e nova locação.","Encerrar o valor do ativo na última parcela do contrato atual."],
["A taxa veio de uma reunião com a administradora. Qual evidência permite ao revisor examiná-la?","O percentual usado pela empresa no orçamento anual.","A origem, data, risco dos imóveis e base líquida ou bruta das rendas.","O percentual implícito no preço que o proprietário deseja obter."],
"O investidor pergunta quanto sobra depois das despesas. Mostre a passagem da renda mensal ao período usado na sua conta.",
"Se a loja ficar vazia após o vencimento, o que muda na projeção e de que informação você precisa?",
"A renda usada para obter a taxa desconta as mesmas despesas que a sua?"],
[
["Dois métodos entregam resultados próximos, mas diferentes. Qual valor você defenderia na reunião?","A média simples, para distribuir o risco igualmente entre métodos.","O resultado com melhor evidência, explicando a diferença e a conferência cruzada.","O maior dos dois, porque protege o proprietário na negociação."],
["O assistente técnico questiona o maior unitário. Qual resposta permite reproduzir sua decisão?","Retirar o dado e encaminhar somente a nova estimativa.","Apresentar a fonte, discutir comparabilidade e mostrar o efeito da retirada.","Mostrar que a mediana é robusta e dispensar a conferência daquele registro."],
["Depois da entrega surge uma planta com área menor. Qual encaminhamento preserva a rastreabilidade?","Manter o cálculo por ter usado os documentos disponíveis no início.","Verificar o documento e seu impacto, comunicar e identificar eventual revisão.","Substituir a planilha no arquivo original mantendo a identificação da entrega."],
"O contratante quer a média dos dois métodos. Mostre qual evidência pesou na escolha e o que explica parte da diferença.",
"Se a planta nova for confirmada, quais parcelas devem ser recalculadas e como o cliente saberá qual versão usar?",
"O outro avaliador consegue reproduzir o efeito do maior unitário?"]
];

function render(aviso){
  const i=state.i,base=cases[i];
  const rec=state.cases[i]||={draft:{numbers:[],decisions:[],justification:"",defense:"",laudo:[]},history:[]};
  const nivel=rec.nivel||"supervisionado";
  if(nivel==="independente"){
    if(!rec.seed)rec.seed=novaSemente();
    if(!variants[i+":"+rec.seed]){
      root.replaceChildren(el("h2","Dez casos profissionais"),el("p","Carregando a versão independente do caso…"));
      carregarVariante(i,rec.seed).then(()=>render(),()=>{rec.nivel="supervisionado";save();render("O nível independente precisa de internet. Voltamos ao supervisionado.")});
      return;
    }
  }
  const c=nivel==="independente"?variants[i+":"+rec.seed]:base;
  rec.draftInd||={numbers:[],decisions:[],justification:"",defense:"",laudo:[]};
  root.replaceChildren(el("h2","Dez casos profissionais"),el("p","Tudo aqui é fictício e simulado. Concluir não comprova experiência profissional, habilitação nem substitui revisão humana.","aviso"));
  const select=el("select");select.id="casoIntegral";select.setAttribute("aria-label","Escolher caso");
  cases.forEach((x,k)=>select.add(new Option((approved(k)?"✓ ":"")+(k+1)+" · "+x.title,k,false,k===i)));
  select.onchange=()=>{state.i=+select.value;save();render()};
  const count=cases.filter((_,k)=>approved(k)).length,ind=cases.filter((_,k)=>independente(k)).length;
  root.append(el("p",count+" de 10 casos aprovados"+(ind?" · "+ind+" no nível independente":"")),select,el("h3",c.title+" · "+c.method));
  root.append(escritorio());
  if(aviso)root.append(el("p",aviso,"aviso"));
  const niv=el("div",null,"niveis");niv.setAttribute("role","group");niv.setAttribute("aria-label","Nível do caso");
  NIVEIS.forEach(([id,nome])=>{const b=el("button",nome);b.type="button";b.dataset.nivel=id;b.setAttribute("aria-pressed",id===nivel);
    b.onclick=()=>{if(id===nivel)return;rec.nivel=id;if(id==="independente"&&!rec.seed)rec.seed=novaSemente();save();render()};niv.append(b)});
  root.append(niv,el("small",NIVEIS.find(x=>x[0]===nivel)[2]+(nivel==="independente"?" Versão "+rec.seed+".":"")));
  if(nivel==="independente"){const nv=el("button","Gerar outra versão");nv.type="button";nv.onclick=()=>{rec.seed=novaSemente();rec.draftInd={numbers:[],decisions:[],justification:"",defense:"",laudo:[]};save();render()};root.append(nv)}
  const dl=el("dl");
  for(const [t,v] of [["Solicitação",c.request],["Finalidade",c.purpose],["Documentação",c.docs],["Imóvel",c.property],["Restrições",c.restrictions],["Fundamentação de referência",c.norm+". Confira o texto vigente."],["Problema a resolver",c.problem]])dl.append(el("dt",t),el("dd",v));
  root.append(dl,sketch(c,i),el("small","Ilustração esquemática, sem escala. Não é fotografia."));
  const wrap=el("div",null,"rolar"),table=el("table");
  [c.columns,...c.rows].forEach((r,k)=>{const tr=el("tr");r.forEach((v,j)=>{
    const cell=el(k?"td":"th",typeof v==="number"?v.toLocaleString("pt-BR"):v);
    if(k) cell.dataset.campo=c.columns[j]; else cell.scope="col";
    tr.append(cell);
  });table.append(tr)});
  wrap.append(table);
  const get=el("button","Baixar base (CSV para Excel)");get.type="button";get.onclick=()=>download("caso-"+(i+1)+"-ficticio.csv","text/csv;charset=utf-8",csv(i,c));
  const xl=el("a","Baixar planilha Excel"+(nivel==="guiado"?" com o passo a passo":""),"botao");
  xl.href="/api/academia/casos/"+i+"/planilha?nivel="+nivel+(nivel==="independente"?"&semente="+rec.seed:"");xl.download="caso-"+(i+1)+"-"+nivel+"-ficticio.xlsx";
  const actions=el("div",null,"acoes-base");
  actions.append(xl,get);
  root.append(wrap,actions);
  const ac=avaliaCsv(i,c);
  if(ac){const av=el("button","Abrir esta base no Avalia");av.type="button";
    av.title="Cria um projeto novo e fictício no Avalia com estes dados. Seus projetos existentes não são alterados.";
    av.onclick=()=>{try{localStorage.setItem("obramatch.avalia.handoff.v1",JSON.stringify({nome:"Caso "+(i+1)+" · "+c.title+" (fictício)",csv:ac,origem:"Academia, caso "+(i+1)+(nivel==="independente"?", versão "+rec.seed:""),t:Date.now()}));location.href="/base#base"}catch(e){av.textContent="Sem gravação neste navegador. Baixe o CSV e use Importar planilha no Avalia."}};
    actions.prepend(av)}
  const form=el("form"),out=el("div",null,"resultado");out.setAttribute("role","status");
  const d=nivel==='independente'?rec.draftInd:rec.draft;
  const changed=()=>{out.textContent=save()?"Rascunho salvo. Corrija para atualizar a nota.":"Sem gravação neste navegador. Baixe o laudo antes de sair."};
  const field=(label,node,value,set)=>{const l=el("label",label);node.value=value??"";node.oninput=()=>{set(node.value);changed()};l.append(node);form.append(l);return node};
  c.numbers.forEach(([label,hint],k)=>{const n=field(label,el("input"),d.numbers[k],v=>d.numbers[k]=v);n.name="n"+k;n.inputMode="decimal";if(nivel==="guiado")n.parentElement.append(el("small","Dica: "+hint))});
  const roteiro=campo[i];
  c.decisions.forEach((original,k)=>{
    const [q,...options]=roteiro[k];
    const f=el("fieldset");f.append(el("legend",q));
    /* ordem exibida varia por caso, para a posição não entregar a resposta */
    original.options.map((_,n)=>(n+i+2*k)%3).forEach(j=>{const text=options[j],l=el("label",null,"opcao"),r=el("input");r.type="radio";r.name="d"+k;r.value=j;r.checked=d.decisions[k]===j;r.onchange=()=>{d.decisions[k]=j;changed()};l.append(r,document.createTextNode(" "+text));f.append(l)});form.append(f)});
  field(roteiro[3],el("textarea"),d.justification,v=>d.justification=v).name="justification";
  field(roteiro[4],el("textarea"),d.defense,v=>d.defense=v).name="defense";
  const review=el("details");review.append(el("summary","Revisar meu argumento antes de enviar"));
  review.addEventListener("toggle",()=>{
    if(!review.open)return;
    review.querySelector("div")?.remove();
    const body=el("div");
    body.append(el("p",d.justification||"Que dado da ficha sustenta sua decisão?"),el("p",d.defense||"Indique o que mudaria com a nova evidência."));
    for(const text of ["Citei uma medida, documento ou registro que outro profissional consegue localizar?","Expliquei a consequência de escolher outro caminho?",roteiro[5]]){
      const label=el("label",null,"opcao"),input=el("input");input.type="checkbox";
      label.append(input,document.createTextNode(" "+text));body.append(label);
    }
    body.append(el("small","Use estas perguntas para revisar o texto. As marcações são opcionais e não alteram a nota."));
    review.append(body);
  });
  form.append(review);
  form.querySelectorAll("textarea").forEach(t=>{t.rows=4;t.addEventListener("input",()=>review.open=false)});
  const model=el("details");model.append(el("summary","Modelo de laudo do caso"));
  laudo.forEach((t,k)=>{const l=el("label",t),a=el("textarea");a.value=d.laudo[k]??"";a.oninput=()=>{d.laudo[k]=a.value;changed()};l.append(a);model.append(l)});
  const exp=el("button","Baixar laudo simulado (.txt)");exp.type="button";
  exp.onclick=()=>download("laudo-simulado-caso-"+(i+1)+".txt","text/plain;charset=utf-8",["LAUDO SIMULADO · DADOS FICTÍCIOS · SEM VALIDADE PROFISSIONAL","Caso "+(i+1)+" · "+c.title,"",...laudo.flatMap((t,k)=>[t,d.laudo[k]||"(não preenchido)",""]),"Justificativa",d.justification,"","Defesa",d.defense].join("\n"));
  model.append(exp);
  const send=el("button","Corrigir e ver minha nota","primary");
  form.append(model,el("p","A nota considera dois cálculos e três decisões. Para passar, acerte pelo menos quatro itens e evite erros críticos. Responda às duas perguntas abertas com suas palavras. A avaliação do argumento cabe ao revisor humano."),send,out);
  function report(h){
    out.replaceChildren(el("strong","Nota "+h.points+"/10 · "+(h.pass?(h.nivel==="guiado"?"correto no guiado, ainda sem aprovação":"aprovado"):h.critical?"reprovado por erro crítico":"refaça")));
    h.errors.forEach(e=>out.append(el("p",e)));
    if(h.justification){
      const compare=el("details");compare.append(el("summary","Rever o que respondi nesta tentativa"),
        el("p",h.justification),el("p",h.defense),el("strong",roteiro[5]));
      out.append(compare);
    }
    if(h.pass){
      if(h.reference)out.append(el("p","Resultados de referência: "+h.reference.map(n=>n[0]+" = "+Number(n[1]).toLocaleString("pt-BR")).join(" · ")));
      if(h.nivel==="guiado"){const t=el("button","Tentar no nível supervisionado");t.type="button";t.onclick=()=>{rec.nivel="supervisionado";save();render();root.scrollIntoView()};out.append(el("p","O nível guiado treina com a solução à vista. A aprovação vem do supervisionado ou do independente."),t)}
      else if(i<9){const n=el("button","Ir para o próximo caso");n.type="button";n.onclick=()=>{state.i=i+1;save();render();root.scrollIntoView()};out.append(n)}
    }else out.append(el("p","Revise os pontos acima, ajuste suas respostas e corrija novamente. As tentativas ficam no histórico."));
    if(rec.history.length>1)out.append(el("small",rec.history.length+" tentativas registradas."));
  }
  let busy=false;
  form.onsubmit=async ev=>{ev.preventDefault();
    if(busy)return;busy=true;send.disabled=true;out.textContent="Corrigindo no servidor…";
    const sent=JSON.parse(JSON.stringify(d));
    let g;try{g=await corrigir(i,sent,undefined,{level:nivel,seed:nivel==="independente"?rec.seed:0})}finally{busy=false;send.disabled=false}
    if(g.offline){out.textContent=g.message+" A correção precisa de internet; o rascunho continua salvo neste navegador.";return}
    if(!g.complete){out.textContent=g.message;return}
    rec.history.push({at:Date.now(),nivel,justification:sent.justification,defense:sent.defense,seed:nivel==="independente"?rec.seed:undefined,points:g.points,critical:g.critical,pass:g.pass,errors:g.errors,reference:g.pass?g.reference:undefined});
    const ok=save();report(rec.history.at(-1));
    if(!ok)out.append(el("p","Não foi possível salvar a tentativa neste navegador."));
    if(g.pass&&nivel!=="guiado")select.options[i].textContent="✓ "+(i+1)+" · "+base.title;
    document.dispatchEvent(new Event("academia:progresso"));
  };
  root.append(form);
  if(rec.history.length){report(rec.history.at(-1))}
}
render();
document.addEventListener("academia:abrir-caso",e=>{if(cases[e.detail]){state.i=e.detail;save();render()}});
})();
