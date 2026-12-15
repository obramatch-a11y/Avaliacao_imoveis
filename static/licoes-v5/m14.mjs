export const lesson = {
  title: "Quando uma composição auxiliar duplica o orçamento",
  context:
    "Uma equipe de manutenção mediu o reparo de uma fachada. A composição de revestimento inclui argamassa preparada em obra. Outra linha da planilha cobra de novo a preparação de toda a argamassa. Como revisar o custo antes de enviar a proposta?",
  aim: "Converter coeficientes em consumo e custo, distinguir composição de insumo e detectar dupla contagem.",
  simple:
    "Imagine que cada metro quadrado tem uma receita de recursos. A receita da argamassa pode ser aberta em ingredientes. Ao fechar a conta, some a receita pronta ou seus ingredientes, apenas uma vez.",
  theory: [
    "A unidade paga pelo cliente é o ponto de partida. Para um serviço em m², um coeficiente em m³/m² expressa volume por área executada. Multiplicando pelo preço em R$/m³, sobra R$/m². O cancelamento de unidades revela por que converter área em volume exige conhecer espessura e critérios de consumo.",
    "Uma composição auxiliar reúne recursos usados por um serviço maior. Se dois serviços distintos usam a mesma argamassa, os consumos legítimos se somam. O erro surge ao contabilizar uma composição pronta e seus filhos na mesma parcela. Um código que reaparece na própria cadeia de dependência impede fechar o cálculo até corrigir a referência circular.",
    "Compare material, espessura, aplicação interna ou externa, preparo, acesso e critério de medição com a descrição e o caderno técnico. Um código parecido pode omitir andaimes ou já incluir parte da preparação. Uma composição adaptada deve preservar a origem e a justificativa do ajuste.",
    "Verifique UF, competência e regime em todas as parcelas. Um indicador médio de construção por m² não fornece o preço de um serviço específico. Se faltar preço ou coeficiente, identifique a pendência e apresente o subtotal conhecido separadamente. O exemplo exclui BDI e utiliza custos inteiramente fictícios.",
  ],
  formula:
    "Custo unitário direto = soma de coeficiente × preço unitário de cada recurso. Total = quantidade medida × custo unitário direto.",
  example:
    "Simulação sem código oficial. Em 80 m², a argamassa consome 0,02 m³/m² a R$ 500/m³. Isso representa R$ 10/m². A mão de obra consome 0,6 h/m² a R$ 30/h, mais R$ 18/m². O custo direto é R$ 28/m² ou R$ 2.240. Cobrar a argamassa outra vez acrescentaria indevidamente 1,6 × 500 = R$ 800.",
  excel:
    "Lance coeficientes em B2 e B3, preços em C2 e C3 e área em E2. Use =B2*C2 e =B3*C3 na coluna D. Em F2, calcule =SOMA(D2:D3)*E2 apenas depois de confirmar que as quatro células de insumos têm valores numéricos válidos.",
  app: "Em Orçamentos, confira a unidade, a ficha de origem e as pendências. Na prática isolada abaixo, teste o efeito do consumo da argamassa. Não importe os preços didáticos para um projeto profissional.",
  guided:
    "Se o consumo subir de 0,02 para 0,025 m³/m², o acréscimo é 0,005 × 500 × 80 = R$ 200. Verifique no laboratório. Confirme espessura e perdas já incluídas antes de justificar uma alteração técnica.",
  remedy:
    "Teste somente 10 m² com consumo de 0,03 m³/m². O volume é 0,3 m³. A R$ 400/m³ custa R$ 120. Divida por 10 e confira R$ 12/m².",
  pitfall:
    "Somar o preço fechado da auxiliar aos ingredientes ou aplicar perda sobre um coeficiente que já a contém.",
  report:
    "Entregue quantidades medidas, regras de medição, fonte, competência, regime e exclusões. Separe adaptações, pendências e preço de venda.",
  summary:
    "A composição pode ser expandida para auditoria. Cada recurso deve contribuir uma vez por consumo efetivo.",
  source: "CAIXA · SINAPI, Metodologias e conceitos",
  url: "https://www.caixa.gov.br/Downloads/sinapi-metodologia/Livro_SINAPI_Metodologias_Conceitos.pdf",
  parameters: [
    ["Área (m²)", 80],
    ["Consumo (m³/m²)", 0.02],
    ["Argamassa (R$/m³)", 500],
    ["Trabalho (h/m²)", 0.6],
    ["Mão de obra (R$/h)", 30],
  ],
  calculate: ([q, c, p, h, w]) => {
    if (!q || !c || !p || !h || !w)
      throw Error("Preencha os cinco valores positivos.");
    return {
      "Volume (m³)": q * c,
      "Custo unitário (R$/m²)": c * p + h * w,
      "Direto (R$)": q * (c * p + h * w),
    };
  },
  caveat:
    "Este modelo de duas parcelas exercita a análise dimensional. Não é preço oficial nem orçamento completo de fachada.",
  task: (i) => {
    const q = 50 + 10 * i,
      p = 400 + 20 * i;
    return {
      prompt:
        "Para " +
        q +
        " m² considere 0,03 m³/m² de argamassa a R$ " +
        p +
        "/m³ e 0,5 h/m² a R$ 32/h. Calcule o total direto em reais.",
      result: q * (0.03 * p + 16),
      steps:
        "Some 0,03 × " +
        p +
        " e 0,5 × 32. Multiplique o resultado por " +
        q +
        ".",
      critical:
        "A argamassa pronta foi incluída. Como mostrar os insumos de preparo sem inflar o preço?",
      right:
        "Detalhar os insumos em memória auxiliar e contabilizar a parcela uma única vez.",
      wrong: [
        "Somar o preparo e a auxiliar integralmente.",
        "Excluir a argamassa e usar o indicador médio estadual no lugar.",
      ],
    };
  },
};
