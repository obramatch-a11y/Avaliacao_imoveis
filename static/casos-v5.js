/* Escritório-escola. Nenhum acesso ao projeto profissional ou a seu armazenamento. */
(() => {
  "use strict";
  const reason = "Premissa fictícia para exercício acadêmico";
  const fmt = (n) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  function exercise(id, k = 0) {
    const area = 80 + 5 * k,
      width = 10 + k,
      rate = 100 + k * 10;
    const evo = (land, unit, age, fc, state) => ({
      terreno: { valor: land, justificativa: reason },
      benfeitorias: [
        {
          descricao: "Casa de ensaio",
          area,
          custo_unitario: unit,
          idade: age,
          vida_util: 40,
          estado: state,
          residual_pct: 10,
          justificativa: reason,
        },
      ],
      comercializacao: { valor: fc, justificativa: reason },
    });
    const data = (
      title,
      client,
      brief,
      doc,
      rows,
      label,
      expected,
      correct,
      wrong,
      guide,
      feedback,
      endpoint = null,
    ) => ({
      id,
      title,
      client,
      brief,
      doc,
      rows,
      label,
      expected,
      correct,
      wrong,
      guide,
      feedback,
      endpoint,
    });
    switch (id) {
      case 1:
        return data(
          "Apartamento em Jaboatão",
          "Lia, proprietária",
          "Estime uma referência exploratória para negociação de apartamento de " +
            area +
            " m², com uma vaga. Use a mediana dos preços unitários de vendas distintas da mesma tipologia.",
          "Ficha de visitas · mesmo condomínio, mês e padrão. A unidade 302 aparece em duas fichas. A 501 é uma oferta sem confirmação de venda.",
          [
            ["Apto", "Área m²", "Valor R$", "Natureza"],
            ["201", 75, 360000, "venda"],
            ["302", 80, 392000, "venda"],
            ["302", 80, 392000, "venda"],
            ["403", 85, 442000, "venda"],
            ["501", 90, 540000, "oferta"],
          ],
          "Referência exploratória (R$)",
          4900 * area,
          "Separar a oferta e consolidar os registros da unidade 302.",
          "Contar as duas fichas como transações independentes.",
          "O valor por m² é preço dividido pela área privativa. Ordene os quocientes das vendas únicas e use o central. Em Excel, use MED nas células saneadas.",
          "Os quocientes são 4.800, 4.900 e 5.200. Multiplique 4.900 pela área alvo. Três negócios de um condomínio limitam a generalização. Busque transações comparáveis adicionais e verifique estado e andar.",
        );
      case 2:
        return data(
          "Terreno urbano no Recife",
          "Rui, comprador",
          "Para uma proposta condicionada, calcule a área líquida após uma faixa não edificável de 3 m ao longo de toda a frente. Considere o lote retangular.",
          "Croqui de medição · frente × profundidade. A matrícula antiga registra outra profundidade. A faixa ainda precisa ser confirmada no município.",
          [
            ["Documento", "Frente m", "Profundidade m"],
            ["Medição", width, 30],
            ["Matrícula", width, 32],
            ["Faixa", width, 3],
          ],
          "Área geométrica fora da faixa (m²)",
          width * 27,
          "Conciliar os documentos e investigar a restrição antes de valorar.",
          "Deduzir automaticamente do valor a mesma proporção da área atingida.",
          "Calcule a área medida e retire o retângulo da restrição. No Excel, multiplique a frente pela diferença das profundidades.",
          "Restam 27 m de profundidade. A perda geométrica não mede, por si, a perda econômica. Compare projetos e potencial de aproveitamento com e sem a faixa.",
        );
      case 3:
        return data(
          "Residência pelo método evolutivo",
          "Ana, coproprietária",
          "Estime o valor para discussão de partilha. Adote o custo documentado da casa e depreciação de Ross-Heidecke no cenário informado.",
          "Ficha de custos · o anexo já integra a área medida. Conservação regular (c), coeficiente 0,0252 no motor. Sem orçamento de reparação adicional.",
          [
            ["Parâmetro", "Valor"],
            ["Terreno R$", 150000],
            ["Área total m²", area],
            ["Anexo já incluso m²", 10],
            ["Custo novo R$/m²", 2500],
            ["Idade anos", 20],
            ["Vida anos", 40],
            ["Residual %", 10],
            ["FC do cenário", 1.04],
          ],
          "Valor do cenário (R$)",
          (150000 + area * 2500 * (1 - 0.9 * (0.375 + 0.625 * 0.0252))) * 1.04,
          "Depreciar apenas a parcela depreciável da benfeitoria.",
          "Depreciar também o terreno e acrescentar o anexo à área medida.",
          "Para idade relativa t, Ross = (t²+t)/2. Combine com a conservação c por d = Ross + (1−Ross)c. Aplique d ao custo novo menos residual. Some o terreno e multiplique pelo FC.",
          "A idade relativa é 0,5. Ross vale 0,375 e a fração mista 0,39075. Aplique-a a 90% do custo novo. O FC é uma premissa da simulação, que exigiria evidência de mercado em trabalho real.",
          ["evolutivo", evo(150000, 2500, 20, 1.04, "c"), "valor"],
        );
      case 4:
        return data(
          "Manchas de umidade",
          "Noemi, síndica",
          "Quantifique a área afetada para dimensionar a investigação de revestimentos. As duas manchas retangulares se sobrepõem.",
          "Mapa de danos · parede interna adjacente à prumada. O relato de chuva é inconclusivo e faltam leituras antes e depois do uso das instalações.",
          [
            ["Região", "Largura m", "Altura m"],
            ["A", 2 + k, 1.5],
            ["B", 1.5, 2],
            ["Interseção", 0.5, 1],
          ],
          "Área da união (m²)",
          (2 + k) * 1.5 + 2.5,
          "Mapear umidade e confrontar hipóteses de fachada e instalações.",
          "Confirmar vazamento de prumada apenas pela posição da mancha.",
          "Some as duas áreas e desconte a interseção uma única vez. O contorno visível não mede a profundidade do dano.",
          "A segunda mancha acrescenta 3 − 0,5 = 2,5 m² à primeira. Documente as condições ambientais e verifique se a área de intervenção supera a área visível.",
        );
      case 5:
        return data(
          "Recuperação de fachada",
          "Condomínio Horizonte",
          "Prepare o custo direto de uma frente de trabalho. Retire os vãos antes de medir o reparo e a pintura. As cotações são didáticas.",
          "Memorial · reparar 25% da área líquida e pintar toda a superfície líquida. Acesso já incluído nos dois preços. O fornecedor reenviou a cotação de pintura.",
          [
            ["Parâmetro", "Valor"],
            ["Largura m", width],
            ["Altura m", 12],
            ["Vãos m²", 20],
            ["Reparo R$/m²", rate],
            ["Pintura R$/m²", 30],
            ["Pintura reenviada R$/m²", 30],
          ],
          "Custo direto (R$)",
          (width * 12 - 20) * (0.25 * rate + 30),
          "Verificar sobreposição dos escopos e registrar o acesso como incluso.",
          "Somar o reenvio da cotação e lançar o acesso uma segunda vez.",
          "Área líquida = largura × altura − vãos. Calcule as duas quantidades e use SOMARPRODUTO no Excel com os respectivos preços.",
          "Cada m² líquido recebe pintura e, em média, um quarto do custo unitário de reparo. A hipótese de 25% requer medição. Separe BDI e imprevistos da estimativa direta.",
        );
      case 6: {
        const rent = 5000 + 500 * k;
        return data(
          "Loja pelo método da renda",
          "Dora, investidora",
          "Estime o valor por capitalização direta de uma renda estabilizada, constante e perpétua. Premissas anuais sem crescimento.",
          "Contrato e demonstrativo · o aluguel é mensal, a despesa não recuperável é anual. IPTU reembolsado pelo locatário. A taxa abaixo é exclusiva do cenário.",
          [
            ["Premissa", "Valor"],
            ["Aluguel mensal R$", rent],
            ["Vacância %", 10],
            ["Despesa anual R$", 6000],
            ["Taxa anual %", 8],
            ["IPTU reembolsado R$", 1200],
          ],
          "Valor capitalizado (R$)",
          (rent * 12 * 0.9 - 6000) / 0.08,
          "Compatibilizar período e base da renda líquida com a taxa.",
          "Dividir o aluguel mensal bruto pela taxa anual.",
          "Anualize a receita, aplique a vacância, subtraia apenas as despesas a cargo do proprietário e divida pela taxa decimal.",
          "A renda anual efetiva representa 10,8 aluguéis. Deduza 6.000 e divida por 0,08. Se houver reformas relevantes ou fluxos irregulares, teste fluxo de caixa explícito.",
        );
      }
      case 7: {
        const cfg = {
          area_vendavel: 800 + 50 * k,
          preco_venda_m2: 6000,
          area_construida: 1200,
          custo_m2: 2200,
          outras_despesas_pct: 5,
          despesas_venda_pct: 6,
          lucro_pct: 12,
          prazo_obra_meses: 8,
          prazo_receb_meses: 16,
          taxa_mensal_pct: 1,
          aquisicao_pct: 4,
          justificativa_projeto: reason,
        };
        const v = cfg.area_vendavel * 6000;
        return data(
          "Potencial de incorporação",
          "Cooperativa Maré",
          "Estime o residual do terreno para decidir se vale avançar ao estudo de viabilidade. Use o modelo simplificado de prazos médios.",
          "Estudo de massa · a área construída contém circulação sem venda direta. Falta validação urbanística. A margem de lucro é uma parcela do VGV deduzida na data-base deste modelo.",
          [
            ["Premissa", "Valor"],
            ["Área vendável m²", cfg.area_vendavel],
            ["Venda R$/m²", 6000],
            ["Construção m²", 1200],
            ["Obra R$/m²", 2200],
            ["Outras despesas % obra", 5],
            ["Vendas % VGV", 6],
            ["Lucro % VGV", 12],
            ["Prazo custo meses", 8],
            ["Prazo receita meses", 16],
            ["Desconto mensal %", 1],
            ["Aquisição % terreno", 4],
          ],
          "Terreno residual (R$)",
          ((v * 0.94) / 1.01 ** 16 -
            (1200 * 2200 * 1.05) / 1.01 ** 8 -
            v * 0.12) /
            1.04,
          "Conferir o potencial urbanístico e testar atraso nas vendas.",
          "Adotar toda área construída como vendável.",
          "VGV = área vendável × preço. Desconte receita líquida e custo a prazos distintos por (1+i) elevado ao prazo. Subtraia o lucro e divida pelo fator de aquisição.",
          "A receita trazida a valor presente é 94% do VGV dividido por 1,01¹⁶. O custo com despesas é 2.772.000 dividido por 1,01⁸. Retire 12% do VGV e divida o saldo por 1,04. Um cronograma mensal pode alterar a conclusão.",
          ["involutivo", cfg, "valor_terreno"],
        );
      }
      case 8: {
        const n = 18 + 3 * k;
        return data(
          "Auditoria de regressão",
          "Escritório Delta",
          "Recalcule o R² ajustado e revise o parecer que selecionou o modelo com maior R² entre 200 tentativas.",
          "Extrato do ajuste · há intercepto. O relatório declara n igual ao número coletado, mas três linhas foram excluídas por dados faltantes. Use a amostra efetiva.",
          [
            ["Campo", "Valor"],
            ["Coletados", n + 3],
            ["Excluídos", 3],
            ["Preditores", 3],
            ["R²", 0.9],
            ["Modelos testados", 200],
          ],
          "R² ajustado em percentual",
          100 * (1 - (0.1 * (n - 1)) / (n - 4)),
          "Examinar influência e validar em dados preservados da busca.",
          "Declarar estabilidade preditiva apenas pelo R² ajustado.",
          "R² ajustado = 1 − (1 − R²)(n − 1)/(n − k − 1), em que k exclui o intercepto. Converta a fração em percentual.",
          "A correção usa " +
            (n - 4) +
            " graus de liberdade residuais. O ajuste penaliza o número de preditores, mas não corrige sozinho a seleção entre 200 tentativas.",
        );
      }
      case 9: {
        const center = 400000 + 20000 * k;
        return data(
          "Garantia bancária simulada",
          "Cooperativa Semente",
          "Calcule a amplitude relativa do intervalo de confiança informado e revise o risco de usar a estimativa como garantia.",
          "Ficha da operação · a matrícula e a vistoria divergem em área. O intervalo refere-se à tendência central e não representa probabilidade de revenda.",
          [
            ["Campo", "Valor"],
            ["Centro R$", center],
            ["Limite inferior R$", center - 35000],
            ["Limite superior R$", center + 45000],
            ["Área matrícula m²", 80],
            ["Área vistoria m²", 92],
          ],
          "Amplitude relativa (%)",
          (80000 / center) * 100,
          "Registrar a divergência, solicitar documentação e analisar seu impacto.",
          "Aprovar o crédito usando o limite superior como preço garantido.",
          "Divida a largura total do intervalo pela estimativa central e multiplique por 100. Não use a meia largura.",
          "A largura é de 80.000. O índice calculado não resolve a diferença de 12 m². Separe avaliação de decisão de crédito. Não se atribui grau normativo nesta prática.",
        );
      }
      case 10: {
        const land = 170000,
          unit = 2800,
          fc = 0.98;
        return data(
          "Projeto integrador",
          "Família Azevedo",
          "Produza uma síntese para negociação. Calcule o cenário evolutivo atual e discrimine no parecer o orçamento independente de reparo, sem descontá-lo novamente.",
          "Laudo de inspeção simulado · a condição e já contempla a deterioração observada, com coeficiente 0,181. O reparo estimado trata da mesma manifestação. A causa ainda exige ensaio.",
          [
            ["Parcela", "Valor"],
            ["Terreno R$", land],
            ["Área m²", area],
            ["Reprodução R$/m²", unit],
            ["Idade anos", 10],
            ["Vida anos", 40],
            ["Residual %", 10],
            ["FC", fc],
            ["Reparo m²", 18],
            ["Preço de reparo R$/m²", 250],
          ],
          "Valor atual do cenário (R$)",
          (land + area * unit * (1 - 0.9 * (0.15625 + 0.84375 * 0.181))) * fc,
          "Apresentar o reparo à parte e indicar os ensaios pendentes.",
          "Abater o reparo integral depois de depreciar pelo mesmo dano.",
          "Separe o orçamento da formação do valor. Calcule Ross com t = idade/vida e combine com a conservação por d = (t²+t)/2 + [1−(t²+t)/2]c. Aplique à parcela depreciável e multiplique a soma de terreno e reedição pelo FC.",
          "O reparo custa 4.500 antes de BDI. Ross vale 0,15625. A deterioração já foi contemplada. Um cenário pós-reparo exigiria rever o estado, o escopo e o impacto no mercado.",
          ["evolutivo", evo(land, unit, 10, fc, "e"), "valor"],
        );
      }
      default:
        throw Error("Caso inválido");
    }
  }
  function anexo(c) {
    const r=c.rows.slice(1);
    const dados = [
      ["Conciliação de fichas", "Compare unidade, área e natureza. Que documento confirmaria o preço fechado?", "Identifique repetições e diferencie oferta de transação.", [1,2,3], "m²"],
      ["Croqui do terreno", "A faixa ocupa toda a frente. Represente a divisa medida e a da matrícula separadamente.", "Quantifique a divergência e solicite levantamento antes de validar os limites.", [0,1,2],"m de profundidade"],
      ["Quadro de áreas", "O anexo integra a edificação principal na medição. Confira a delimitação de cada parte.", "Distinga custo novo, parcela depreciável e residual.", [1,2],"m²"],
      ["Levantamento de danos", "Há duas manchas parcialmente coincidentes. A área comum aparece nas duas fichas.", "Separe o que foi observado da hipótese causal e proponha um teste de confirmação.", [0,1,2],"m²"],
      ["Memorial de fachada", "Identifique os vãos no levantamento e confronte os dois envios de pintura.", "Separe as superfícies de reparo e de acabamento. Registre a revisão do orçamento.", [3,4,5],"R$/m²"],
      ["Fluxo anual de locação", "O aluguel é mensal. O extrato de despesas cobre um ano inteiro.", "Concilie períodos e identifique os valores efetivamente suportados pelo locador.", [0,2,4],"R$/ano"],
      ["Estudo de massa", "A planta comercial distingue a circulação da área vendável. Verifique onde incide o custo de construção.", "Registre hipóteses urbanísticas e situe custos e receitas no tempo.", [0,2],"m²"],
      ["Memória da amostra", "Compare as fichas originais com as linhas presentes na matriz da regressão.", "Justifique as exclusões e discuta validação independente após seleção de modelos.", [0,1],"registros"],
      ["Confronto de áreas", "A matrícula descreve a unidade original. A vistoria encontrou uma ampliação.", "Indique documentos pendentes e como a diferença pode afetar a garantia.", [3,4],"m²"],
      ["Conciliação da depreciação", "O reparo proposto corresponde ao desgaste considerado no estado de conservação.", "Explique como controlar a dupla dedução e identifique o cenário de comparação.", [1,7],"m²"]
    ][c.id-1];
    const [titulo,pergunta,criterio,indices,unidade]=dados;
    const serie=indices.map(i=>{
      const [nome,v,z]=r[i];
      const valor=c.id===2?z:c.id===4?v*z:c.id===6&&i===0?v*12:v;
      return [c.id===1?"Ficha "+(i+1)+" · unidade "+nome:nome,valor];
    });
    const max=Math.max(...serie.map(x=>x[1]));
    const chart=serie.map(([label,v])=>'<div>'+label+' · '+fmt(v)+' '+unidade+
      '<div style="height:8px;margin:4px 0 12px;background:#e6eef8"><div style="height:100%;background:#0a3d91;width:'+100*v/max+'%"></div></div></div>').join("");
    const croqui=c.id===2?'<svg style="max-width:320px;width:100%" viewBox="0 0 260 174" role="img" aria-label="Croqui sem escala, faixa frontal e diferença nos fundos"><rect x="30" y="10" width="200" height="145" fill="#eff6ff" stroke="#0a3d91"/><path fill="#fed7aa" d="M30 130h200v25H30Z"/><path d="M30 30H230" stroke="#0a3d91" stroke-dasharray="5 3"/><g text-anchor="middle" fill="#102c52" font-size="11"><text x="130" y="24">Diferença nos fundos</text><text x="130" y="83">Lote medido</text><text x="130" y="146">Faixa frontal</text><text x="130" y="169" fill="currentColor">Rua · frente de '+r[0][1]+' m</text></g></svg>':"";
    return '<details class="dossie"><summary>Anexo · '+titulo+'</summary><p>Simulação sem escala. '+pergunta+'</p>'+croqui+chart+
      '<p><strong>Antes de entregar</strong> · '+criterio+'</p><label><input type="checkbox"> Conferi unidades e escopo</label><label><input type="checkbox"> Registrei a limitação e a evidência necessária</label></details>';
  }
  function grade(c, answer, choice) {
    const numeric =
        Number.isFinite(answer) && Math.abs(answer - c.expected) <= 0.005000001,
      critical = choice === c.correct;
    return {
      numeric,
      critical,
      score: (numeric ? 7 : 0) + (critical ? 3 : 0),
      pass: numeric && critical,
    };
  }
  function recordAttempt(log,id,variant,g,checks) {
    const n=log.filter(row=>row.caso===id && row.cenario===variant+1).length;
    log.push({caso:id,cenario:variant+1,tentativa:n+1,aposCorrecao:n>0,
      calculo:g.numeric,decisao:g.critical,notaObjetiva:g.score,
      unidadesConferidas:!!checks[0],limitacaoRegistrada:!!checks[1]});
  }
  function worksheet(c) {
    return [
      ["SIMULAÇÃO ACADÊMICA", c.title],
      ...c.rows,
      ["Resultado solicitado", c.label],
      ["Seu cálculo", ""],
      ["Critério de escolha", ""],
      ["Limitações", ""],
    ]
      .map((row) =>
        row
          .map(
            (x) =>
              '"' +
              (typeof x === "number"
                ? String(x).replace(".", ",")
                : x
              ).replaceAll('"', '""') +
              '"',
          )
          .join(";"),
      )
      .join("\r\n");
  }
  if (typeof window === "undefined") {
    module.exports = { anexo, exercise, grade, worksheet, recordAttempt };
    return;
  }
  function download(name, text) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\uFEFF" + text], { type: "text/plain;charset=utf-8" }),
    );
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  window.casosV5 = (root) => {
    const block = document.createElement("details");
    block.className = "casos-v5";
    root.append(block);
    block.innerHTML =
      "<summary>Escritório virtual · 10 demandas simuladas</summary><p>Curso livre · clientes, valores e documentos fictícios. Pratique fora da base profissional. Baixe seu parecer antes de trocar de caso ou sair.</p><label>Demanda<select></select></label><section></section>";
    const menu = block.querySelector("select"),
      pane = block.querySelector("section");
    for (let i = 1; i <= 10; i++)
      menu.add(new Option(i + " · " + exercise(i).title, i));
    const log=[];
    const pilot=document.createElement("div");
    pilot.innerHTML='<p class="count"></p><button type="button" disabled>Baixar tentativas desta sessão</button><p>O arquivo contém somente indicadores objetivos e conferências declaradas. Salve antes de sair do módulo. O parecer exige revisão humana.</p>';
    block.append(pilot);
    const exportLog=pilot.querySelector("button");
    exportLog.onclick=()=>download("tentativas-casos.json",JSON.stringify(log,null,2));
    function progress(){
      const count=new Set(log.map(r=>r.caso)).size;
      pilot.querySelector(".count").textContent=count+" de 10 casos tentados nesta sessão · "+log.length+" entregas";
      exportLog.disabled=!log.length;
    }
    progress();
    let cycle = 0;
    function display() {
      const variant=cycle;
      const c = exercise(+menu.value, variant);
      pane.innerHTML =
        "<h3>Cenário " + (variant+1) + " de 4 · " +
        c.client +
        "</h3><p>" +
        c.brief +
        "</p><p>" +
        c.doc + "</p>" + '<details class="defesa"><summary>Roteiro de defesa e revisão por pares</summary>'+
        '<ol><li>Identifique a evidência usada e a informação que ainda precisa confirmar.</li>'+
        '<li>Reconstrua o cálculo de '+c.label+' no Excel. Mostre unidade, entradas e fórmula.</li>'+
        '<li>Altere uma premissa por vez e explique a direção e a magnitude da mudança.</li>'+
        '<li>Redija uma objeção à sua conclusão e responda indicando o limite dos dados.</li></ol></details>' + anexo(c) + "<p>" +
        '</p><div class="case-scroll" tabindex="0" aria-label="Dados da atividade"><table>' +
        c.rows
          .map(
            (r, i) =>
              "<tr>" +
              r
                .map((cell) =>
                  i
                    ? "<td>" +
                      (typeof cell === "number" ? fmt(cell) : cell) +
                      "</td>"
                    : "<th>" + cell + "</th>",
                )
                .join("") +
              "</tr>",
          )
          .join("") +
        '</table></div><button type="button" class="csv">Baixar planilha CSV</button><details><summary>Orientação metodológica</summary><p>' +
        c.guide +
        "</p></details><p>O cálculo vale 7 pontos e a decisão essencial vale 3. Acerte ambos. A justificativa requer revisão humana.</p><form><label>" +
        c.label +
        ' · duas casas, sem milhar<input inputmode="decimal" required name="answer" pattern="[0-9]+([,.][0-9]+)?"></label><label>Decisão técnica<select name="choice" required><option value="">Escolha</option></select></label><label class="wide">Parecer · objetivo, evidência, método, memória de cálculo, conclusão e limitações<textarea name="memo" required minlength="30" rows="5"></textarea></label><button>Revisar entrega</button></form><div role="status"></div><button hidden class="report">Baixar relatório de desempenho</button> <button class="again">Novo cenário</button>';
      pane.querySelector(".csv").onclick = () =>
        download("Simulacao-" + c.id + ".csv", worksheet(c));
      pane.querySelector(".again").onclick = () => {
        cycle = (cycle + 1) % 4;
        display();
      };
      const form = pane.querySelector("form"),
        status = pane.querySelector("[role=status]"),
        report = pane.querySelector(".report");
      const answers = [c.correct, c.wrong];
      if (Math.random() < 0.5) answers.reverse();
      answers.forEach((x) => form.elements.choice.add(new Option(x, x)));
      form.oninput = () => {
        report.hidden = true;
        status.textContent = "";
      };
      form.onsubmit = async (evt) => {
        evt.preventDefault();
        const input = Object.fromEntries(new FormData(form)),
          button = form.querySelector("button");
        const answer = Number(input.answer.replace(",", "."));
        if (!Number.isFinite(answer)) {
          status.textContent = "Confira o número.";
          return;
        }
        button.disabled = true;
        status.textContent = "Verificando cálculo…";
        try {
          let source = "Cálculo didático local";
          if (c.endpoint) {
            const [api, payload, key] = c.endpoint;
            const response = await fetch("/api/custos/" + api, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payload),
            });
            if (!response.ok) throw Error();
            const value = (await response.json())[key];
            if (!Number.isFinite(value) || Math.abs(value - c.expected) > 1e-6)
              throw Error();
            source = "Motor profissional · " + api;
          }
          if (
            Object.entries(input).some(
              ([key, x]) => form.elements[key].value !== x,
            )
          )
            return;
          if(!pane.contains(form)) return;
          const g = grade(c, answer, input.choice);
          const checks=Array.from(pane.querySelectorAll(".dossie input"),box=>box.checked);
          recordAttempt(log,c.id,variant,g,checks);
          progress();
          const attempt=log.at(-1);
          status.textContent = [
            source,
            g.score +
              "/10 · " +
              (g.pass
                ? "Critérios objetivos atendidos"
                : "Rever e praticar em novo cenário"),
            g.numeric ? "Cálculo correto." : "Reveja a conta e as unidades.",
            g.critical ? "Decisão adequada." : "Critério essencial pendente.",
            c.correct,
            c.label + " · " + fmt(c.expected),
            c.feedback,
            "Parecer pendente de revisão humana.",
          ].join("\n");
          report.hidden = false;
          report.onclick = () =>
            download(
              "Simulacao-" + c.id + ".txt",
              [
                "EXERCÍCIO ACADÊMICO · SEM VALIDADE PROFISSIONAL",
                c.title,
                "Cenário "+attempt.cenario+" · tentativa "+attempt.tentativa+" nesta sessão",
                attempt.aposCorrecao?"Após acesso à correção":"Primeira tentativa registrada nesta sessão",
                "Conferências declaradas · unidades "+(checks[0]?"sim":"pendente")+" · limitações "+(checks[1]?"sim":"pendente"),
                c.client,
                c.brief,
                c.doc,
                worksheet(c),
                pane.querySelector(".dossie").textContent,
                pane.querySelector(".defesa").innerText || pane.querySelector(".defesa").textContent,
                "Resultado informado · " + input.answer,
                input.choice,
                input.memo,
                status.textContent,
              ].join("\n\n"),
            );
        } catch {
          status.textContent =
            "Não foi possível confirmar o resultado no motor profissional. Tente novamente. A tentativa não recebeu nota.";
        } finally {
          button.disabled = false;
        }
      };
    }
    block.addEventListener("abrir-caso", event => {
      const id=Number(event.detail);
      if (!Number.isInteger(id) || id<1 || id>10) return;
      if (id!==Number(menu.value)) {
        if (pane.querySelector("textarea")?.value.trim() &&
            !confirm("Trocar de caso descartará o parecer em edição. Continuar?")) return;
        menu.value=String(id);
        cycle=0;
        display();
      }
      root.querySelector(".learning-nav button:last-child").click();
      block.open=true;
      menu.focus();
      block.scrollIntoView({block:"start"});
    });
    menu.onchange = () => {
      cycle = 0;
      display();
    };
    display();
  };
})();
