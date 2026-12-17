export const lesson = {
  title: "O intervalo da média protege uma venda individual?",
  context:
    "Um cliente em Jaboatão recebeu propostas muito diferentes. Você dispõe de vendas verificadas de apartamentos de mesma tipologia e precisa explicar a incerteza da média de preço unitário desse segmento. Trata-se de um estudo preliminar, anterior à avaliação individual.",
  aim: "Distinguir dispersão de vendas, erro padrão e margem de erro. Calcular e interpretar um intervalo bilateral para a média.",
  simple:
    "Imagine repetir a pesquisa várias vezes com grupos independentes. Os preços dentro de cada grupo variam. As médias desses grupos também variam, em geral menos. O erro padrão estima a dispersão dessas médias.",
  theory: [
    "Defina a população antes de escolher uma fórmula. Preço pedido e preço transacionado são variáveis diferentes. Se os apartamentos de frente para o mar estiverem super-representados, aumentar a amostra com mais unidades desse perfil pode estreitar a faixa ao redor de uma média enviesada. O intervalo quantifica um erro amostral sob hipóteses, sem corrigir a seleção.",
    "No modelo elementar, cada venda é uma observação independente com a mesma distribuição. A variância da soma de n observações independentes é n vezes a variância de uma observação. Dividir a soma por n para obter a média divide a variância por n². Ao extrair a raiz, aparece o divisor √n. Anúncios repetidos ou vendas correlacionadas no mesmo empreendimento podem invalidar essa redução.",
    "Quando a população é normal e o desvio populacional é desconhecido, usamos s, o desvio amostral calculado com n − 1 graus de liberdade. A média já foi estimada, o que impõe uma restrição à soma dos desvios. O quantil t incorpora a incerteza adicional. Em amostra pequena, investigue assimetria, concentração e extremos antes de usar essa inferência.",
    "Em repetições sob as mesmas hipóteses, o procedimento de 95% cobre a média populacional em 95% dos intervalos no longo prazo. Um comprador individual enfrenta também a variação entre imóveis. Para um imóvel caracterizado por regressão, a incerteza depende da matriz de projeto e do ponto avaliado. A fórmula desta aula não se transfere diretamente para esse caso.",
  ],
  formula:
    "EP = s / √n. Margem = t × EP. Limites = média ± margem. Use t positivo com probabilidade acumulada 1 − α/2 e n − 1 graus de liberdade.",
  example:
    "Com 16 vendas, média de R$ 5.000/m² e desvio de R$ 400/m², √16 = 4 e EP = 100. Para 95% e 15 graus de liberdade, t ≈ 2,13145. A margem é R$ 213,14/m² usando o quantil sem arredondamento. Os limites são R$ 4.786,86 e R$ 5.213,14 por m². Um preço fora dessa faixa não prova erro em uma venda.",
  excel:
    "Preencha A2 com a média, B2 com s e C2 com n. Em D2 use =B2/RAIZ(C2). Em E2 use =INV.T.BC(0,05;C2-1)*D2 (no Excel em inglês: =T.INV.2T(0.05;C2-1)*D2). Calcule =A2-E2 e =A2+E2. Preserve as casas internas e formate apenas a exibição.",
  app: "Em Análise exploratória, confira distribuição e duplicatas. Na Modelagem, identifique a variável dependente e a escala antes de comparar o intervalo calculado pelo modelo com qualquer referência descritiva.",
  guided:
    "Se o desvio dobrar e o tamanho permanecer fixo, o que acontece? O erro padrão e a margem dobram. Para manter o mesmo erro padrão, seriam necessárias quatro vezes mais observações independentes. O quantil t também muda quando n muda.",
  remedy:
    "Experimente s = 300 e n = 9. Divida 300 por 3, obtendo 100. Multiplicar 300 diretamente por t confunde o desvio das vendas com a precisão da média. Marque no papel qual é a população de interesse.",
  pitfall:
    "Confundir a cobertura da média com o percentual de imóveis dentro da faixa ou tratar a média como avaliação conclusiva do apartamento.",
  report:
    "Registre a população estudada, a natureza das observações, as exclusões justificadas, a data-base, as hipóteses e o nível adotado. Destaque as limitações da seleção e a diferença entre média e previsão individual.",
  summary:
    "O desvio descreve os imóveis. O erro padrão mede a precisão da média sob as hipóteses usadas. Maior precisão não corrige viés.",
  source: "NIST · Confidence limits (mean)",
  url: "https://itl.nist.gov/div898/software/dataplot/refman1/auxillar/conflimi.htm",
  parameters: [
    ["Média (R$/m²)", 5000],
    ["Desvio amostral (R$/m²)", 400],
    ["n", 16],
    ["Quantil t informado", 2.131449545559323],
  ],
  calculate: ([m, s, n, t]) => {
    if (!Number.isInteger(n) || n < 2 || !t || !m)
      throw Error("Use n inteiro ≥ 2 e média e quantil positivos.");
    const ep = s / Math.sqrt(n);
    return {
      "Erro padrão": ep,
      Margem: t * ep,
      "Limite inferior": m - t * ep,
      "Limite superior": m + t * ep,
    };
  },
  caveat:
    "Se alterar n, informe também o quantil correspondente ao nível e aos novos graus de liberdade.",
  task: (i) => {
    const s = 320 + 40 * i,
      m = 4800 + 100 * i,
      t = 2.131449545559323;
    return {
      prompt:
        "Com 16 vendas, média " +
        m +
        " e desvio " +
        s +
        " em R$/m², use t = " +
        String(t).replace(".", ",") +
        ". Informe o limite superior da média com duas casas decimais.",
      result: m + (s * t) / 4,
      steps: "Some " + m + " à margem obtida por " + s + " ÷ 4 × t.",
      critical: "Que interpretação é defensável?",
      right: "O procedimento estima a média sob as hipóteses amostrais.",
      wrong: [
        "95% das vendas devem cair no intervalo.",
        "O limite superior é o valor máximo aceitável do avaliando.",
      ],
    };
  },
};
