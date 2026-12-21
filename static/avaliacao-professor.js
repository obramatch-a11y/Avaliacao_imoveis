/* Avaliação prática de fixação para cada lição do Professor (m01 a m16 e as 16 aplicações), mesmo formato das demais:
   2 cálculos (as duas variantes da própria prática da lição, com números diferentes), 2 múltipla escolha e 2 verdadeiro ou falso.
   Tudo vem dos campos já escritos na lição (task, formula, excel, pitfall, report, remedy, simple); nada é inventado aqui.
   Treino, sem nota oficial: a nota que vale continua sendo a "Prática independente" da lição. */
(()=>{
"use strict";
const AP=typeof module!=="undefined"?require("./avaliacao-pratica.js"):window.AvaliacaoPratica;
const {C,M,V,int}=AP.H;
const emb=(r,l)=>{const a=l.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const unicas=ops=>{const v=new Set();return ops.filter(o=>!v.has(o[0])&&v.add(o[0]))};
/* gerador de 6 questões para uma lição `l`; `outros` = lista de erros frequentes de outras lições (distratores) */
const revisao=[
  [
    "O cliente quer usar o valor atualizado para fechar a venda hoje. O que essa conta permite dizer e que dado de mercado ainda falta?",
    "Uma alta de 10% seguida de queda de 10% deixa o preço 1% abaixo do inicial.",
    "A segunda variação incide sobre uma base maior.",
    "Um índice regional estável comprova que os preços da rua também ficaram estáveis.",
    "O agregado pode ocultar movimentos locais."
  ],
  [
    "A equipe quer assinar hoje. O que o número calculado comprova e que verificação ainda pode impedir a entrega?",
    "Um dado sem fonte rastreável pode exigir diligência mesmo quando a meta numérica foi alcançada.",
    "Quantidade e qualidade da evidência são verificações distintas.",
    "O número mínimo de dados garante por si só a classificação final do trabalho.",
    "Também há outros critérios a verificar."
  ],
  [
    "O corretor discorda da sua planilha. Que registro você confrontaria com ele e como isso mudaria o preço usado?",
    "Dois apartamentos com a mesma planta e no mesmo prédio podem ser observações distintas.",
    "Identifique cada unidade e a independência da negociação.",
    "Se o mesmo apartamento foi anunciado com dois preços, a diferença entre eles já mede o desconto de fechamento.",
    "É preciso conhecer o preço fechado."
  ],
  [
    "O contratante contesta sua metragem. Que medida você mostraria no croqui e o que ainda precisa ser conferido?",
    "Uma planta antiga pode ajudar a orientar a vistoria sem provar o estado atual.",
    "Identifique a data e confronte as mudanças no local.",
    "A área inacessível pode ser tratada como vistoriada quando aparece na planta aprovada.",
    "O documento não substitui a observação direta."
  ],
  [
    "O revisor quer retirar uma oferta. Que característica do imóvel você verificaria antes e como mostraria o efeito da escolha?",
    "Uma observação central na distribuição pode pertencer a outro segmento.",
    "Preço próximo não garante comparabilidade.",
    "Dois bairros com o mesmo coeficiente de variação têm o mesmo preço médio.",
    "O coeficiente expressa dispersão relativa."
  ],
  [
    "O banco quer usar seu resultado como garantia de uma venda futura. Que incerteza ficou fora da sua conta?",
    "Aumentar o número de vendas independentes pode reduzir o erro padrão sem eliminar a dispersão dos negócios.",
    "Precisão da média e dispersão individual são diferentes.",
    "Uma média estimada com grande precisão garante que o próximo comprador pagará perto dela.",
    "Há variação individual mesmo com média bem estimada."
  ],
  [
    "Mostre ao comprador qual característica variou, o que ficou constante e em que faixa você usaria essa conclusão.",
    "Em uma equação linear, o intercepto pode tornar o preço médio por metro diferente do efeito de um metro adicional.",
    "O preço médio também distribui a parte fixa pela área.",
    "Uma associação entre metragem e preço prova o ganho de uma reforma que aumente a área.",
    "A regressão observacional pode refletir outros atributos."
  ],
  [
    "Seu colega prefere outra equação. Qual observação ou erro de previsão você usaria para comparar as duas?",
    "Erros positivos e negativos podem se anular na média simples dos resíduos.",
    "Observe também erros absolutos ou quadráticos.",
    "Uma venda reservada para validar o modelo pode entrar no ajuste antes do teste sem afetar sua independência.",
    "Isso mistura treinamento e teste."
  ],
  [
    "Explique ao revisor de onde veio o ajuste, a qual imóvel ele se aplica e como perceberia uma inversão.",
    "Dois ajustes sucessivos de 10% sobre o saldo produzem aumento de 21%.",
    "Multiplique 1,10 por 1,10.",
    "Um fator estimado em outra cidade se aplica diretamente quando a metragem é igual.",
    "Também importa a semelhança de mercados e condições."
  ],
  [
    "O proprietário quer entender o total da planilha. Separe o que foi medido do que depende de uma premissa de mercado.",
    "Dois imóveis de custo semelhante podem ter aceitação diferente no mercado.",
    "Localização e demanda influenciam o preço.",
    "Uma reforma de cozinha permite zerar a idade de todos os sistemas da casa.",
    "A intervenção tem alcance específico."
  ],
  [
    "O investidor vai usar sua conta no fluxo de caixa. Que entrada ou despesa você conferiria no contrato e por quê?",
    "Um mês de carência pode ter ocupação física e nenhuma receita de aluguel.",
    "Diferencie uso e recebimento.",
    "Uma taxa extraída de aluguéis brutos serve diretamente à renda líquida se os imóveis ficam no mesmo prédio.",
    "A base da taxa precisa ser compatível com a renda."
  ],
  [
    "O síndico precisa decidir o que fazer amanhã. Qual observação sustenta sua orientação e o que ainda exige investigação?",
    "Uma mancha pequena pode merecer prioridade se houver risco às pessoas.",
    "Extensão e gravidade medem coisas diferentes.",
    "A classificação de prioridade identifica por si só a origem de uma infiltração.",
    "Determinar a causa exige investigação."
  ],
  [
    "O contratante questionou o orçamento. Qual medição sustenta o custo e o que ficou fora do escopo?",
    "O preparo da base pode estar incluído no preço de recomposição.",
    "Leia a composição antes de somar serviços.",
    "Uma cotação por metro quadrado já define a quantidade que precisa de reparo.",
    "O preço unitário não mede a extensão do dano."
  ],
  [
    "O fiscal suspeita de cobrança repetida. Indique a linha que você abriria e como conciliaria o consumo com a medição.",
    "Uma composição auxiliar pode ser detalhada para conferência sem somar seu custo novamente.",
    "Distinga memória analítica de parcela adicional.",
    "Toda sobra causada por embalagem fechada representa perda de execução.",
    "Pode haver saldo aproveitável em outra etapa."
  ],
  [
    "O banco pede que você traduza o intervalo em linguagem simples. O que os limites dizem e o que não garantem?",
    "Dois intervalos de mesma amplitude relativa podem ter larguras monetárias distintas.",
    "As estimativas centrais podem ser diferentes.",
    "Uma largura de R$ 40 mil equivale a margem de R$ 40 mil para cada lado em intervalo simétrico.",
    "A margem de cada lado é metade da largura."
  ],
  [
    "O cliente quer abater o reparo. Quais parcelas você confrontaria para identificar se o mesmo efeito já entrou no valor?",
    "Um item pode aparecer na memória de dois orçamentos sem ser cobrado duas vezes no consolidado.",
    "Confira a soma efetiva e a alocação de cada parcela.",
    "O custo integral de reparo mede exatamente a reação de qualquer comprador ao dano.",
    "A perda de mercado requer evidência própria."
  ]
];
const situacoes={
  "m01": [
    "O cliente traz um laudo anterior à entrega de uma estação de metrô. O índice ficou estável. Como responder ao pedido de valor atual?",
    "Pesquisar vendas após a abertura e comparar acessos.",
    "Repetir o valor antigo porque o índice não mudou.",
    "Atualizar o custo da obra pelo índice de construção.",
    "A estação pode mudar a procura local. Um índice agregado e o custo da obra não medem esse efeito."
  ],
  "m01b": [
    "A loja mudou de mãos e recebeu uma reforma entre as duas vendas. O comprador quer usar a diferença como valorização do bairro. Que dado falta?",
    "Transações no período com padrão e conservação semelhantes.",
    "O orçamento total que o atual dono gastou na reforma.",
    "O índice de preços ao consumidor acumulado no ano.",
    "O preço mistura tempo e melhoria física. Despesa de reforma não equivale ao valor que o mercado atribui a ela."
  ],
  "m02": [
    "O número de linhas bateu a meta da equipe. Duas imobiliárias, porém, anunciam o mesmo apartamento. Qual contagem você apresenta?",
    "A de imóveis distintos efetivamente usados no ajuste.",
    "A de linhas com telefone e preço confirmados.",
    "A de fontes consultadas ao longo da pesquisa.",
    "Duas fontes ajudam a conferir um preço, mas não criam duas observações independentes."
  ],
  "m02b": [
    "Falta um único documento no dossiê. É a planta que permitiria distinguir área privativa de área comum. O prazo vence hoje. Como proceder?",
    "Avaliar o impacto da falta e pedir prova equivalente ou complementação.",
    "Aceitar a metragem do anúncio pelo alto percentual já entregue.",
    "Usar a área total do condomínio dividida pelo número de unidades.",
    "O peso de uma pendência depende do que ela impede verificar. A porcentagem de documentos entregues não resolve a dúvida."
  ],
  "m03": [
    "Duas fichas têm a mesma foto de fachada e preços diferentes. A portaria confirma dois apartamentos à venda. O que resolve a suspeita de duplicidade?",
    "Confrontar unidade, andar e características internas com as fontes.",
    "Contar uma ficha porque a fotografia pertence ao mesmo prédio.",
    "Contar duas fichas porque os preços pedidos são diferentes.",
    "A fachada identifica o edifício. Uma unidade pode aparecer com preços distintos e duas unidades podem usar a mesma foto."
  ],
  "m03b": [
    "O vendedor aceitou menos dinheiro, mas ficou com um carro do comprador. Como estimar a diferença entre pedido e fechamento?",
    "Apurar o equivalente em dinheiro da parcela dada em troca.",
    "Comparar só o depósito bancário com o pedido original.",
    "Somar ao depósito o preço de tabela de um carro zero.",
    "O carro integra a contraprestação. É preciso conhecer seu valor e as condições da permuta."
  ],
  "m04": [
    "O croqui do apartamento tem uma varanda em L. A soma feita no local supera a área do anúncio. Como conferir o levantamento?",
    "Dividir o contorno em figuras sem sobreposição e conferir as cotas.",
    "Usar o retângulo externo e compensar pela espessura das paredes.",
    "Conciliar a medição e o anúncio pela média aritmética.",
    "O retângulo externo pode incluir um vazio. A média não localiza a origem da divergência."
  ],
  "m04b": [
    "O inquilino trancou o depósito. Há fotos antigas dele no anúncio. O que deve constar na vistoria?",
    "Identificar a parte não visitada e dizer como a restrição afeta o parecer.",
    "Registrar o estado das fotos como observado na data da visita.",
    "Aplicar ao depósito o estado do cômodo vizinho por continuidade.",
    "As fotos podem documentar outra data. Identificar o limite da observação permite decidir se cabe retorno ao local."
  ],
  "m05": [
    "Uma venda aparece acima do limite superior do boxplot. O corretor informa que havia duas vagas extras. O que você faz antes de excluir?",
    "Confirmar as vagas e testar se explicam a diferença de preço.",
    "Substituir a venda pelo limite superior do gráfico.",
    "Eliminar o ponto antes de verificar a matrícula das vagas.",
    "O gráfico aponta um caso a investigar. Uma diferença de atributos pode explicar um preço legítimo."
  ],
  "m05b": [
    "Dois bairros têm o mesmo desvio padrão em reais por metro quadrado e médias positivas bem diferentes. Qual leitura apresentar?",
    "Comparar também o desvio em relação à média de cada bairro.",
    "Concluir que os bairros têm igual dispersão proporcional.",
    "Juntar os bairros e calcular um desvio sobre o conjunto.",
    "Uma oscilação de R$ 500 pesa mais onde o unitário médio é menor. A mistura ainda acrescenta diferenças entre bairros."
  ],
  "m06": [
    "A compradora quer saber se uma única venda futura cairá no intervalo calculado para a média. O que você esclarece?",
    "Uma venda individual exige avaliar também a dispersão dos negócios.",
    "O intervalo da média já inclui toda variação entre compradores.",
    "A maior venda observada é o limite de qualquer preço futuro.",
    "A média pode ser estimada com precisão mesmo quando negócios individuais variam bastante."
  ],
  "m06b": [
    "O escritório duplicou a planilha para simular uma amostra maior e o erro padrão caiu. Como revisar o resultado?",
    "Recalcular com as vendas independentes, identificando as repetições.",
    "Adotar a nova precisão porque a fórmula passou a usar mais linhas.",
    "Manter as cópias com outra identificação de fonte.",
    "Repetir o registro aumenta a contagem da fórmula sem acrescentar informação independente."
  ],
  "m07": [
    "No modelo log-log do preço total, a elasticidade da área é 0,7. Um comprador pergunta o efeito de 1% a mais de área, mantido o restante.",
    "Cerca de 0,7% a mais no preço total.",
    "Cerca de R$ 0,70 a mais no preço por m².",
    "Cerca de 1,43% a mais no preço total.",
    "A elasticidade relaciona variações percentuais. Inverter o coeficiente responde a outra pergunta."
  ],
  "m07b": [
    "O modelo linear estima R$ 4 mil por m² adicional, mas o vendedor divide o preço do apartamento pela área e obtém R$ 6 mil. Qual número responde à ampliação de 5 m² dentro da faixa estudada?",
    "O coeficiente de R$ 4 mil, mantendo os demais atributos.",
    "O unitário médio de R$ 6 mil aplicado à área nova.",
    "A diferença de R$ 2 mil entre o médio e o coeficiente.",
    "O coeficiente estima variação marginal. O preço médio também incorpora os demais atributos e o intercepto."
  ],
  "m08": [
    "Uma única cobertura muda bastante a inclinação da reta. Qual anexo ajudaria o revisor a decidir se ela pertence ao conjunto?",
    "Ficha da cobertura e resultados dos ajustes com e sem ela.",
    "Apenas a classificação por distância de Cook em ordem decrescente.",
    "Apenas o ajuste que apresentou o maior R² após a retirada.",
    "Influência mede impacto. Para decidir, também é preciso saber se a cobertura pertence ao segmento estudado."
  ],
  "m08b": [
    "Dois modelos têm erro médio absoluto parecido. Um deles errou muito uma única venda. Que verificação destaca esse risco?",
    "Comparar RMSE e examinar o resíduo dessa venda reservada.",
    "Comparar a média dos erros com sinal em toda a amostra.",
    "Escolher pelo R² do ajuste usado no treinamento.",
    "O quadrado dá peso maior aos erros grandes. A média com sinal pode cancelar erros opostos."
  ],
  "m09": [
    "A tabela de fatores toma como referência um lote plano. O avaliando tem declive e o comparável é plano. Que conferência evita inverter o ajuste?",
    "Conferir a direção da conversão em um par de preços conhecido.",
    "Multiplicar sempre pelo fator publicado para o terreno em declive.",
    "Dividir sempre pelo fator publicado para o terreno em declive.",
    "A operação depende da convenção da tabela e da passagem do comparável para a referência."
  ],
  "m09b": [
    "Dois fatores foram estimados para a mesma vantagem de esquina, um por visibilidade e outro por posição. O que conferir antes de multiplicar?",
    "Se cada fator representa um efeito distinto na pesquisa de origem.",
    "Se o produto fica mais próximo do pedido do proprietário.",
    "Se ambos estão acima de um na tabela de referência.",
    "Dois nomes não garantem dois efeitos independentes. A mesma vantagem pode entrar duas vezes."
  ],
  "m10": [
    "O orçamento da obra nova inclui uma piscina que foi demolida antes da vistoria. Como tratar o item na estimativa das benfeitorias existentes?",
    "Excluir a piscina do levantamento atual e documentar a demolição.",
    "Manter a piscina pelo custo novo com a idade original da casa.",
    "Usar o valor indicado na apólice anterior à demolição.",
    "O orçamento precisa representar o que existia na data de referência. A apólice descreve outra situação."
  ],
  "m10b": [
    "Com o mesmo terreno e as mesmas benfeitorias, o sócio quer entender o risco do fator de comercialização. Que simulação você apresenta?",
    "Variar só o fator em cenários com a mesma base de custos.",
    "Variar terreno, desgaste e fator juntos em cada cenário.",
    "Ajustar o fator até reproduzir o anúncio mais recente.",
    "Para atribuir a diferença ao fator, é preciso manter as demais entradas constantes."
  ],
  "m11": [
    "O aluguel inclui uma verba que o proprietário repassa integralmente ao condomínio. A taxa foi estimada sobre renda líquida. Qual fluxo é coerente?",
    "Separar o repasse e verificar os encargos do proprietário.",
    "Capitalizar o total recebido no extrato do banco.",
    "Descontar duas vezes a verba, na receita e nas despesas.",
    "O repasse não aumenta a renda disponível. Reconcilie recebimentos e despesas antes de aplicar a taxa."
  ],
  "m11b": [
    "A loja ficou dois meses vazia e houve um mês de carência após a ocupação. O dono pergunta quanto entrou no caixa naquele ano.",
    "Conferir os meses efetivamente pagos e separar carência de vacância.",
    "Contar todos os meses com inquilino como aluguel recebido.",
    "Deduzir apenas a carência do aluguel anual contratado.",
    "Ocupação e pagamento são eventos diferentes. Os dois períodos sem receita precisam aparecer no fluxo."
  ],
  "m12": [
    "Há desprendimento recente de revestimento sobre uma passagem. A planilha de prioridades só será fechada amanhã. O que vem primeiro?",
    "Comunicar o risco e providenciar restrição de acesso e avaliação competente.",
    "Aguardar o ranking completo para decidir se a passagem continua aberta.",
    "Priorizar a fachada com maior área de manchas por ser mais extensa.",
    "A matriz auxilia a programação. O indício de risco imediato pede proteção das pessoas e avaliação específica."
  ],
  "m12b": [
    "Duas paredes têm a mesma área manchada. Uma tem o dobro da área total da outra. Qual medida compara a extensão relativa?",
    "A fração manchada de cada parede sobre a respectiva área.",
    "A soma das manchas dividida pela área total do edifício.",
    "O custo de pintura de cada parede dividido pela mão de obra.",
    "A mesma mancha ocupa uma proporção menor na parede maior. Essa proporção não determina a causa."
  ],
  "m13": [
    "O quesito pede o custo de reparar só a faixa afetada. A proposta inclui a pintura de todo o pavimento. Como responder?",
    "Separar o reparo medido e justificar eventual recomposição adicional.",
    "Levar o orçamento integral ao quesito por ser a única proposta recebida.",
    "Ratear a proposta pelo número de apartamentos do pavimento.",
    "O escopo do quesito e a necessidade de acabamento precisam ser demonstrados separadamente."
  ],
  "m13b": [
    "A equipe orçou recomposição em m² e o fornecedor cobra por metro linear. O que falta para comparar as propostas?",
    "Medir a largura da faixa e conferir os serviços incluídos.",
    "Usar o mesmo número de unidades porque a extensão é conhecida.",
    "Escolher o menor preço unitário e aplicar ao comprimento medido.",
    "Converter comprimento em área exige a largura. Ainda é preciso comparar o conteúdo de cada serviço."
  ],
  "m14": [
    "O orçamento lista transporte em linha própria e a composição auxiliar também inclui frete. Como verificar duplicidade?",
    "Conferir origem, destino e trecho coberto em cada parcela.",
    "Retirar o frete mais caro para evitar qualquer repetição.",
    "Manter ambos porque pertencem a níveis diferentes da planilha.",
    "Transporte até a obra e deslocamento interno podem ser distintos. A descrição dos trechos resolve a dúvida."
  ],
  "m14b": [
    "O coeficiente de argamassa já inclui a perda de aplicação. O comprador acrescentou a mesma perda ao pedido. Como reconciliar a compra?",
    "Separar consumo previsto de arredondamento por embalagem.",
    "Somar a perda ao coeficiente e à quantidade de serviço.",
    "Reduzir a área medida na proporção da perda prevista.",
    "Perda já incorporada não deve voltar como adicional. Comprar sacos inteiros é outro ajuste."
  ],
  "m15": [
    "O banco compara intervalos de dois imóveis de valores muito diferentes. Ambos têm a mesma largura em reais. O que permite comparar a amplitude relativa?",
    "Relacionar a largura à estimativa central de cada imóvel.",
    "Comparar somente a largura absoluta dos dois intervalos.",
    "Dividir cada limite superior pelo número de comparáveis.",
    "A mesma largura monetária representa frações diferentes de valores centrais distintos."
  ],
  "m15b": [
    "Um laudo informa limite inferior, superior e margem para cada lado. Qual valor representa a largura total do intervalo?",
    "A diferença entre o limite superior e o inferior.",
    "A distância do centro até o limite superior.",
    "A média aritmética dos dois limites.",
    "A margem de um lado corresponde a meia largura em intervalo simétrico. A média localiza o centro."
  ],
  "m16": [
    "A amostra de mercado já reflete apartamentos com o mesmo problema de conservação do avaliando. O cliente pede descontar o reparo integral. O que conferir?",
    "Que parcela do defeito já está refletida nos preços usados.",
    "Se o orçamento do reparo é menor que o preço médio da amostra.",
    "Se a empreiteira aceita parcelar o custo de recuperação.",
    "Descontar novamente um efeito já incorporado pode subestimar o imóvel. Custo e perda de valor não são equivalentes por definição."
  ],
  "m16b": [
    "Duas propostas incluem a mesma retirada de piso. Uma inclui também o descarte. Como fechar o orçamento consolidado?",
    "Conciliar os serviços por etapa e preservar o descarte uma vez.",
    "Somar as propostas e aplicar um desconto geral de negociação.",
    "Excluir a proposta mais cara com todos os seus serviços.",
    "A remoção pode estar repetida, mas o descarte pode existir só em uma composição. Compare o escopo de cada linha."
  ]
};
function gerador(l,outros,id){
  return r=>{
    const v1=int(r,0,30),v2=v1+int(r,1,9),t1=l.task(v1),t2=l.task(v2);
    const calc=(t,v)=>C(t.prompt+" Informe o resultado com até duas casas decimais, sem separador de milhar.","Qual o resultado?",t.result,
      [t.steps,"Fórmula da aula: "+l.formula,"Excel: "+l.excel],{tolAbs:0.005,dec:2,formula:l.formula});
    if(situacoes[id] && !r.legado){
      const [pergunta,acao,outra,terceira,motivo]=situacoes[id];
      const escolha=M(l.context+" "+t1.critical,unicas([
        [t1.right,true,l.report],...t1.wrong.map(w=>[w,false,l.summary])
      ]));
      const campo=M(pergunta,[[acao,true,motivo],[outra,false,motivo],[terceira,false,motivo]],{parecer:motivo});
      const [,aceita,porQue,recusa,erro]=revisao[Number(id.slice(1,3))-1];
      const conferir=V(recusa,false,erro);
      const validar=V(aceita,true,porQue);
      return [calc(t1,v1),calc(t2,v2),campo,escolha,...emb(r,[conferir,validar])];
    }
    const mc1=M(t1.critical,unicas([
      [t1.right,true,"É a conduta defensável. "+l.report],
      ...t1.wrong.map(w=>[w,false,"Não se sustenta. "+l.summary]),
      [l.pitfall,false,"É justamente o erro frequente desta aula. "+l.remedy]
    ]));
    const dist=emb(r,[...new Set(outros.filter(x=>x&&x!==l.pitfall))]).slice(0,3);
    const mc2=M("Em “"+l.title+"”, qual destas é o erro mais frequente?",[
      [l.pitfall,true,"É o erro frequente desta aula. Como evitar: "+l.remedy],
      ...dist.map(x=>[x,false,"Esse erro pertence a outra lição. Aqui o erro frequente é: "+l.pitfall])
    ]);
    const vf1=V("Nesta aula: "+l.simple,true,"É o resumo da aula. "+l.summary);
    const vf2=V("Em “"+l.title+"”, a prática recomendada é: "+l.pitfall,false,"É o erro frequente, não a prática recomendada. Faça assim: "+l.report);
    return[calc(t1,v1),calc(t2,v2),mc1,mc2,vf1,vf2];
  };
}
function registrar(id,l,outros){const nome="prof:"+id;AP.bancos[nome]=[gerador(l,outros,id)];return nome}
const api={gerador,registrar};
if(typeof module!=="undefined"){module.exports=api;return}
AP.registrarLicao=registrar;
AP.perguntaDeCampo=id=>revisao[Number(id.slice(1,3))-1]?.[0];
/* carrega as 32 lições uma vez, para ter o pool de erros frequentes */
let cache=null;
AP.carregarLicoes=()=>cache||(cache=(async()=>{
  const out={},ap=await import("/static/licoes-v5/aplicacoes.mjs");
  for(let n=1;n<=16;n++){const id="m"+String(n).padStart(2,"0");out[id]=(await import("/static/licoes-v5/"+id+".mjs")).lesson;out[id+"b"]=ap.aplicacao(n)}
  return out})().catch(e=>{cache=null;throw e}));
})();
