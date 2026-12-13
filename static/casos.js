"use strict";
window.cursoCasos = (() => {
  const br = n=>n.toLocaleString("pt-BR",{maximumFractionDigits:4});
  const rs = n=>"R$ "+br(n);
  const numero=(titulo,valor,motivo)=>({titulo,valor,motivo});
  const escolha=(titulo,opcoes,valor,motivo)=>({titulo,opcoes,valor,motivo});
  const nomes=["Pesquisa e comparáveis","Regressão e diagnóstico","Precisão e fundamentação","Auditoria do laudo"];
  function criar(i,tentativa){
    const v=tentativa%7;
    if(i===0){
      const a=80+v*2, pu=6200+v*100, preco=a*pu;
      return {
        local:"Piedade · Jaboatão dos Guararapes",titulo:"Quais anúncios entram na pesquisa?",
        teoria:"O imóvel avaliando é o bem cujo valor você investiga. Um comparável deve pertencer ao segmento relevante e ter características verificáveis. Comece pela área privativa, data, natureza do preço e fonte. Dois anúncios podem descrever uma única unidade.",
        exemplo:"Um apartamento de 75 m² anunciado por R$ 450.000 tem preço pedido de R$ 6.000/m². Divida o preço pela área de referência compatível. O valor de fechamento ainda é desconhecido.",
        fonte:"Parte 1 · 6.1 a 6.6 e seção 9. Parte 2 · 8.2.1.3.",
        dados:"Objetivo: estimar o valor de mercado para orientar a venda. Data de referência: 30/11/2026. Apartamento de "+a+" m² privativos.\n\nA · "+rs(preco)+", "+a+" m², unidade 402.\nB · Mesmo edifício, unidade 402 e mesmas fotos de A, em outro portal.\nC · "+rs(preco+44000)+", 88 m² privativos, outro edifício.\nD · Preço informado, área apenas do terreno.\n\nA e B foram confirmados como a mesma unidade. Todos são anúncios contemporâneos.",
        perguntas:[
          escolha("Qual é a finalidade do trabalho?",["Orientar a venda.","Reproduzir o preço de A.","Determinar o custo da construção."],0,"A finalidade descreve o uso do resultado. Estimar o valor de mercado é o objetivo."),
          numero("Qual é o preço pedido de A em R$/m²?",pu,rs(preco)+" ÷ "+a+" m² = "+rs(pu)+"/m²."),
          escolha("Como tratar B?",["Contar duas observações porque há dois portais.","Preservar as fontes e usar uma única observação justificada.","Apagar os dois registros."],1,"Dois anúncios da mesma unidade não oferecem duas evidências independentes."),
          numero("Quantas unidades distintas têm área privativa informada?",2,"A e B representam uma unidade. C representa outra. A área de D precisa de conferência."),
          escolha("O cliente sugere descontar 10% de todas as ofertas. Qual é sua conduta?",["Aplicar o desconto como regra da norma.","Aceitar anúncios como vendas efetivas.","Investigar diferenças com transações comparáveis e fundamentar qualquer ajuste."],2,"A amostra informa intenção de venda. A diferença para transações precisa de evidência.")
        ],
        redacao:"Quais diligências você faria antes de estimar o valor?",
        referencia:"Preservaria as duas fontes da unidade 402 e registraria a duplicidade. Confirmaria a área privativa de D, buscaria novas unidades comparáveis e investigaria preços negociados. Duas unidades com área conhecida não sustentam a regressão deste curso."
      };
    }
    if(i===1){
      const n=28+v*2, area=72+2*v, previsto=70000+area*5100+24000-8*1800, dif=38000+v*1500;
      return {
        local:"Candeias · Jaboatão dos Guararapes",titulo:"O ajuste merece confiança?",
        teoria:"O coeficiente de cada atributo expressa uma diferença ajustada, mantendo os demais fixos. O resíduo é o observado menos o ajustado. Um resíduo positivo indica que a oferta ficou acima da previsão. Investigue a fonte e a especificação antes de alterar a amostra.",
        exemplo:"Com 24 dados, dois regressores e um intercepto, restam 24 − 2 − 1 = 21 graus de liberdade residuais. Para o item quantidade, compare n com 3, 4 e 6 vezes (k + 1). O teste F trata do conjunto e o t de cada coeficiente.",
        fonte:"Parte 2 · Tabela 1, itens 2, 5 e 6. Anexo A.2.1.6. A equação abaixo é um exercício independente.",
        dados:"Ajuste didático com "+n+" observações e intercepto.\nPreço em R$ = 70.000 + 5.100 × área + 24.000 × vagas − 1.800 × idade.\n\nOferta 12 · "+area+" m², uma vaga, oito anos. Preço observado de "+rs(previsto+dif)+".\nR² = 0,94. Valor-p global = 0,008. Valores-p individuais de área, vagas e idade: 0,004, 0,06 e 0,18.",
        perguntas:[
          numero("Quantos graus de liberdade residuais há?",n-4,n+" − 3 − 1 = "+(n-4)+". O intercepto também consome um grau de liberdade."),
          numero("Qual é o preço ajustado da oferta 12 em reais?",previsto,"70.000 + 5.100 × "+area+" + 24.000 − 14.400 = "+rs(previsto)+"."),
          numero("Qual é o resíduo da oferta 12 em reais, com sinal?",dif,rs(previsto+dif)+" − "+rs(previsto)+" = +"+rs(dif)+"."),
          escolha("Para o item 5, os limites de III, II e I são 10%, 20% e 30%. Para o item 6, são 1%, 2% e 5%. Qual o resultado?",["III nos dois itens.","II no item 5 e III no item 6.","III no item 5 e II no item 6."],1,"O maior p individual é 18%. O p global é 0,8%. A primeira comparação usa o teste bilateral dos regressores e a segunda, o F."),
          escolha("O preço da oferta 12 também apresenta Cook elevado. Como agir?",["Conferir o dado e comparar o cenário com e sem a linha.","Retirar para melhorar o R².","Ignorar porque o R² já é alto."],0,"Influência merece investigação. Uma observação válida pode indicar um atributo relevante que ficou fora da equação.")
        ],
        redacao:"Explique por que um R² de 0,94 não basta para aprovar o modelo.",
        referencia:"O R² resume o ajuste na amostra. Investigaria a oferta 12, os sinais dos coeficientes, o efeito da localização, a dispersão dos resíduos e o erro fora da amostra. A idade merece investigação econômica antes de qualquer retirada."
      };
    }
    if(i===2){
      const centro=500000+v*50000, pct=[36,28,44,52,30,40,50][v], meio=centro*pct/200;
      const g=pct<=30?0:pct<=40?1:pct<=50?2:3;
      return {
        local:"Boa Viagem · Recife",titulo:"Dois graus, duas decisões",
        teoria:"A precisão usa a largura completa do intervalo de confiança de 80% em torno da estimativa central. Divida a largura pelo centro e multiplique por 100. Até 30% corresponde a III, até 40% a II e até 50% a I. Acima disso, justifique a falta de classificação com o diagnóstico do mercado.",
        exemplo:"Na fundamentação, confira os seis itens. Para III, a soma mínima é 16, os itens 2, 4, 5 e 6 precisam valer 3 e os demais pelo menos 2. Para II, o mínimo é 10, os quatro itens precisam valer pelo menos 2 e os demais pelo menos 1. Para I, todos precisam valer pelo menos 1. O grau III tem exigências adicionais.",
        fonte:"Parte 2 · 9.2.1.1, 9.2.1.6, Tabelas 1, 2 e 5. Regressão urbana, caso geral.",
        dados:"Tendência central · "+rs(centro)+".\nIC de 80% · "+rs(centro-meio)+" a "+rs(centro+meio)+".\nIntervalo de predição individual · "+rs(centro-2*meio)+" a "+rs(centro+2*meio)+".\n\nPontos dos itens 1 a 6 em uma ficha hipotética: 3, 3, 3, 2, 2, 3.",
        perguntas:[
          numero("Qual é a largura do IC de 80% em reais?",2*meio,rs(centro+meio)+" − "+rs(centro-meio)+" = "+rs(2*meio)+"."),
          numero("Qual é a amplitude relativa em percentual? Digite apenas o número.",pct,br(2*meio)+" ÷ "+br(centro)+" × 100 = "+pct+"%."),
          escolha("Qual o grau apenas pelo critério de precisão?",["III","II","I","Sem classificação"],g,"A amplitude de "+pct+"% resulta em "+["III","II","I","ausência de classificação"][g]+". A largura do intervalo de predição não entra nessa conta."),
          numero("Qual a soma dos pontos de fundamentação?",16,"3 + 3 + 3 + 2 + 2 + 3 = 16."),
          escolha("Qual o teto indicado pela Tabela 2 para a ficha?",["I","II","III"],1,"Apesar da soma, os itens 4 e 5 valem 2. Ambos precisariam valer 3 para alcançar III.")
        ],
        redacao:"Explique ao solicitante a diferença entre incerteza do resultado e fundamentação do trabalho.",
        referencia:"A amplitude foi de "+pct+"%. Esse indicador descreve a incerteza do ajuste central. A fundamentação envolve documentação e requisitos do modelo. A ficha permite no máximo II, condicionada à confirmação das evidências."
      };
    }
    const centro=600000+25000*v;
    return {
      local:"Auditoria final · Região Metropolitana do Recife",titulo:"Você assinaria este laudo?",
      teoria:"Revise a minuta como responsável técnico. Confira a origem dos valores, o suporte da amostra, a fundamentação e a comunicação da incerteza. O arredondamento permitido de até 1% é diferente de um ajuste por atributo omitido.",
      exemplo:"O campo de arbítrio de até ±15% exige que uma influência relevante não contemplada no modelo seja justificável e que a faixa seja suficiente. O pedido do contratante não demonstra esse efeito. Um laudo completo também precisa identificar a data de referência e apresentar a análise do mercado.",
      fonte:"Parte 1 · 6.8.1 e seção 9. Parte 2 · 8.2.1.5, 9.2.1 e 10.1.",
      dados:"MINUTA PARA REVISÃO\n“Data de referência a definir. Utilizamos 32 vendas confirmadas por anúncios. O apartamento possui 130 m² e a área máxima pesquisada foi 118 m². Grau III em extrapolação. Estimativa central de "+rs(centro)+". Por arredondamento, adoto "+rs(centro*1.12)+" a pedido do cliente.”\n\nO dossiê contém apenas ofertas, sem comprovação de fechamento ou justificativa para o acréscimo.",
      perguntas:[
        escolha("Como corrigir a natureza dos dados?",["Manter vendas porque existem anúncios.","Registrar ofertas e investigar a diferença para preços transacionados.","Aplicar desconto padrão e registrar vendas."],1,"Os anúncios demonstram preços pedidos. Uma correção matemática não transforma a fonte em transação."),
        escolha("Qual correção é necessária no item 4?",["Manter III pela quantidade.","Trocar a área do avaliando para 118 m².","Retirar a indicação de III, pesquisar comparáveis e revisar a extrapolação."],2,"O avaliando está 12 m² acima do máximo. O grau III do item 4 não admite extrapolação."),
        numero("Qual foi o acréscimo percentual proposto?",12,"(Valor proposto ÷ centro − 1) × 100 = 12%."),
        numero("Quanto corresponde a 1% do valor central em reais?",centro/100,rs(centro)+" × 0,01 = "+rs(centro/100)+". Esse limite não é uma autorização para elevar o preço."),
        escolha("Como resolver o pedido antes de assinar?",["Suspender a conclusão, definir a data, revisar o modelo e rejeitar o ajuste sem fundamento.","Aceitar o valor por estar abaixo de 15%.","Informar apenas a data de impressão."],0,"É preciso estabelecer a data de referência e a evidência do resultado. A margem de arbítrio não atende a uma preferência de preço.")
      ],
      redacao:"Reescreva a conclusão da minuta. Registre a natureza dos dados, a extrapolação, a data pendente e a decisão sobre os 12%.",
      referencia:"A pesquisa documenta ofertas. A área do avaliando excede em 12 m² o maior dado pesquisado, impedindo grau III no item 4. A estimativa de "+rs(centro)+" é provisória. Rejeito o acréscimo de 12% sem suporte técnico. Antes de concluir, definirei a data de referência, ampliarei a pesquisa e revisarei o modelo e suas limitações."
    };
  }
  return {nomes,criar};
})();
