export const lesson = {
  title: "Do custo novo ao valor da residência",
  context:
    "A proprietária de uma casa reformada pergunta se basta somar o terreno ao que gastaria hoje para reconstruí-la. A garagem foi renovada recentemente, mas a cobertura é antiga. A resposta exige separar a história dos componentes da reação do mercado.",
  aim: "Calcular reedição e valor final com residual e depreciação informados. Investigar a origem do fator de comercialização e impedir descontos repetidos.",
  simple:
    "Avalie o lote como terreno. Reconstrua em valores de hoje o custo de cada componente. Desconte a perda correspondente à sua condição e investigue como o mercado precifica o conjunto pronto.",
  theory: [
    "ABNT NBR 14653-2:2011, 8.2.4 · para o terreno, use o comparativo de dados de mercado ou, se inviável, o involutivo. Para benfeitorias, avalie o comparativo direto de custo ou a quantificação de custo. FC depende do mercado na data da avaliação. Assumir 1 por conveniência equivale a impor igualdade entre custo mais terreno e preço sem demonstrá-la.",
    "Auditoria simulada · um orçamento já inclui pintura na composição principal e repete R$ 8 mil em linha separada. Antes de deduzir, confira código, unidade, coeficiente, quantitativo e versão da composição. Confirmada a duplicidade, retire apenas a parcela repetida e refaça a incidência do BDI. Verifique UF, competência e regime do SINAPI. Para CUB, identifique o projeto-padrão e os serviços excluídos.",
    "Separe três evidências. O valor do terreno depende das possibilidades de uso e do mercado na data-base. A reprodução descreve quanto custaria obter novamente as características consideradas. A reedição desconta a depreciação desse custo. Uma nota fiscal antiga pode documentar o escopo, mas não representa automaticamente o custo atual.",
    "Antes de multiplicar área por custo unitário, confronte a área de referência com a medição. Uma garagem descoberta não utiliza a mesma combinação de recursos de uma sala acabada. Se houver equivalência de custo demonstrada, explicite a área real, o coeficiente e a base de comparação. Um adicional já compreendido na referência não volta a entrar no orçamento.",
    "Nesta simulação, o coeficiente de depreciação incide sobre a parcela depreciável. O residual é uma fração do custo novo preservada pelo critério adotado. Se a depreciação atingir 100% dessa parcela, resta o residual. Esse limite é uma hipótese econômica a investigar. A idade aparente e a conservação precisam de evidência de vistoria.",
    "O fator de comercialização compara o valor observado no mercado com a soma do terreno e da reedição de um elemento compatível. Exigir a mesma data-base, os mesmos direitos e escopo reduz a chance de tratar divergência de custos como valorização de mercado. Ajustar o fator para reproduzir o preço pedido pelo proprietário seria circular.",
  ],
  formula:
    "Reedição = custo novo × [1 − (1 − residual) × depreciação]. Valor = (terreno + soma das reedições) × FC. Use taxas como frações na fórmula.",
  example:
    "Terreno de R$ 200.000 e reprodução de R$ 300.000. Residual de 10% preserva R$ 30.000. A perda de 25% sobre R$ 270.000 é R$ 67.500. A reedição é R$ 232.500. Se a análise independente justificar FC de 1,04, a soma de R$ 432.500 resulta em R$ 449.800. O FC aqui é didático.",
  excel:
    "Em A2, B2, C2, D2 e E2 lance terreno, reprodução, residual em %, depreciação em % e FC. Use =B2*(1-(1-C2)*D2) em F2 e =(A2+F2)*E2 em G2. Se houver vários componentes, some apenas a coluna das reedições antes de incluir o terreno uma vez.",
  app: "Em Custos, verifique os comparáveis do fator. Em Evolutivo, confira os campos de cada benfeitoria e a base de depreciação. Use a simulação desta aula para verificar um coeficiente já determinado por outro procedimento.",
  guided:
    "Se o FC cair de 1,04 para 1,00, a diferença é 0,04 × R$ 432.500 = R$ 17.300. Mude somente esse campo no laboratório. A diferença é uma sensibilidade condicional, sem probabilidade associada.",
  remedy:
    "Comece com custo novo de R$ 100 e residual de 20%. A perda de 50% atinge R$ 80 e vale R$ 40. Restam R$ 60. Repita o raciocínio antes de incluir o terreno.",
  pitfall:
    "Deduzir novamente um reparo já capturado no estado de conservação ou depreciar o terreno junto com a edificação.",
  report:
    "Apresente fonte e data de cada custo, memória das áreas, evidência da condição física, hipótese residual e pesquisa de FC. Declare quais danos já entraram na depreciação.",
  summary:
    "Um custo demonstrado ainda requer interpretação do mercado. Separe a parcela depreciável e registre o que o fator representa.",
  source: "SPU · Manual de avaliação de imóveis, método evolutivo",
  url: "https://www.gov.br/gestao/pt-br/assuntos/patrimonio-da-uniao/avaliacao-de-imoveis-da-uniao/manual-de-avaliacao-de-imoveis-2024-r3-final-1.pdf#page=59",
  parameters: [
    ["Terreno (R$)", 200000],
    ["Reprodução (R$)", 300000],
    ["Residual (%)", 10],
    ["Depreciação (%)", 25],
    ["FC", 1.04],
  ],
  calculate: ([vt, c, r, d, f]) => {
    if (r > 100 || d > 100 || !f || !c)
      throw Error(
        "Use taxas até 100% e valores positivos para FC e reprodução.",
      );
    const dep = (c * (1 - r / 100) * d) / 100;
    return {
      "Perda (R$)": dep,
      "Reedição (R$)": c - dep,
      "Valor final (R$)": (vt + c - dep) * f,
    };
  },
  caveat:
    "O percentual de depreciação é um dado do cenário. O laboratório não escolhe método nem FC.",
  task: (i) => {
    const vt = 140000 + i * 5000,
      c = 250000 + i * 10000;
    return {
      prompt:
        "Terreno de R$ " +
        vt +
        ", reprodução de R$ " +
        c +
        ", residual de 20%, depreciação de 30% e FC didático de 1,05. Calcule o valor final em reais.",
      result: (vt + c * 0.76) * 1.05,
      steps:
        "A perda equivale a 80% × 30% do custo novo. Some " +
        vt +
        " a 76% de " +
        c +
        " e multiplique por 1,05.",
      critical:
        "A estimativa de conservação já inclui toda a deterioração da cobertura. Como tratar um orçamento para reparar o mesmo dano?",
      right:
        "Confrontar os escopos e impedir uma segunda dedução da mesma perda.",
      wrong: [
        "Subtrair o reparo integral além da perda calculada.",
        "Ajustar automaticamente o FC pelo custo da cobertura.",
      ],
    };
  },
};
