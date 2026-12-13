// Cada aula é independente do resultado da API. Os exemplos fixos são identificados.
window.aulas = [
{
nome:"Definir o trabalho",titulo:"Antes de calcular, o que você precisa saber?",
fonte:"Parte 1 · 6.1 a 6.6 e seção 9",regra:"O laudo precisa identificar o solicitante, o objetivo, a finalidade, o bem, a documentação e a data de referência. A escolha do método precisa de justificativa.",
texto:"Imagine uma família que pretende vender um apartamento em Jaboatão dos Guararapes. Ela quer saber quanto pedir. Como avaliador, você precisa combinar qual valor vai investigar, para qual uso e em que data. O preço que a família deseja receber pode ser diferente do valor indicado pelo mercado.",
exemplo:"Objetivo: estimar o valor de mercado. Finalidade: orientar uma venda. O apartamento tem 82 m² privativos, uma vaga e oito anos. Ainda faltam a data de referência, a conferência da documentação e a vistoria. Neste treino, você vai analisar ofertas fictícias.",
pergunta:"O proprietário pede que você confirme o preço do anúncio. Como começar?",
op:["Adotar o anúncio como valor de mercado.","Delimitar o trabalho, conferir o imóvel e investigar comparáveis.","Aplicar um desconto fixo antes da pesquisa."],certa:1,
porque:["O anúncio mostra uma intenção de venda. Ainda falta evidência para estimar o mercado.","Você separou a expectativa do proprietário da pergunta técnica e definiu quais evidências buscar.","Sem confrontar ofertas e negociações, o percentual seria arbitrário."],
pratica:"No caderno, escreva uma frase com o objetivo e outra com a finalidade. Acrescente uma informação que você pediria ao proprietário."
},
{
nome:"Conferir as ofertas",titulo:"48 anúncios representam 48 imóveis?",
fonte:"Parte 2 · 8.2.1.3.2 a 8.2.1.3.5",regra:"Investigue dados representativos do segmento e da data de referência. Diversifique as fontes quando possível e confronte ofertas com transações para investigar diferenças de preço.",
texto:"Um apartamento pode aparecer em duas imobiliárias. Se cada anúncio entrar como uma observação independente, aquele imóvel ganha peso extra. Compare localização, área, atributos, fotografias, data e origem. A coincidência de preço, sozinha, é uma pista fraca.",
exemplo:"Abra as ofertas e compare as linhas 5 e 48. Elas têm os mesmos atributos e preço. No exercício, a repetição foi intencional. Em um trabalho real, procure evidências de que se trata da mesma unidade e preserve a origem dos dois registros.",
pergunta:"Qual procedimento mantém a pesquisa rastreável?",
op:["Conferir a identidade, registrar a evidência e justificar o uso de uma linha se a repetição se confirmar.","Excluir todos os imóveis com o mesmo preço.","Manter os dois porque os IDs são diferentes."],certa:0,
porque:["Assim, o dado original continua disponível e a decisão pode ser auditada.","Unidades distintas podem ter preços iguais. Examine os demais atributos.","O identificador distingue registros. Dois registros podem apontar para a mesma unidade."],
pratica:"Confira os dois registros e liste quais evidências externas faltam para confirmar a duplicidade.",acao:"tabela"
},
{
nome:"Escolher variáveis",titulo:"O que a equação tenta explicar?",
fonte:"Parte 2 · 8.2.1.2 e Anexo A.5",regra:"Defina a variável dependente e escolha atributos que ajudem a explicar a formação do preço. Variáveis dicotômicas não admitem interpolação ou extrapolação.",
texto:"Aqui, Y é o preço total anunciado, em reais. Os regressores X são área, vagas e idade. Cada coeficiente descreve a diferença estimada ao variar um atributo e manter os demais fixos. O intercepto faz parte da conta, mesmo quando o imóvel de área zero não tem sentido econômico.",
exemplo:"Preço estimado = β₀ + 82 × βárea + 1 × βvagas + 8 × βidade. Se o coeficiente da área fosse R$ 5.000/m², mais 4 m² indicariam R$ 20.000 de diferença. Esse coeficiente é ilustrativo. Veja os coeficientes ajustados na memória abaixo.",
pergunta:"Você quer prever o preço total de um imóvel desconhecido. Qual variável provocaria vazamento de informação?",
op:["A área privativa medida.","A idade na data de referência.","O preço por m² calculado com o próprio preço que se quer prever."],certa:2,
porque:["A área pode ser conhecida antes da avaliação.","A idade também pode ser apurada independentemente do preço.","O cálculo já usou a resposta. O ajuste pode parecer excelente e falhar no imóvel novo."],
pratica:"Abra a memória do cálculo. Identifique a unidade de cada coeficiente e investigue por que localização e conservação podem fazer falta.",acao:"base"
},
{
nome:"Avaliar a amostra",titulo:"Quando há dados suficientes?",
fonte:"Parte 2 · Tabela 1, item 2 e Anexo A.2 a",regra:"Na regressão urbana do caso geral, compare n efetivo com 3, 4 e 6 vezes (k + 1) para os patamares I, II e III do item quantidade. Verifique também o número de observações nos grupos aplicáveis.",
texto:"Conte as linhas realmente usadas, depois de tratar ausências, e as colunas explicativas do modelo. Uma variável nominal com quatro categorias pode gerar três colunas indicadoras. O termo +1 corresponde ao intercepto.",
exemplo:"Com k = 3, os patamares são 12, 16 e 24. As 48 linhas do exercício passam no item quantidade. Para uma dicotômica com n = 48, cada grupo precisa de pelo menos 10% de 48, ou seja, 5 registros inteiros. Um grupo com 4 fica abaixo do mínimo.",
pergunta:"Se restassem 20 dados válidos e os mesmos três regressores, qual seria o maior grau apenas no item 2?",
op:["I","II","III"],certa:1,porque:["20 também supera o segundo patamar, de 16.","20 ≥ 16, mas 20 < 24. Isso resolve apenas um dos seis itens.","Para III, seriam necessários pelo menos 24 dados efetivamente utilizados."],
pratica:"Refaça a conta para cinco regressores. Depois compare com a solução.",solucao:"k + 1 = 6. Os patamares passam para 18, 24 e 36 observações."
},
{
nome:"Ler a regressão",titulo:"Um R² alto encerra a análise?",
fonte:"Parte 2 · Tabela 1, itens 5 e 6 e Anexo A.2.1",regra:"A significância individual dos regressores e a significância global do modelo são critérios distintos. Para III, II e I, os limites individuais bilaterais são 10%, 20% e 30%. Para o teste F, são 1%, 2% e 5%.",
texto:"R² resume a variação explicada na amostra. O R² ajustado penaliza a inclusão de regressores. O teste F compara o conjunto com um modelo só de intercepto. O teste t investiga cada coeficiente na presença dos demais. O valor-p não é a probabilidade de a hipótese ser verdadeira.",
exemplo:"Exemplo independente: R² = 0,96, p global = 0,008 e maior p individual = 0,18. O modelo chega ao III no item 6 e ao II no item 5. Verifique colinearidade e sentido econômico antes de modificar a especificação.",
pergunta:"A variável com p = 0,18 deve sair automaticamente?",
op:["Sim, para maximizar o grau.","Sim, pois R² alto prova que ela é redundante.","Não. Investigue a contribuição econômica, a amostra e a relação com outros atributos."],certa:2,
porque:["Excluir para alcançar um patamar pode distorcer a especificação.","R² descreve o conjunto. Ele não mede sozinho a redundância de um regressor.","Uma mudança pede justificativa e nova análise de resíduos, sinais e previsão."],
pratica:"No cenário inicial, compare o maior valor-p individual com o valor-p global. Identifique qual teste responde a cada pergunta.",acao:"base"
},
{
nome:"Investigar resíduos",titulo:"Quanto o imóvel 10 muda a análise?",
fonte:"Parte 2 · Anexo A.2.1.6",regra:"Examine observações atípicas e influentes. A distância de Cook é uma das ferramentas disponíveis. Os limites visuais de triagem deste aplicativo são heurísticas estatísticas.",
texto:"Resíduo = observado − ajustado. Um resíduo positivo indica que o ajuste ficou abaixo do observado. Alavancagem mede quão incomum é a combinação dos atributos. Cook mede a influência da observação no conjunto dos valores ajustados.",
exemplo:"Na aba Influência, procure o imóvel 10. Depois compare a referência de 82 m² com o mesmo imóvel avaliando após omitir a oferta 10. Ao manter os atributos fixos, a diferença fica associada à mudança da amostra.",
pergunta:"A omissão reduziu os erros. Qual é a decisão defensável?",
op:["Verificar fonte, área e atributos omitidos e documentar a decisão antes de excluir.","Excluir porque o indicador melhorou.","Apagar o registro original para não reaparecer."],certa:0,
porque:["Uma observação extrema pode revelar um segmento de mercado ou erro cadastral. A análise deve distinguir os dois.","Isso selecionaria os dados em função do resultado desejado.","Preserve a evidência para permitir reprodução e revisão."],
pratica:"Reajuste sem a oferta 10. Anote a variação em reais e escolha uma informação a conferir antes de retirar o dado.",acao:"sem10"
},
{
nome:"Testar extrapolação",titulo:"O modelo serve para 130 m²?",
fonte:"Parte 2 · Tabela 1, item 4 e 9.2.1.4",regra:"Para o grau III do item 4, a extrapolação não é admitida. Os outros graus envolvem condições adicionais sobre atributos e variação da estimativa na fronteira.",
texto:"A curva de efeito varia um atributo enquanto mantém os demais fixos. A elasticidade expressa quanto a resposta varia em percentual para uma pequena variação percentual no atributo. Essa relação é local e depende da especificação.",
exemplo:"As áreas das 48 ofertas vão de 48 a 118 m². Com 130 m², você está 12 m² além do máximo. Estar 10,17% acima da área máxima é diferente de calcular a variação percentual do preço na fronteira.",
pergunta:"O modelo devolveu um preço para 130 m². O que fazer?",
op:["Aceitar se o intervalo for estreito.","Buscar comparáveis próximos de 130 m² e conferir os limites e a estimativa na fronteira.","Trocar a área do avaliando por 118 m²."],certa:1,
porque:["A incerteza calculada depende do modelo. Um intervalo curto não comprova suporte da amostra.","Amplie a evidência, documente a extrapolação e reavalie a especificação.","118 m² serve para estudar a fronteira, sem substituir a área real."],
pratica:"Simule 130 m². Depois altere apenas a área para 118 m² e compare as estimativas. O enquadramento superior fica sujeito a revisão profissional.",acao:"fora"
},
{
nome:"Calcular precisão",titulo:"Qual intervalo entra na classificação?",
fonte:"Parte 2 · 9.2.3 e Tabela 5",regra:"Use a amplitude relativa do intervalo de confiança de 80% em torno da tendência central. Até 30% corresponde a III, até 40% a II e até 50% a I. Acima de 50%, não há classificação e é preciso justificar com o diagnóstico do mercado.",
texto:"O intervalo de confiança descreve a incerteza do ajuste médio neste modelo linear. A previsão de um imóvel individual incorpora também a dispersão entre observações. Por isso, o intervalo de predição costuma ser maior.",
exemplo:"Para uma estimativa de R$ 500 mil com IC de R$ 410 mil a R$ 590 mil, a largura é R$ 180 mil. Divida pela estimativa: 180 ÷ 500 = 36%. A amplitude completa coloca esse exemplo no grau II de precisão.",
pergunta:"Agora use R$ 600 mil e IC de 80% entre R$ 510 mil e R$ 690 mil. Qual é a classificação?",
op:["III, porque a amplitude é 30%.","II, porque o limite de 30% já pertence ao próximo grau.","III, porque a amplitude é 15%."],certa:0,
porque:["(690 − 510) ÷ 600 = 0,30. O limite é inclusivo.","Exatamente 30% ainda atende ao III.","15% é a semiamplitude. Para esse critério use a largura total."],
pratica:"Faça a conta com os valores do cenário inicial e confira cada etapa na memória.",acao:"base"
},
{
nome:"Pontuar fundamentação",titulo:"16 pontos garantem grau III?",
fonte:"Parte 2 · 9.2.1.1, 9.2.1.6 e Tabelas 1 e 2",regra:"No caso geral, os seis itens valem de 1 a 3 pontos quando atendidos. Os mínimos globais são 6, 10 e 16. Para II, os itens 2, 4, 5 e 6 devem alcançar pelo menos II. Para III, esses quatro precisam de III e os demais, no mínimo II.",
texto:"Avalie na ordem: caracterização do avaliando, quantidade, identificação dos dados, extrapolação, testes individuais e teste global. O grau III também exige laudo completo, coerência e elasticidades, endereços e fontes completos e adoção da tendência central.",
exemplo:"Em um exercício documental, os seis itens receberam 3, 3, 3, 2, 2 e 3. A soma é 16. Observe especialmente os itens 4 e 5. Essa pontuação é um exemplo separado das ofertas de Jaboatão.",
pergunta:"Considerando apenas a tabela de enquadramento, qual o teto do exemplo?",
op:["III, porque a soma alcançou 16.","I, porque há dois itens abaixo de III.","II, porque os itens 4 e 5 não chegaram a III."],certa:2,
porque:["A soma sozinha não satisfaz as condições obrigatórias.","Os dois itens ainda atendem ao mínimo exigido para II.","Os quatro itens obrigatórios alcançam pelo menos II. A soma também supera 10."],
pratica:"Explique no caderno por que um intervalo estreito não resolve a falta de fotos ou identificação dos dados."
},
{
nome:"Justificar o resultado",titulo:"Como defender o valor adotado?",
fonte:"Parte 1 · 6.8.1 e seção 9 · Parte 2 · 8.2.1.5 e 10.1",regra:"O arbítrio de até ±15% exige influência relevante omitida, condições de aplicação e justificativa. Se a faixa for insuficiente, registre a insuficiência do modelo. O arredondamento de até 1% é uma operação distinta.",
texto:"Na conclusão, identifique a data, a origem dos dados, o método, as limitações e a diferença entre a estimativa calculada e o valor adotado. Demonstre a coerência com o mercado e mantenha uma memória reproduzível.",
exemplo:"Para R$ 500 mil, 1% equivale a R$ 5 mil. A faixa aritmética de ±15% iria de R$ 425 mil a R$ 575 mil. Isso não autoriza escolher o extremo para atender à preferência de um cliente, nem representa o IC.",
pergunta:"O cliente quer aumentar o resultado em 12% sem evidência adicional. O que fazer?",
op:["Aceitar, pois 12% cabe no campo.","Manter a análise técnica e documentar por que não há fundamento para esse ajuste.","Registrar a diferença como arredondamento."],certa:1,
porque:["Estar dentro da faixa é insuficiente para justificar a adoção.","A justificativa depende de evidências e do efeito omitido, não da preferência do solicitante.","12% supera o limite de arredondamento e muda materialmente o resultado."],
pratica:"Redija uma conclusão curta para o estudo. Inclua a natureza das ofertas, o imóvel 10, a possível duplicidade e uma limitação. Compare com a sugestão.",solucao:"O cenário estima preços de oferta de apartamentos fictícios. A influência da linha 10 e a possível repetição das linhas 5 e 48 pedem conferência. Sem vistoria, validação das fontes e referência temporal, o resultado serve apenas ao exercício."
}
];
