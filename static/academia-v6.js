(() => {
  "use strict";
  const root = document.querySelector("#v6"),
    M = AcademiaV6,
    key = "obramatch.academia.v6";
  const q = (s) => root.querySelector(s),
    all = (s) => [...root.querySelectorAll(s)];
  const fmt = (n) => n.toLocaleString("pt-BR", { maximumFractionDigits: 4 }),
    roman = ["sem classificação", "I", "II", "III"];
  const options = (a) =>
    a.map((t, i) => '<option value="' + i + '">' + t + "</option>").join("");
  const details = (name, body) =>
    "<details><summary>" + name + "</summary>" + body + "</details>";
  let state = {},
    locked = false;
  try {
    state = JSON.parse(localStorage.getItem(key) || "{}");
  } catch {
    locked = true;
  }
  state.fields ||= {};
  state.history ||= [];
  state.reviews ||= {};
  state.days ||= [1, 3, 7, 15, 30];
  function save() {
    try {
      if (locked) throw Error();
      localStorage.setItem(key, JSON.stringify(state));
      q("#status6").textContent =
        "Salvo neste navegador · use apenas dados fictícios.";
    } catch {
      q("#status6").textContent =
        "Sem gravação. Exporte seu portfólio antes de sair.";
    }
  }
  function bind(scope) {
    for (const e of all("#work6 [data-save]")) {
      const id = scope + "." + e.dataset.save;
      if (id in state.fields) e.value = state.fields[id];
      e.addEventListener("input", () => {
        state.fields[id] = e.value;
        save();
      });
    }
  }
  const area = (label, id) =>
    "<label>" +
    label +
    '<textarea rows="3" maxlength="5000" data-save="' +
    id +
    '"></textarea></label>';
  const modules = [
    ["Fundamentos", 20, "Delimitar o objeto e a data da proposta", 1],
    ["Normas e ética", 25, "Registrar conflitos e condições de aceitação", 9],
    ["Vistoria", 25, "Confrontar matrícula, planta e medidas", 3],
    ["Mercado", 30, "Separar segmentos e fontes", 2],
    ["Estatística", 35, "Comparar média e mediana após deduplicação", 7],
    ["Inferência", 45, "Estimar coeficientes e incerteza", 1],
    ["Auditoria amostral", 30, "Entregar base bruta e tratada", 7],
    ["Modelagem", 40, "Comparar especificações e domínio", 8],
    ["Diagnóstico gráfico", 40, "Interpretar influência e sensibilidade", 8],
    ["Comparativo e fatores", 25, "Justificar ajustes de mercado", 4],
    ["Evolutivo e custos", 35, "Conciliar terreno, reedição e FC", 6],
    ["Involutivo e renda", 20, "Testar fluxos e taxas", 5],
    ["Laudos", 20, "Vincular conclusão e evidências", 9],
    ["Residência e defesa", 30, "Defender avaliação independente", 10],
  ];
  const tabs = [
    "Minha formação",
    "Norma na prática",
    "Enquadramento",
    "Intervalos",
    "Clínica de gráficos",
    "Escritório virtual",
    "Tutor e revisão",
    "Portfólio",
  ];
  root.innerHTML =
    '<small>OBRAMATCH &nbsp; / &nbsp; ACADEMIA &nbsp; · &nbsp; PRÁTICA URBANA</small><h2 id="title6"></h2><div id="resume6"></div><div class="strip">' +
    tabs.map((t) => "<button>" + t + "</button>").join("") +
    '</div><small id="status6"></small><div id="work6" tabindex="-1"></div>';
  const work = q("#work6");
  function resume() {
    const current =
      document.querySelector("#choose").selectedOptions[0]?.textContent ||
      "Caso guiado";
    q("#title6").textContent = current;
    const done = document.querySelector("#progress").value;
    const due = Object.values(state.reviews).filter(
      (r) => r.due <= Date.now(),
    ).length;
    q("#resume6").innerHTML =
      '<progress aria-label="Caso guiado" max="' +
      aulas.length +
      '" value="' +
      done +
      '"></progress><p>' +
      done +
      " de " +
      aulas.length +
      " questões do caso guiado · " +
      due +
      ' revisões de oficinas vencidas</p><button class="start">Continuar estudando</button> <a href="/#academia">Professor e caderno protegido</a>';
    q(".start").onclick = () =>
      document.querySelector("#lesson").scrollIntoView();
  }
  new MutationObserver(resume).observe(document.querySelector("#choose"), {
    childList: true,
  });
  function show(i, focus = true) {
    work.oninput = null;
    state.tab = i;
    save();
    resume();
    all(".strip button")
      .slice(0, tabs.length)
      .forEach((b, k) => b.setAttribute("aria-pressed", i === k));
    work.innerHTML = "<h3>" + tabs[i] + "</h3>";
    [plan, practice, grade, interval, clinic, office, tutor, portfolio][i]();
    if(i===4)window.OMVideos?.mount(work,"clinica");
    if (focus) work.focus();
  }
  function plan() {
    work.innerHTML +=
      '<p>420 h planejadas · conteúdo parcial. Os tempos do Professor são registrados separadamente. Esta prática livre não confere título ou credenciamento.</p><p><a href="#statsLab">Estatística</a> · <a href="#oficinaCub">CUB</a> · <a href="#practice">Simular 82 m²</a> · <a href="#notes">Caderno</a></p>' +
      details(
        "Ver os 14 módulos e produtos previstos",
        modules
          .map(
            ([t, h, d, c], i) =>
              "<p><b>M" +
              String(i + 1).padStart(2, "0") +
              " · " +
              t +
              " · " +
              h +
              " h</b><br>" +
              d +
              " · caso " +
              c +
              "</p>",
          )
          .join(""),
      ) +
      details(
        "Trilha rural · atividade separada",
        "Parte 3:2019, 7.2 e 7.3. Um cadastro aponta 42 ha e o croqui indica 39 ha. Solicite os documentos de origem, confira perímetro, acesso e uso em vistoria e registre o que permanece incerto. Não transporte a pontuação urbana para o imóvel rural." +
          area("Relacione evidências e limites da conclusão", "rural"),
      );
    bind("plan");
  }
  function grade() {
    work.innerHTML +=
      '<p>Parte 2:2011 · seção 9. Classifique com sua cópia da norma. Esta conferência aplica os mínimos aos graus informados. O mérito das evidências requer revisão humana.</p><label>Método<select id="method">' +
      options(M.rules.map((r) => r[0])) +
      '</select></label><div id="criteria"></div>';
    const method = q("#method");
    method.value = state.method || 0;
    function render() {
      const m = +method.value,
        [name, table, fields] = M.rules[m];
      state.method = m;
      save();
      const extra = [
        "Análise de coerência e elasticidades no ponto estimado",
        "Endereços e fontes completos",
        "Adoção da tendência central",
      ];
      const checks = [
        "Laudo completo",
        ...(m === 0 ? extra : m === 1 ? extra.slice(1) : []),
      ];
      const examples = [
        "Caso R · imóvel integralmente caracterizado. Três variáveis independentes, 24 dados com identificação completa, fotos e visita do autor. Sem extrapolação. Maior p bilateral de 8%, F com p de 0,8%. Laudo completo e endereços registrados. Valor central adotado. A análise de elasticidades está ausente.",
        "Caso F · 12 dados identificados com fotos e inspeção do autor, caracterização de todos os fatores. Multiplicadores conjuntos de 0,75 a 1,10. Laudo completo, fontes e endereços identificados, valor central adotado.",
        "Caso C · orçamento sintético anexado, BDI justificado sem cálculo próprio, depreciação técnica por idade, vida útil e conservação. Laudo completo.",
        "Caso I · projeto básico, venda pelo comparativo com grau II, custos com grau III, prazos e taxas de mercado, fluxo de caixa dinâmico, análise setorial completa, somente dois cenários e simulação com discussão. Laudo completo.",
        "Caso E · terreno e custo de reedição com grau III, fator de comercialização justificado, laudo completo. Ambas as parcelas representam mais de 15% do total.",
      ];
      const solutions = [
        "A pontuação aparente de 18 não basta para III. O teto aritmético é II e a omissão também requer correção pelo item 9.2.1.5 antes da emissão.",
        "3 + 3 + 3 + 2 = 11. O ajuste impede III. Resultado II.",
        "3 + 2 + 2 = 7. O item 1 atende III e os demais atendem II. Resultado III.",
        "Com os demais itens no máximo, 26 pontos. Dois cenários deixam o item 8 em II e impedem III. Resultado II.",
        "3 + 3 + 2 = 8. Os dois primeiros itens sustentam III com o terceiro em II.",
      ];
      q("#criteria").innerHTML =
        '<div class="panel">' +
        examples[m] +
        "</div>" +
        details("Conferir o caso resolvido", solutions[m]) +
        "<p>Tabelas " +
        table +
        " e " +
        (table + 1) +
        " · cenário ordinário, sem critérios excepcionais. " +
        [
          "Regressão não nula. Experimente 3, 3, 3, 1, 3, 3. Qual item impede o grau II?",
          "Com menos de cinco dados, verifique a restrição da nota da tabela 3 antes de pontuar.",
          "Diferencie BDI calculado, justificado e arbitrado.",
          "Confira as fontes de prazos e taxas, além dos cenários.",
          "Sem aplicar a exceção do item 9.5.2.1.",
        ][m] +
        "</p>" +
        fields
          .split("|")
          .map(
            (t, i) =>
              '<div class="fields"><label>' +
              (i + 1) +
              " · " +
              t +
              '<select class="level" data-save="g' +
              i +
              '"><option value="">Pendente</option>' +
              options(["Não atende", "I", "II", "III"]) +
              '</select></label><label>Evidência ou lacuna<input class="proof" data-save="p' +
              i +
              '" maxlength="250" placeholder="Anexo, página e verificação"></label></div>',
          )
          .join("") +
        "<h4>Condições adicionais para III</h4>" +
        checks
          .map((t) => '<label><input type="checkbox"> ' + t + "</label>")
          .join("") +
        '<button id="verify6">Verificar e guardar memória</button><div class="panel" role="status" id="trace">Preencha todos os itens.</div>';
      bind("grade" + m);
      const trace = q("#trace");
      q("#criteria").oninput = () =>
        (trace.textContent = "Cenário alterado. Verifique novamente.");
      q("#verify6").onclick = () => {
        const items = all(".level").map((e) =>
            e.value === "" ? null : +e.value,
          ),
          proof = all(".proof").map((e) => e.value.trim());
        const absent = all("#criteria input[type=checkbox]").flatMap((e, i) =>
          e.checked ? [] : [checks[i]],
        );
        const result = M.grade(m, items, !absent.length);
        if (!result || proof.some((x) => !x)) {
          trace.textContent =
            "Informações insuficientes. Registre o grau e a evidência ou lacuna de cada item.";
          return;
        }
        trace.textContent =
          "Fundamentação " +
          roman[result.level] +
          " · " +
          result.points +
          " pontos.\n" +
          result.trace
            .map(
              (r) =>
                roman[r.level] +
                " exige " +
                r.min +
                " pontos" +
                (r.missing.length
                  ? " · abaixo do mínimo nos itens " + r.missing.join(", ")
                  : " · mínimos individuais atendidos") +
                (r.blocked ? " · sem confirmação de " + absent.join(", ") : ""),
            )
            .join("\n") +
          (m < 2 ? "\nConsulte Intervalos para a precisão." : "");
        state.history.push({
          at: Date.now(),
          name,
          table,
          items,
          proof,
          absent,
          result,
        });
        save();
      };
    }
    method.onchange = render;
    render();
  }
  // Quantis bilaterais de Student gerados por scipy.stats.t.ppf, gl de 2 a 46.
  const quantiles = [
    [1.8856180832, 2.9199855804, 4.3026527297],
    [1.6377443537, 2.3533634348, 3.1824463053],
    [1.5332062741, 2.1318467863, 2.7764451052],
    [1.4758840488, 2.0150483733, 2.5705818356],
    [1.4397557473, 1.9431802805, 2.4469118511],
    [1.4149239277, 1.8945786051, 2.3646242516],
    [1.3968153097, 1.8595480375, 2.3060041352],
    [1.3830287384, 1.8331129327, 2.2621571628],
    [1.3721836411, 1.8124611228, 2.228138852],
    [1.363430318, 1.7958848187, 2.2009851601],
    [1.356217334, 1.7822875556, 2.1788128297],
    [1.3501712888, 1.770933396, 2.1603686565],
    [1.3450303745, 1.7613101358, 2.1447866879],
    [1.3406056079, 1.7530503557, 2.1314495456],
    [1.3367571673, 1.7458836763, 2.1199052992],
    [1.3333793897, 1.7396067261, 2.1098155778],
    [1.3303909436, 1.7340636066, 2.1009220402],
    [1.327728209, 1.7291328115, 2.0930240544],
    [1.325340707, 1.7247182429, 2.0859634473],
    [1.3231878739, 1.7207429028, 2.0796138447],
    [1.3212367416, 1.7171443744, 2.0738730679],
    [1.3194602398, 1.7138715277, 2.0686576104],
    [1.3178359337, 1.7108820799, 2.0638985616],
    [1.3163450727, 1.7081407613, 2.0595385528],
    [1.3149718643, 1.7056179198, 2.0555294386],
    [1.3137029128, 1.7032884457, 2.0518305165],
    [1.3125267816, 1.7011309343, 2.0484071418],
    [1.3114336473, 1.6991270265, 2.0452296421],
    [1.3104150254, 1.6972608866, 2.0422724563],
    [1.3094635495, 1.6955187825, 2.0395134464],
    [1.3085727931, 1.6938887484, 2.0369333435],
    [1.3077371245, 1.692360309, 2.0345152974],
    [1.3069515871, 1.6909242552, 2.0322445093],
    [1.306211802, 1.6895724578, 2.0301079283],
    [1.3055138855, 1.6882977141, 2.028094001],
    [1.3048543815, 1.6870936196, 2.026192463],
    [1.3042302039, 1.6859544602, 2.0243941639],
    [1.3036385886, 1.6848751217, 2.02269092],
    [1.3030770526, 1.6838510133, 2.0210753903],
    [1.302543359, 1.6828780021, 2.0195409704],
    [1.3020354872, 1.6819523575, 2.0180817028],
    [1.3015516077, 1.6810707032, 2.0166921992],
    [1.3010900597, 1.6802299766, 2.0153675744],
    [1.3006493323, 1.6794273927, 2.0141033889],
    [1.3002280477, 1.6786604136, 2.0128955989],
  ];
  function interval() {
    work.innerHTML +=
      "<p>O IC estima a resposta média. A predição de uma nova oferta inclui também sua variação individual. O campo de arbítrio trata de influências relevantes omitidas sob condições específicas. Nenhuma faixa autoriza escolher livremente um preço.</p>" +
      details(
        "Quero entender a matemática",
        "Modelo didático simples com intercepto, erros normais independentes e variância constante. Para área x em m², média de 80 m² e soma dos quadrados centrados de 400n m⁴, h = 1/n + (x − 80)²/(400n). O erro padrão residual s em reais produz margens t·s·√h para média e t·s·√(1+h) para predição. t usa n − 2 graus de liberdade. Alterar n mantendo a dispersão fixa simula outro estudo. Não use diretamente em modelos logarítmicos.",
      ) +
      '<label>Origem<select id="origin"><option>Limites informados</option><option>Simular regressão simples</option></select></label><div class="fields">' +
      [
        "Centro em R$",
        "Limite inferior",
        "Limite superior",
        "Amostra (4 a 48)",
        "Erro padrão residual em R$",
        "Área de 60 a 100 m²",
      ]
        .map(
          (t, i) =>
            "<label>" +
            t +
            '<input type="number" step="any" value="' +
            [500000, 425000, 575000, 24, 45000, 80][i] +
            '" class="param" data-save="' +
            i +
            '"></label>',
        )
        .join("") +
      '<label>Confiança<select id="conf">' +
      options(["80%", "90%", "95%"]) +
      '</select></label></div><div id="ranges" role="status"></div>' +
      details(
        "Mostrar no Excel e no laudo",
        "Com centro em A2 e extremos em B2 e C2, formate =(C2-B2)/A2 como percentual. Com 500 mil e limites de 425 a 575 mil, a largura é 150 mil, ou 30%. Redija indicando centro, nível do IC, limites, amplitude e precisão separada da fundamentação. Teste 575001. Não arredonde antes de classificar.",
      ) +
      details(
        "Norma na prática · 8.2.1.5 e A.10",
        "A faixa de ±15% exige investigar a variável omitida, o motivo da omissão, a suficiência da faixa e a justificativa do ajuste. Se a influência exceder a faixa, reavalie o modelo. Esta oficina não adota valor alternativo. Avaliação intervalar exige análise própria.",
      );
    bind("ic");
    function draw() {
      const sim = q("#origin").selectedIndex,
        inputs = all(".param"),
        out = q("#ranges");
      inputs.forEach((e, i) => {
        e.disabled = sim ? i < 3 : i >= 3;
        e.parentElement.hidden = e.disabled;
      });
      let [c, l, u, n, s, x] = inputs.map((e) => e.valueAsNumber);
      const k = q("#conf").selectedIndex,
        conf = [80, 90, 95][k];
      const bands = [];
      out.textContent = "Confira os limites, unidades e campos numéricos.";
      if (sim) {
        if (
          !Number.isInteger(n) ||
          n < 4 ||
          n > 48 ||
          !(s > 0 && x >= 60 && x <= 100)
        )
          return;
        c = 500000 + 5000 * (x - 80);
        const h = (1 + (x - 80) ** 2 / 400) / n,
          d = quantiles[n - 4][k] * s;
        l = c - d * Math.sqrt(h);
        u = c + d * Math.sqrt(h);
        bands.push([
          "Predição",
          c - d * Math.sqrt(1 + h),
          c + d * Math.sqrt(1 + h),
        ]);
      }
      if (!M.precision(c, l, u)) return;
      const p = M.precision(c, l, u, conf);
      bands.unshift(
        ["IC " + conf + "%", l, u],
        ["Arbítrio potencial", c * 0.85, c * 1.15],
      );
      const span = Math.max(...bands.flatMap(([, a, b]) => [c - a, b - c]));
      out.innerHTML =
        "<p>Centro " +
        money(c) +
        (sim ? " · R$ 500.000 + 5.000 × (área − 80)" : "") +
        "</p>" +
        bands
          .map(
            ([t, a, b], i) =>
              "<div>" +
              t +
              " · " +
              money(a) +
              " a " +
              money(b) +
              '</div><svg viewBox="0 0 400 16" aria-hidden="true"><rect y="4" x="' +
              (200 + (190 * (a - c)) / span) +
              '" width="' +
              (190 * (b - a)) / span +
              '" height="8" fill="' +
              ["#0a3d91", "#ff6f00", "#478080"][i] +
              '"/><path d="M200 0v16" stroke="black"/></svg>',
          )
          .join("") +
        '<p class="panel">' +
        (p
          ? "Amplitude " +
            fmt(p.percent) +
            "% · precisão " +
            roman[p.level] +
            (!p.level ? " · justifique com o diagnóstico de mercado." : "")
          : "A tabela 5 exige IC de 80%.") +
        " Aplicável à regressão e aos fatores · Parte 2:2011.</p>";
    }
    work.oninput = draw;
    draw();
  }
  function distribution(fit) {
    const box = q("#distribution");
    const values = fit.points.map((p) => p.e).sort((a, b) => a - b);
    const quant = (f) => {
      const j = (values.length - 1) * f,
        i = Math.floor(j);
      return values[i] + (values[i + 1] - values[i]) * (j - i);
    };
    const [a, b, c] = [0.25, 0.5, 0.75].map(quant),
      lo = values[0],
      hi = values.at(-1),
      span = hi - lo;
    const limits = values.filter(
      (v) => v >= a - 1.5 * (c - a) && v <= c + 1.5 * (c - a),
    );
    const X = (v) => 25 + (500 * (v - lo)) / span;
    const histogram = Array(8).fill(0);
    values.forEach(
      (v) => histogram[Math.min(7, Math.floor((8 * (v - lo)) / span))]++,
    );
    const keys = ["area", "idade", "vagas", "total"];
    const corr = (k, l) => {
      const center = (key) => {
        const m = rows.reduce((s, d) => s + d[key], 0) / rows.length;
        return rows.map((d) => d[key] - m);
      };
      const u = center(k),
        v = center(l),
        dot = (x, y) => x.reduce((s, n, i) => s + n * y[i], 0);
      return dot(u, v) / Math.sqrt(dot(u, u) * dot(v, v));
    };
    box.innerHTML =
      details(
        "Histograma e boxplot dos resíduos",
        "<p>Faixas de " +
          money(span / 8) +
          " entre " +
          money(lo) +
          " e " +
          money(hi) +
          '. A altura conta ofertas. A última faixa inclui o limite superior.</p><svg viewBox="0 0 550 222">' +
          histogram
            .map((n, i) => {
              const height = (125 * n) / Math.max(...histogram);
              return (
                '<rect x="' +
                (25 + 62.5 * i) +
                '" y="' +
                (150 - height) +
                '" width="60" height="' +
                height +
                '" fill="#0a3d91"/><text x="' +
                (48 + 62.5 * i) +
                '" y="' +
                (144 - height) +
                '">' +
                n +
                "</text>"
              );
            })
            .join("") +
          '<path stroke="#0a3d91" d="M' +
          X(limits[0]) +
          " 190H" +
          X(limits.at(-1)) +
          '"/><rect x="' +
          X(a) +
          '" y="170" width="' +
          (X(c) - X(a)) +
          '" height="40" fill="#aac6f9"/><path d="M' +
          X(b) +
          ' 170v40" stroke="#0a3d91" stroke-width="4"/>' +
          values
            .filter((v) => !limits.includes(v))
            .map(
              (v) =>
                '<circle cx="' + X(v) + '" cy="190" r="5" fill="#ff6f00"/>',
            )
            .join("") +
          "</svg><p>Metade central entre " +
          money(a) +
          " e " +
          money(c) +
          ". Mediana " +
          money(b) +
          ". Bigodes até observações dentro de 1,5 intervalos interquartis dos quartis. Verifique a origem dos extremos antes de decidir.</p>",
      ) +
      details(
        "Matriz de correlação de Pearson",
        '<p>Linhas e colunas na ordem área, idade, vagas e preço total. Relações lineares fortes pedem investigação conjunta. Correlação baixa entre pares não elimina dependência entre várias colunas.</p><div style="overflow:auto"><table><tr><th>Variável</th>' +
          keys.map((k) => "<th>" + k + "</th>").join("") +
          "</tr>" +
          keys
            .map(
              (k) =>
                "<tr><th>" +
                k +
                "</th>" +
                keys.map((l) => "<td>" + fmt(corr(k, l)) + "</td>").join("") +
                "</tr>",
            )
            .join("") +
          "</table></div>",
      ) +
      details(
        "Sensibilidade à área",
        "No ajuste simples, cada m² acrescenta " +
          money(fit.b) +
          " à previsão, sem controle de outras características. Não interprete a inclinação como causa." +
          [65, 75, 82, 95, 110]
            .map(
              (x) =>
                "<p>" +
                x +
                " m² · " +
                money(fit.value + (x - 82) * fit.b) +
                "</p>",
            )
            .join(""),
      ) +
      details(
        "Por que não há mapa geográfico?",
        "As ofertas sintéticas possuem setores, sem coordenadas. Examine os resíduos médios por setor. Agrupamento pode refletir omissões, sem demonstrar dependência espacial." +
          ["A", "B", "C", "D", "E"]
            .map((k) => {
              const pts = fit.points.filter((p) => p.setor === k);
              return (
                "<p>Setor " +
                k +
                " · " +
                pts.length +
                " ofertas · " +
                money(pts.reduce((s, p) => s + p.e, 0) / pts.length) +
                "</p>"
              );
            })
            .join(""),
      );
  }
  function clinic() {
    const metrics = [
      ["Resíduos × ajustados", "e", "R$"],
      ["Observado × estimado", "total", "R$"],
      ["Resíduos × área", "e", "R$"],
      ["Padronizado interno", "r", "desvios"],
      ["Studentizado externo", "t", "desvios"],
      ["Cook", "cook", "índice"],
      ["Alavancagem", "H", "índice"],
      ["DFFITS", "dffits", "índice"],
      ["DFBETAS da área", "slope", "índice"],
      ["Validação deixando um de fora", "loo", "R$"],
      ["Escala-localização", "scale", "√|r|"],
      ["Dispersão de ofertas", "total", "R$"],
      ["Q-Q normal", "r", "desvios"],
    ];
    work.innerHTML +=
      '<p>48 anúncios fictícios · regressão simples do preço total pela área. O simulador profissional abaixo inclui também vagas e idade. Compare especificações antes de interpretar diferenças.</p><label>Diagnóstico<select id="metric">' +
      options(metrics.map((r) => r[0])) +
      '</select></label><div id="plot"></div><label>Investigar oferta<select id="point">' +
      options(rows.map((d) => "#" + d.id + " · " + d.area + " m²")) +
      '</select></label><div class="panel" id="inspect"></div><div id="distribution"></div>' +
      area(
        "Parecer · confira fonte, duplicidade, efeito monetário e decisão. Nenhuma exclusão é permanente.",
        "clinic",
      ) +
      '<a href="#practice">Conferir no simulador multivariado</a>';
    bind("lab");
    const fit = M.fit(rows, 82),
      point = q("#point");
    point.value = 9;
    distribution(fit);
    const normal = [
      -2.31099134, -1.86273187, -1.62498072, -1.4544076, -1.3180109,
      -1.20250826, -1.10114551, -1.00999017, -0.9265376, -0.84908619,
      -0.77642176, -0.70764351, -0.64206138, -0.57913216, -0.51841799,
      -0.45955825, -0.40225007, -0.34623426, -0.29128503, -0.23720211,
      -0.1838047, -0.13092665, -0.07841241, -0.02611368, 0.02611368, 0.07841241,
      0.13092665, 0.1838047, 0.23720211, 0.29128503, 0.34623426, 0.40225007,
      0.45955825, 0.51841799, 0.57913216, 0.64206138, 0.70764351, 0.77642176,
      0.84908619, 0.9265376, 1.00999017, 1.10114551, 1.20250826, 1.3180109,
      1.4544076, 1.62498072, 1.86273187, 2.31099134,
    ];
    const ordered = fit.points.slice().sort((u, v) => u.r - v.r);
    function draw() {
      const k = q("#metric").selectedIndex,
        [name, key, unit] = metrics[k],
        idx = point.selectedIndex;
      const xs = fit.points.map((d) =>
        k === 12
          ? normal[ordered.indexOf(d)]
          : [2, 11].includes(k)
            ? d.area
            : k < 2 || k === 10
              ? d.fitted
              : d.id,
      );
      const ys = fit.points.map((d) =>
        key === "scale" ? Math.sqrt(Math.abs(d.r)) : d[key],
      );
      const lo = Math.min(0, ...ys),
        hi = Math.max(...ys, 0),
        X = (v) =>
          26 +
          (504 * (v - Math.min(...xs))) / (Math.max(...xs) - Math.min(...xs)),
        Y = (v) => 210 - (186 * (v - lo)) / (hi - lo);
      const label =
        k === 12
          ? "quantil normal teórico"
          : [2, 11].includes(k)
            ? "área em m²"
            : k < 2 || k === 10
              ? "estimado em R$"
              : "ID da oferta";
      const guide = [
        "Procure nuvem centrada em zero. Curva sugere forma inadequada. Teste outra especificação.",
        "Compare à diagonal. Desvios sistemáticos por faixa pedem análise dos resíduos.",
        "Procure curvatura ou funil. Confira padrões por setor e padrão construtivo.",
        "Compare o desvio com a dispersão corrigida pela alavancagem.",
        "O denominador usa a variância sem o ponto. Confira a fonte dos extremos.",
        "Picos indicam sensibilidade conjunta do ajuste. Reajuste sem o ponto para investigar.",
        "Extremos de área elevam a alavancagem, mesmo com erro pequeno.",
        "Meça a mudança padronizada da previsão no próprio ponto ao retirá-lo.",
        "Investigue quanto muda a inclinação em erros padrão ao retirar a oferta.",
        "O erro fora do ajuste deve oscilar em torno de zero. Duplicatas podem induzir otimismo.",
        "Uma faixa crescente sugere variância não constante. Compare grupos e teste a hipótese.",
        "Veja se a tendência cresce e se há áreas sem suporte. Verifique as demais características.",
        "Cada resíduo padronizado é posicionado pelo seu posto. Procure alinhamento aproximado. Curvas nas caudas pedem conferência de extremos e especificação. O gráfico não prova normalidade.",
      ];
      q("#plot").innerHTML =
        "<p>X · " +
        label +
        " (" +
        fmt(Math.min(...xs)) +
        " a " +
        fmt(Math.max(...xs)) +
        ")<br>Y · " +
        name.split(" ×")[0] +
        " em " +
        unit +
        " (" +
        fmt(lo) +
        " a " +
        fmt(hi) +
        ')</p><svg viewBox="0 0 560 230" aria-label="Cada ponto representa uma oferta"><path d="M22 10V210H540 M22 ' +
        Y(0) +
        'H540" stroke="#8297b0" fill="none"/>' +
        (k === 1 || k === 12
          ? '<path stroke="#ff6f00" d="M26 ' +
            Y(Math.min(...xs)) +
            "L530 " +
            Y(Math.max(...xs)) +
            '"/>'
          : "") +
        xs
          .map(
            (v, i) =>
              '<circle data-i="' +
              i +
              '" cx="' +
              X(v) +
              '" cy="' +
              Y(ys[i]) +
              '" r="' +
              (idx === i ? 9 : 6) +
              '" fill="' +
              (idx === i ? "#ff6f00" : "#0a3d91") +
              '"><title>#' +
              (i + 1) +
              " · " +
              fmt(ys[i]) +
              "</title></circle>",
          )
          .join("") +
        "</svg><p>" +
        guide[k] +
        " Um alerta isolado não justifica descarte. Anexo A.2.1 · indicadores auxiliares.</p>";
      const d = fit.points[idx],
        alt = M.fit(
          rows.filter((r) => r.id !== d.id),
          82,
        );
      q("#inspect").textContent =
        "#" +
        d.id +
        " · setor " +
        d.setor +
        " · " +
        d.area +
        " m² · vagas " +
        d.vagas +
        " · " +
        d.idade +
        " anos · padrão " +
        d.padrao +
        " · conservação " +
        d.conservacao +
        "\nObservado " +
        money(d.total) +
        " · ajustado " +
        money(d.fitted) +
        " · resíduo " +
        money(d.e) +
        "\n" +
        name +
        " = " +
        fmt(ys[idx]) +
        " · Cook " +
        fmt(d.cook) +
        " · h " +
        fmt(d.H) +
        "\n82 m² com todos " +
        money(fit.value) +
        " · sem #" +
        d.id +
        " " +
        money(alt.value) +
        " · diferença " +
        money(alt.value - fit.value) +
        "\nRMSE de validação " +
        money(fit.rmse) +
        " → " +
        money(alt.rmse) +
        " (amostras diferentes).";
    }
    q("#plot").onclick = (e) => {
      if (e.target.dataset.i != null) {
        point.value = e.target.dataset.i;
        draw();
      }
    };
    point.onchange = q("#metric").onchange = draw;
    draw();
  }
  // Enunciado, conceito, demonstração, desafio paramétrico, solução, auditoria, produto.
  const labs = [
    [
      "Vistoria · 7.1 a 7.3",
      "Compare áreas de mesma natureza. A matrícula identifica o objeto documental. A medição descreve o observado. A Parte 1:2019, 6.3, orienta a vistoria.",
      "A planta aponta 82 m² privativos e a medição preliminar 79 m². Registro 3 m² de diferença, peço conferência de limites e descrevo o acesso restrito.",
      "Planta de 90 m² privativos e medição preliminar de @ m² privativos. Qual a diferença absoluta em m²?",
      76,
      (x) => 90 - x,
      "90 menos a medição. Não substitua a área documental sem apuração.",
      "O laudo troca área privativa por área total sem ressalva.",
      "Ficha com fonte, data, acesso e diligência.",
    ],
    [
      "Comparativo · 8.2.1",
      "Compare atributos, data e mercado antes de normalizar o preço. Preço pedido pode diferir da transação.",
      "R$ 420.000 por 70 m² equivalem a R$ 6.000/m². Etiqueto o dado como oferta e verifico a origem.",
      "Oferta de R$ @ mil e 80 m². Calcule R$/m².",
      400,
      (x) => (x * 1000) / 80,
      "Converta milhares em reais e divida pela área privativa.",
      "Dois anúncios da mesma unidade viraram duas vendas independentes.",
      "Plano de coleta e ficha de proveniência.",
    ],
    [
      "Involutivo · 8.2.2",
      "Parta de um empreendimento hipotético viável. Traga os fluxos à mesma data e discrimine custos, despesas, riscos e remuneração sem duplicar parcelas.",
      "Exemplo simplificado em milhares de reais. Receita de 1.100 em um ano descontada a 10% vale 1.000 hoje. Deduzindo 700 de desembolsos presentes, sobram 300 antes de outras parcelas.",
      "Receita de @ mil em um ano, taxa efetiva anual de 10% e custos presentes de 600 mil. Qual o saldo em mil?",
      990,
      (x) => x / 1.1 - 600,
      "Divida a receita por 1,10 e subtraia 600. É um saldo parcial.",
      "O projeto usa área vendável incompatível com a legislação.",
      "Cenários de absorção com cronograma e restrições.",
    ],
    [
      "Renda · 8.2.3",
      "Vacância reduz receita efetiva. Compatibilize período da taxa e do fluxo. Capitalização perpétua pressupõe estabilidade e não serve a qualquer contrato.",
      "Aluguel mensal de R$ 5.000 e vacância de 10% deixam R$ 4.500. Deduzo R$ 500 mensais do proprietário e obtenho R$ 4.000 líquidos.",
      "Aluguel mensal de R$ @, vacância de 10% e despesas fixas de R$ 600/mês. Qual a renda líquida mensal em reais?",
      6000,
      (x) => x * 0.9 - 600,
      "Reduza a receita em 10% antes de deduzir o gasto fixo.",
      "Uma renda mensal foi dividida por uma taxa anual sem conversão.",
      "Fluxo com vacância, despesas e sensibilidade.",
    ],
    [
      "Evolutivo · 8.2.4",
      "Some o terreno ao custo de reedição, já depreciado, e aplique o fator de comercialização ao conjunto. Sustente o fator com mercado.",
      "Em mil reais, terreno 200, reprodução 400 e perda física 80 dão reedição 320. Com FC hipotético de 1,05, obtenho (200 + 320) × 1,05 = 546.",
      "Terreno de @ mil, reedição de 300 mil e FC de 1,10. Qual o resultado em mil reais?",
      210,
      (x) => (x + 300) * 1.1,
      "Some antes de multiplicar. A perda já entrou na reedição.",
      "A planilha depreciou também o terreno e repetiu a perda da construção.",
      "Memória do terreno, reedição e origem do FC.",
    ],
    [
      "Especificação · 9",
      "A largura relativa do IC de 80% compara a incerteza da média ao centro. Fundamentação depende de critérios próprios.",
      "Centro de 400 mil e extremos de 340 e 460 mil. Divido 120 por 400. Os 30% ficam no grau III da tabela 5.",
      "Centro de 500 mil, limite inferior de 400 mil e superior de @ mil. Qual a amplitude em percentual?",
      550,
      (x) => (x - 400) / 5,
      "Divida a largura por 500 e multiplique por 100.",
      "O parecer usa a meia largura e transfere a precisão para a fundamentação.",
      "Memória separada das tabelas aplicáveis.",
    ],
    [
      "Laudo · 10",
      "O leitor deve conseguir percorrer a cadeia entre fontes, premissas, cálculo e conclusão. Identifique a data e explique diferenças.",
      "O anexo tem 28 registros e duas exclusões justificadas. Espero 26 dados no ajuste e confiro as linhas correspondentes.",
      "A memória lista @ ofertas e três duplicatas removidas, sem outras perdas. Quantas entram no ajuste?",
      32,
      (x) => x - 3,
      "Concilie o inventário bruto e as linhas efetivamente utilizadas.",
      "O texto declara vistoria interna embora só haja registro da fachada.",
      "Conclusão com limitações e índice de evidências.",
    ],
    [
      "Regressão · Anexo A",
      "Resíduo é observado menos estimado. Positivo indica subestimação daquele preço pelo modelo. Não prova erro de cadastro.",
      "Oferta de 540 mil e ajuste de 510 mil dão +30 mil. Investigo conservação e setor, depois comparo o ajuste com e sem o dado.",
      "Ajuste de 520 mil e observado de @ mil. Informe o resíduo com sinal em mil.",
      495,
      (x) => x - 520,
      "Subtraia 520 do observado, mantendo o sinal.",
      "O avaliador excluiu o maior resíduo apenas para aumentar R².",
      "Gráfico anotado e justificativa de manutenção ou revisão.",
    ],
    [
      "Fatores · Anexo B",
      "Explicite a direção da homogeneização. Um multiplicador de 0,95 reduz em 5% o preço do comparável. Verifique origem, validade e domínio.",
      "Um comparável de R$ 6.000/m² vezes fator didático de 0,95 resulta em R$ 5.700/m². Não reutilize esse coeficiente sem evidência.",
      "Preço de R$ @/m² e fator hipotético de 1,04. Qual o preço ajustado em R$/m²?",
      5200,
      (x) => x * 1.04,
      "Multiplique por 1,04. A operação não valida o fator.",
      "Usou-se o inverso do ajuste sem conferir a direção.",
      "Quadro de fatores com fonte e condições de aplicação.",
    ],
  ];
  const annex = [
    [
      "A.2.1.1 · Linearidade",
      "Uma curva nos resíduos pode indicar que a inclinação muda com a área. Compare 60, 80 e 100 m². Se os preços médios forem 300, 420 e 480 mil, os acréscimos de 120 e 60 mil sugerem investigar curvatura. Compare ajustes e erros fora da amostra.",
      2,
    ],
    [
      "A.2.1.2 · Normalidade",
      "Investigue os erros condicionais, não a distribuição bruta dos preços. Se o extremo do Q-Q destoar, confira o cadastro e compare o intervalo com e sem o ponto. A inspeção visual pode ser complementada por teste de normalidade.",
      12,
    ],
    [
      "A.2.1.3 · Homocedasticidade",
      "Dispersão de ±10 mil nos imóveis pequenos e ±80 mil nos grandes sugere variância variável. Inspecione escala-localização e segmentação. Avalie transformação ou ponderação justificada. Erros padrão robustos não corrigem a forma da média.",
      10,
    ],
    [
      "A.2.1.4 · Autocorrelação",
      "Cinco resíduos positivos seguidos podem sinalizar dependência se houver ordem temporal relevante. Reúna datas e localização antes de testar. A ordem dos IDs neste gráfico não substitui a cronologia.",
      3,
    ],
    [
      "A.2.1.5 · Colinearidade",
      "Área e quartos podem carregar informação semelhante. Se o R² da regressão auxiliar de uma variável contra as demais for 0,90, seu VIF é 1/(1−0,90) = 10. É indicador auxiliar. Compare sinais e estabilidade antes de retirar uma característica.",
      11,
    ],
    [
      "A.2.1.6 · Influência",
      "Um ponto longe do centro das áreas pode deslocar a reta mesmo com resíduo pequeno. Selecione a oferta 10, compare Cook, alavancagem e a mudança monetária. Documente a verificação independente da fonte.",
      5,
    ],
    [
      "A.3 · Significância",
      "Um valor-p de 0,08 expressa uma probabilidade de resultado tão extremo ou mais sob a hipótese nula e as premissas do teste. Não é a chance de a hipótese ser verdadeira. Confira cada regressor e o teste global em separado.",
      1,
    ],
    [
      "A.4 · Explicação",
      "Se a soma quadrática residual é 20 e a total é 100, R² = 1 − 20/100 = 0,80 no ajuste com intercepto. Compare previsão fora da amostra na mesma escala. Nunca atribua grau de fundamentação pelo R².",
      9,
    ],
    [
      "A.5 · Dicotômicas",
      "Com elevador = 1 e sem elevador = 0. Se a diferença condicional estimada é 15 mil, não use 0,5 para atribuir 7,5 mil a um equipamento em reforma. Investigue a categoria correta.",
      11,
    ],
    [
      "A.6 · Códigos alocados",
      "Descreva os critérios para enquadrar acabamento nos níveis 1, 2 e 3. Dois imóveis com o mesmo acabamento devem receber o mesmo código. Verifique se a ordem econômica foi respeitada e explicite a escala.",
      11,
    ],
    [
      "A.7 · Códigos ajustados",
      "A categoria C só tem duas observações. Isso não sustenta a extração por dicotômicas com o mínimo de três por característica. Colete mais dados e evite interpolar ou extrapolar esses códigos.",
      11,
    ],
    [
      "A.8 · Agrupamentos",
      "Se o adicional de área nos bairros A e B for 4 e 6 mil por m², investigue a interação entre área e bairro. Compare suporte comum e tamanho dos grupos antes de reunir mercados.",
      2,
    ],
    [
      "A.9 · Apresentação",
      "Um preço expresso em milhares muda a leitura do coeficiente. Para 100 + 5 × área, com 80 m², a previsão é 500 mil reais. Documente escala, domínio, variáveis, transformações e diagnóstico.",
      1,
    ],
    [
      "A.10 · Avaliação intervalar",
      "Com centro de 500 mil e IC de 400 a 600 mil, o campo de ±15% vai de 425 a 575 mil. Para tendência central, examine a interseção conforme A.10.1.1. Não transfira essa largura à classificação da tabela 5.",
      0,
    ],
  ];
  function annexPanel() {
    const panel = document.createElement("details");
    panel.innerHTML =
      "<summary>Roteiro do Anexo A · 14 investigações</summary>" +
      annex
        .map(([name, tip], i) =>
          details(
            name,
            "<p>" +
              tip +
              "</p>" +
              area(
                "Registre hipótese, evidência, teste e impacto no laudo",
                "annex" + i,
              ) +
              '<button data-open="' +
              i +
              '">Investigar na ferramenta</button>',
          ),
        )
        .join("");
    work.append(panel);
    panel.onclick = (ev) => {
      const i = ev.target.dataset.open;
      if (i == null) return;
      if (+i === 13) return show(3);
      show(4);
      q("#metric").value = annex[i][2];
      q("#metric").onchange();
    };
    bind("annex");
  }
  function practice() {
    work.innerHTML +=
      '<small>Oficinas urbanas · ABNT NBR 14653-2:2011 · exercícios autorais simulados</small><label>Oficina<select id="lab6">' +
      options(labs.map((l) => l[0])) +
      '</select></label><div id="task6"></div>';
    annexPanel();
    const select = q("#lab6");
    select.value = state.lab || 0;
    function render() {
      const i = +select.value,
        [title, concept, demo, question, start, solve, tip, error, product] =
          labs[i];
      const prior = state.history.filter((h) => h.lab === i),
        x = start + (prior.length % 11),
        expected = solve(x);
      state.lab = i;
      save();
      q("#task6").innerHTML =
        "<h4>1 · Compreender</h4><p>" +
        concept +
        '</p><h4>2 · Observar</h4><div class="panel">' +
        demo +
        "</div>" +
        details(
          "3 · Faça comigo",
          question.replace("@", start + 12) +
            " " +
            tip +
            " Resultado " +
            fmt(solve(start + 12)) +
            ".",
        ) +
        "<h4>4 · Quero tentar sozinho</h4><label>" +
        question.replace("@", x) +
        '<input id="num6" data-save="num' +
        prior.length +
        '" inputmode="decimal" placeholder="Sem separador de milhar"></label><p>1 questão numérica · tolerância de 0,01 · acima de 7 para avançar. Diagnóstico e defesa dependem de revisão humana.</p><button id="check6">Corrigir e ver minha nota</button><div role="status" id="feedback6"></div>' +
        details(
          "5 · Encontre o erro do engenheiro",
          error +
            area(
              "Localize, fundamente, quantifique o impacto e refaça o cálculo",
              "error",
            ),
        ) +
        details(
          "6 · Defender",
          area(
            product + " Defenda sua decisão e indique o que poderia alterá-la.",
            "defense",
          ),
        ) +
        '<button id="link6">Abrir ferramenta relacionada</button>';
      bind("lab" + i);
      window.OMVideos?.mount(q("#task6"),"lab"+i);
      q("#link6").onclick = () => {
        if (i === 5 || i === 8) show(2);
        else if (i === 7) show(4);
        else if (i === 4) location.hash = "oficinaCub";
        else show(5);
      };
      const feedback = q("#feedback6");
      q("#num6").addEventListener("input", () => {
        q("#feedback6").textContent =
          "Resposta em edição. Corrija para atualizar a nota.";
      });
      function report(h) {
        feedback.className = "panel";
        feedback.textContent =
          (h.correct
            ? "Você foi aprovado nesta etapa. Nota 10/10. "
            : "Vamos reforçar os assuntos que precisam de mais atenção. Nota 0/10. ") +
          "\n" +
          question.replace("@", h.x) +
          "\nSua resposta " +
          fmt(h.value) +
          ". " +
          tip +
          " Referência " +
          fmt(h.expected) +
          ". ";
        const next = document.createElement("button");
        next.textContent = h.correct
          ? i === 8
            ? "Revisar oficinas"
            : "Continuar para a próxima aula"
          : "Refazer avaliação com novos dados";
        next.onclick = () => {
          if (h.correct && i === 8) return show(6);
          if (h.correct) select.value = i + 1;
          render();
          select.scrollIntoView();
        };
        feedback.append(document.createElement("br"), next);
      }
      if (prior.length) {
        report(prior.at(-1));
        feedback.prepend("Tentativa anterior · ");
      }
      q("#check6").onclick = (e) => {
        const raw = q("#num6").value.trim().replace(",", ".");
        if (!/^[+-]?\d+(\.\d+)?$/.test(raw) || !Number.isFinite(+raw)) {
          feedback.textContent = "Informe um número sem separador de milhar.";
          return;
        }
        const correct = Math.abs(+raw - expected) <= 0.0100000001,
          at = Date.now(),
          h = { lab: i, x, expected, value: +raw, correct, at };
        window.OMVideos?.outcome("lab"+i,correct);
        state.history.push(h);
        state.reviews[i] = M.schedule(
          state.reviews[i],
          correct,
          at,
          state.days,
        );
        save();
        report(h);
        resume();
        e.target.disabled = true;
        q("#num6").disabled = true;
        feedback.scrollIntoView({ block: "nearest" });
      };
    }
    select.onchange = render;
    render();
  }
  const cases = [
    [
      "Jaboatão · apartamento",
      "Lia",
      "examinar oferta de compra",
      "82 m² privativos, 8 anos, uma vaga. Planta sem escala. Acesso interno pendente.",
      "Use as 48 ofertas do laboratório. Investigue anúncios 5, 10 e 48.",
      "5 e 48 coincidem nas variáveis. Confirme a unidade antes de deduplicar. O efeito de 10 pede investigação.",
    ],
    [
      "Recife · bairros",
      "Rui",
      "comparar alternativas de aquisição",
      "80 m², bairro A. Cadastro incompleto da garagem.",
      "R$/m² para unidades de 80 m². A tem 5000, 5100, 5200. B tem 7200, 7300, 7400.",
      "Medianas 5100 e 7300. A mistura mascara diferenças. Investigue padrão e localização antes de atribuir causa.",
    ],
    [
      "Maceió · casa",
      "Eva",
      "conferir área para venda",
      "Matrícula de 120 m² construídos. Levantamento de 145 m². Anexo fechado.",
      "Casas em lotes equivalentes de 110, 120 e 130 m² ofertadas por 440, 480 e 520 mil.",
      "A parcela divergente é 25 m². A razão de 4000 por m² não resolve a situação documental nem a extrapolação.",
    ],
    [
      "Paulista · terreno",
      "Ivo",
      "estudar proposta de incorporação",
      "Lote de 360 m² com frente de 12 m. Zoneamento pendente.",
      "Lotes de 300, 360 e 400 m² a 240, 306 e 360 mil. Testada do último ausente.",
      "Indicadores de 800, 850 e 900 por m². Não presuma equivalência de potencial construtivo.",
    ],
    [
      "Loja · locação",
      "Ana",
      "estimar renda operacional",
      "Loja de 100 m², acesso de rua. Contrato sem histórico de vacância.",
      "Aluguéis mensais de 4800, 5000 e 5200. Simule vacância de 10% e gastos de 500.",
      "Com 5000, sobram 4000 por mês. Com 20%, sobram 3500. Investigue contratos e taxa antes de capitalizar.",
    ],
    [
      "Casa · evolutivo",
      "Caio",
      "revisar garantia simulada",
      "150 m², cobertura desgastada. Orçamento de reprodução de 400 mil. Perda estimada em 80 mil.",
      "Terrenos semelhantes de 190, 200 e 210 mil. FC proposto 1,05 sem fonte.",
      "Com 200 de terreno e 320 de reedição, 546 mil é cenário condicional. Pesquise FC ou suspenda a conclusão.",
    ],
    [
      "Auditoria da base",
      "Bia",
      "sanear anúncios",
      "Apartamento de 75 m². Cadastro registra também 90 m² totais.",
      "A e B têm contato e fotos iguais, 375 mil. C tem 390 mil por 75 m². D registra 410 mil sem área.",
      "Verifique A e B antes de unir. C equivale a 5200 por m². Não impute área de D sem fonte.",
    ],
    [
      "Modelo suspeito",
      "Davi",
      "revisar previsão",
      "Unidade de 130 m². Relatório cita R² de 0,999 e inclui preço unitário calculado com o alvo.",
      "Treino de 60, 70, 80 e 90 m² por 300, 350, 400 e 450 mil.",
      "Há vazamento se o preço unitário depende do preço a prever. A área está fora do domínio. Refaça sem vazamento e amplie a pesquisa.",
    ],
    [
      "Auditoria de terceiro",
      "Nina",
      "contestar enquadramento",
      "Parecer sobre apartamento de 80 m². Declara grau III pela precisão. Sem anexos.",
      "Centro de 500 mil, IC de 80% entre 395 e 605 mil. Mercado descrito apenas pela média.",
      "Amplitude de 42%, precisão I. Fundamentação indeterminada. Requisite dados e memória.",
    ],
    [
      "Defesa independente",
      "Leo",
      "decidir sobre compra",
      "Unidade de 85 m². Planta sem identificação de vaga. Não há transações confirmadas.",
      "Ofertas de 80, 85, 90, 95 m² a 400, 442, 477, 494 mil. A última inclui duas vagas.",
      "Valores unitários de 5000, 5200, 5300 e 5200. Defenda diligências e explique por que uma mediana isolada não fecha o laudo.",
    ],
  ];
  const products = [
    "Proposta e finalidade",
    "Checklist documental",
    "Vistoria e restrições",
    "Plano de pesquisa",
    "Base e fontes",
    "Memória de cálculo",
    "Diagnóstico",
    "Enquadramento",
    "Laudo e limitações",
    "Defesa técnica",
  ];
  function office() {
    work.innerHTML +=
      '<p>Dez exercícios de escritório · material simulado e incompleto para investigação. <a href="/static/residencia.html">Abrir também os quatro casos legados</a></p><label>Cliente fictício<select id="client">' +
      options(cases.map((c) => c[0])) +
      '</select></label><div id="file6"></div>';
    const client = q("#client");
    client.value = state.client || 0;
    function render() {
      const i = +client.value,
        [name, person, goal, docs, data, answer] = cases[i];
      state.client = i;
      save();
      q("#file6").innerHTML =
        "<h4>" +
        person +
        " · " +
        goal +
        "</h4><p>" +
        docs +
        '</p><div class="panel">' +
        data +
        '</div><a href="#practice">Laboratório de ofertas</a><p>Produza somente o que as evidências sustentam. Registre diligências e alternativas.</p>' +
        products
          .map((t, j) => details(j + 1 + " · " + t, area(t, j)))
          .join("") +
        '<button id="board">Convocar banca escrita</button><div id="jury"></div>' +
        details(
          "Conferir raciocínio de referência",
          answer + " Soluções alternativas exigem sustentação técnica.",
        );
      bind("case" + i);
      window.OMVideos?.mount(q("#file6"),"case"+i);
      q("#board").onclick = () => {
        const jury = q("#jury");
        jury.replaceChildren();
        for (const [j, role, ask] of [
          [8, "Avaliador", "Que mudança de premissa invalidaria a conclusão?"],
          [6, "Estatístico", "Como verificou o domínio e a sensibilidade?"],
          [7, "Auditor", "Onde está a evidência do critério mais restritivo?"],
          [0, "Cliente", "Que decisão ainda depende de informação adicional?"],
        ]) {
          const text = q('#file6 textarea[data-save="' + j + '"]').value.trim(),
            p = document.createElement("p");
          p.textContent =
            role +
            " · " +
            (text
              ? "“" + text.slice(0, 160) + "” — " + ask
              : "Falta " +
                products[j] +
                ". Registre suas limitações antes da defesa.");
          jury.append(p);
        }
        q('#file6 textarea[data-save="9"]').closest("details").open = true;
      };
    }
    client.onchange = render;
    render();
  }
  function tutor() {
    work.innerHTML +=
      '<p>Tutor local · revisão de oficinas. Tente recordar a solução antes de consultar a explicação. Erros retomam o primeiro intervalo.</p><label>Intervalos crescentes em dias<input id="days" value="' +
      state.days.join(",") +
      '"></label><button id="adjust">Aplicar nas próximas tentativas</button><p id="notice" role="status"></p>';
    q("#adjust").onclick = () => {
      const d = q("#days").value.split(",").map(Number);
      if (
        d.length !== 5 ||
        d.some(
          (a, i) =>
            !Number.isInteger(a) || a < 1 || a > 365 || (i && a <= d[i - 1]),
        )
      ) {
        q("#notice").textContent = "Use cinco números crescentes de 1 a 365.";
        return;
      }
      state.days = d;
      save();
      q("#notice").textContent = "Intervalos atualizados.";
    };
    const order = labs
      .map((_, i) => i)
      .sort(
        (a, b) =>
          (state.reviews[a]?.due ?? Infinity) -
          (state.reviews[b]?.due ?? Infinity),
      );
    for (const i of order) {
      const h = state.history.filter((x) => x.lab === i).at(-1),
        due = state.reviews[i]?.due;
      const card = document.createElement("details");
      card.innerHTML =
        "<summary>" +
        labs[i][0] +
        " · " +
        (due ? new Date(due).toLocaleDateString("pt-BR") : "nova") +
        "</summary><p>" +
        labs[i][3].replace("@", labs[i][4] + 15) +
        "</p>" +
        details(
          "Ver resposta",
          fmt(labs[i][5](labs[i][4] + 15)) + " · " + labs[i][6],
        ) +
        "<p></p><button>Praticar</button>";
      card.querySelector("button").onclick = () => {
        state.lab = i;
        show(1);
      };
      if (h)
        card.querySelector("p:last-of-type").textContent = h.correct
          ? "Último cálculo correto. Agora explique o erro do engenheiro."
          : "Você obteve " +
            fmt(h.value) +
            " em vez de " +
            fmt(h.expected) +
            ". " +
            (h.value === -h.expected
              ? "Confira o sinal. "
              : h.value * 1000 === h.expected
                ? "Converta milhares em reais. "
                : "") +
            labs[i][6];
      if(h&&!h.correct)window.OMVideos?.mount(card,"lab"+i);
      work.append(card);
    }
  }
  function portfolio() {
    work.innerHTML +=
      "<p>" +
      state.history.length +
      ' registros de oficinas e enquadramento. As notas abaixo simulam a rubrica de uma revisão humana. Não geram certificado ou aprovação oficial.</p><div class="fields">' +
      [
        "Conceito",
        "Norma",
        "Ferramentas",
        "Modelagem",
        "Interpretação",
        "Decisão",
        "Defesa",
      ]
        .map(
          (t, i) =>
            "<label>" +
            t +
            " · " +
            M.weights[i] +
            '%<input type="number" min="0" max="10" step="0.1" class="rating" data-save="' +
            i +
            '"></label>',
        )
        .join("") +
      '</div><label><input id="critical" type="checkbox"> Evidências revisadas em caso inédito para domínio amostral, norma, cálculo e defesa</label><p id="rating6" role="status"></p><button id="download6">Exportar portfólio JSON</button><p>Inclui os textos locais e as tentativas da biblioteca. Não inclui o caderno protegido do Professor.</p>';
    bind("rubric");
    function calc() {
      const r = M.score(
        all(".rating").map((e) => e.valueAsNumber),
        q("#critical").checked,
      );
      q("#rating6").textContent = r
        ? "Simulação " +
          fmt(r.grade) +
          "/10 · " +
          (r.pass
            ? "critérios atingidos"
            : r.grade <= 7
              ? "recuperação necessária"
              : "faltam evidências críticas")
        : "Informe as sete notas de 0 a 10.";
    }
    work.oninput = calc;
    calc();
    q("#download6").onclick = () => {
      const data = {
        v6: state,
        products,
        cases: cases.map((c) => c[0]),
        labs: labs.map((l) => l[0]),
      };
      for (const k of [
        "obramatch.estudo.urbano.v1",
        "obramatch.academia.estatistica.v1",
        "obramatch.residencia.v1",
      "obramatch.area.v6",
        "obramatch.casos.integrais.v1",
      ]) {
        try {
          data[k] = JSON.parse(localStorage.getItem(k));
        } catch {}
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
      );
      a.download = "portfolio-academia.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
  }
  all(".strip button").forEach((b, i) => (b.onclick = () => show(i)));
  const requestedLab=new URLSearchParams(location.search).get("oficina");
  if(location.hash==="#norma"&&requestedLab!==null&&/^[0-8]$/.test(requestedLab))state.lab=+requestedLab;
  const startTab = [
    "formacao",
    "norma",
    "grau",
    "intervalos",
    "clinica",
    "escritorio",
    "revisao",
    "portfolio",
  ].indexOf(location.hash.slice(1));
  show(startTab >= 0 ? startTab : tabs[state.tab] ? state.tab : 0, false);
  const tray=document.createElement("section");
  root.before(tray);tray.id="videos";
  const library=window.OMVideos?.mount(tray,"",true);
  if(library&&location.hash==="#videos")library.open=true;
  window.OMVideos?.mount(document.querySelector("#reading"),"reading");
  root.addEventListener("click", (e) => {
    if (e.target.hash === "#notes")
      document.querySelector(".notebook").open = true;
  });
})();
