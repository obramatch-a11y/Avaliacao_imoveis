/* A memória analítica nunca sobrescreve as referências confirmadas no Orça. */
(function () {
  "use strict";
  const source =
    "https://portal.tcu.gov.br/data/files/BF/21/7F/EE/965EC710D79E7EB7F18818A8/Orientacoes_elaboracao_planilhas_orcamentarias_obras_publicas.PDF#page=91";
  const header = "Pai;Tipo;Código;Descrição;Unidade;Coeficiente;Preço";
  const inputs = {
    AC: "Administração central",
    S: "Seguros",
    G: "Garantias",
    R: "Riscos",
    DF: "Despesas financeiras",
    L: "Lucro",
    I: "Tributos sobre a venda",
  };
  const types = [
    "material",
    "mao de obra",
    "equipamento",
    "encargo",
    "auxiliar",
    "outro",
  ];
  const norm = (x) =>
    String(x)
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, " ");
  function check(pass, message) {
    if (!pass) throw new Error(message);
  }
  function safe(n) {
    check(
      Number.isFinite(n) && n <= Number.MAX_SAFE_INTEGER && n >= 0,
      "Valor fora da faixa de cálculo.",
    );
    return n;
  }
  function value(x, label, zero = false) {
    const s = String(x ?? "").trim();
    check(
      /^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(s),
      label + " exige número em formato brasileiro.",
    );
    const n = safe(Number(s.replaceAll(".", "").replace(",", ".")));
    check(zero || n > 0, label + " deve ser positivo.");
    return n;
  }
  function bdi(data) {
    const { AC, S, G, R, DF, L, I } = Object.fromEntries(
      Object.keys(inputs).map((k) => [k, value(data[k], k, true) / 100]),
    );
    check(I < 1, "Tributos devem ser inferiores a 100%.");
    return safe(((1 + AC + S + G + R) * (1 + DF) * (1 + L)) / (1 - I) - 1);
  }
  function services(lines) {
    return lines.flatMap((l, id) => {
      const r =
        l.accepted &&
        !l.rejected &&
        l.options.find((r) => r.code === l.accepted && r.ok);
      if (!r) return [];
      check(
        Number.isFinite(r.price) &&
          r.price > 0 &&
          Number.isFinite(l.qty) &&
          l.qty > 0,
        "Confira quantidade e preço confirmado.",
      );
      return [
        {
          id,
          code: r.code,
          name: l.desc,
          unit: r.unit,
          stage: l.stage || "Sem etapa",
          qty: l.qty,
          price: r.price,
          total: safe(l.qty * r.price),
        },
      ];
    });
  }
  function abc(rows, a = 80, b = 95) {
    check(
      a > 0 && a < b && b < 100,
      "Os limites A e B devem ser crescentes entre 0 e 100.",
    );
    const sum = safe(rows.reduce((s, r) => s + r.total, 0));
    if (!sum) return [];
    let accumulated = 0;
    return [...rows]
      .sort((x, y) => y.total - x.total)
      .map((r, i) => {
        const before = (100 * accumulated) / sum;
        accumulated += r.total;
        return {
          ...r,
          pct: (100 * r.total) / sum,
          acc: i === rows.length - 1 ? 100 : (100 * accumulated) / sum,
          group: before < a - 1e-10 ? "A" : before < b - 1e-10 ? "B" : "C",
        };
      });
  }
  function decompose(text, accepted) {
    check(
      text.length < 1500000,
      "Use um recorte menor que 1,5 milhão de caracteres.",
    );
    const lines = text.replace(/[\r\n]+$/, "").split(/\r?\n/);
    check(
      lines.length > 1 && lines.length <= 5001,
      "Informe cabeçalho e até 5.000 componentes.",
    );
    const sep = lines[0].includes("\t") ? "\t" : ";";
    check(
      norm(lines.shift().replaceAll(sep, ";")) === norm(header),
      "Use as sete colunas do modelo, na ordem indicada.",
    );
    const children = new Map(),
      spec = new Map();
    lines.forEach((row, i) => {
      const fields = row.split(sep).map((x) => x.trim());
      const [parent, kind, code, name, unit, coefficient, amount] = fields;
      const type = norm(kind),
        tag = "Linha " + (i + 2);
      check(
        fields.length === 7 &&
          parent &&
          code &&
          name &&
          unit &&
          types.includes(type),
        tag + " incompleta ou com tipo desconhecido.",
      );
      const aux = type === "auxiliar";
      check(
        !aux || !amount,
        tag + " · deixe o preço da auxiliar vazio. Ele será obtido dos filhos.",
      );
      const price = aux ? null : value(amount, tag + " · preço"),
        coef = value(coefficient, tag + " · coeficiente");
      const childKey = (aux ? "C:" : "I:") + code;
      const signature = JSON.stringify([norm(unit), type, norm(name), price]);
      check(
        !spec.has(childKey) || spec.get(childKey) === signature,
        tag + " · dados conflitantes para " + code,
      );
      spec.set(childKey, signature);
      if (!children.has(parent)) children.set(parent, new Map());
      check(
        !children.get(parent).has(childKey),
        tag + " · componente duplicado em " + parent,
      );
      children
        .get(parent)
        .set(childKey, { code, type, name, unit, price, coef });
    });
    const visited = new Map(),
      path = new Set();
    function visit(key) {
      if (visited.has(key)) return visited.get(key);
      check(
        !path.has(key),
        "Referência circular · " + [...path, key].join(" → "),
      );
      check(children.has(key), "Falta a composição " + key);
      check(path.size < 40, "Composição com profundidade excessiva.");
      path.add(key);
      const parts = [...children.get(key).values()].map((r) => {
        const branch = r.type === "auxiliar" ? visit(r.code) : null;
        const price = branch ? branch.price : r.price;
        return { ...r, branch, price, total: safe(price * r.coef) };
      });
      path.delete(key);
      const node = {
        parts,
        price: safe(parts.reduce((s, x) => s + x.total, 0)),
      };
      visited.set(key, node);
      return node;
    }
    for (const key of children.keys()) visit(key);
    const resources = new Map(),
      pending = [],
      breakdown = [];
    let visits = 0;
    function expand(node, count, depth, trace) {
      check(depth < 40, "Cadeia auxiliar muito longa.");
      for (const part of node.parts) {
        check(++visits <= 12000, "Recorte muito complexo. Divida por etapa.");
        const qty = safe(count * part.coef);
        trace.push({ ...part, depth, qty, extended: safe(part.price * qty) });
        if (part.branch) expand(part.branch, qty, depth + 1, trace);
        else {
          if (!resources.has(part.code))
            resources.set(part.code, { ...part, qty: 0, total: 0 });
          const leaf = resources.get(part.code);
          leaf.qty = safe(leaf.qty + qty);
          leaf.total = safe(leaf.qty * leaf.price);
        }
      }
    }
    for (const row of accepted) {
      const node = visited.get(row.code);
      if (!node) {
        pending.push(row.code);
        continue;
      }
      const trace = [];
      expand(node, row.qty, 0, trace);
      breakdown.push({
        ...row,
        trace,
        computed: safe(row.qty * node.price),
        difference: row.qty * (node.price - row.price),
      });
    }
    check(
      breakdown.length,
      "Nenhuma composição corresponde aos códigos confirmados.",
    );
    return { resources: [...resources.values()], pending, breakdown };
  }
  function scenario(rows, x) {
    check(
      x.title?.trim() && x.basis?.trim(),
      "Justifique o regime e identifique o cenário.",
    );
    check(
      x.scope === "*" || rows.some((r) => String(r.id) === x.scope),
      "Serviço indisponível neste cenário.",
    );
    const rate = bdi(x);
    const priced = rows.map((r) => {
      const applied = x.scope === "*" || x.scope === String(r.id) ? rate : 0;
      return {
        ...r,
        rate: applied,
        addition: safe(applied * r.total),
        sale: safe((1 + applied) * r.total),
      };
    });
    return {
      rate,
      priced,
      total: safe(priced.reduce((s, r) => s + r.sale, 0)),
    };
  }
  function sheets(budget) {
    const state = budget.analitico || { a: 80, b: 95, scenarios: [] };
    const rows = services(budget.lines),
      tabs = [];
    const add = (nome, cabecalho, linhas) =>
      tabs.push({ nome, cabecalho, linhas });
    const curve = (name, items) =>
      add(
        name,
        [
          "Código",
          "Descrição",
          "Unidade",
          "Quantidade",
          "Unitário",
          "Total",
          "Peso (%)",
          "Acumulado (%)",
          "Classe",
          "Fim A (%)",
          "Fim B (%)",
        ],
        abc(items, state.a, state.b).map((r) => [
          r.code,
          r.name,
          r.unit,
          r.qty,
          r.price,
          r.total,
          r.pct,
          r.acc,
          r.group,
          state.a,
          state.b,
        ]),
      );
    const issues = budget.lines.flatMap((l, i) =>
      l.accepted
        ? []
        : [
            [
              i + 1,
              l.desc,
              l.rejected ? "Rejeitado" : "Pendente",
              l.options.map((o) => o.code + " · " + o.reason).join(" | ") ||
                "Sem candidato",
            ],
          ],
    );
    if (rows.length) curve("ABC de serviços", rows);
    if (state.recipe && rows.length) {
      try {
        const { resources, pending, breakdown } = decompose(
          state.recipe.text,
          rows,
        );
        for (const code of pending)
          issues.push([
            null,
            code,
            "Sem abertura",
            "Não incluído no ABC de insumos",
          ]);
        curve("ABC de insumos", resources);
        add(
          "Abertura",
          [
            "Serviço",
            "Nível",
            "Tipo",
            "Componente",
            "Descrição",
            "Unidade",
            "Coeficiente",
            "Quantidade expandida",
            "Unitário",
            "Custo de insumo",
            "Subtotal auxiliar (não somar)",
          ],
          breakdown.flatMap((r) =>
            r.trace.map((t) => [
              r.code,
              t.depth,
              t.type,
              t.code,
              t.name,
              t.unit,
              t.coef,
              t.qty,
              t.price,
              t.branch ? null : t.extended,
              t.branch ? t.extended : null,
            ]),
          ),
        );
        add(
          "Conferência",
          ["Código", "Direto", "Decomposto", "Diferença", "Origem", "Memória"],
          breakdown.map((r) => [
            r.code,
            r.total,
            r.computed,
            r.difference,
            state.recipe.origin,
            state.recipe.basis,
          ]),
        );
      } catch (e) {
        issues.push([null, "Composições", "Revisar abertura", e.message]);
      }
    }
    if (state.scenarios?.length) {
      const data = [];
      for (const x of state.scenarios) {
        try {
          const s = scenario(rows, x);
          data.push([
            x.title,
            x.scope === "*"
              ? "Todos"
              : rows.find((r) => String(r.id) === x.scope)?.code,
            ...Object.keys(inputs).map((k) => value(x[k], k, true)),
            100 * s.rate,
            s.total,
            x.basis,
          ]);
        } catch (e) {
          issues.push([null, x.title, "Revisar BDI", e.message]);
        }
      }
      add(
        "Cenários BDI",
        [
          "Cenário",
          "Escopo",
          ...Object.keys(inputs).map((k) => k + " (%)"),
          "BDI (%)",
          "Venda dos confirmados",
          "Justificativa",
        ],
        data,
      );
    }
    if (issues.length)
      add("Pendências", ["Linha", "Serviço", "Situação", "Motivo"], issues);
    return tabs;
  }
  if (typeof window === "undefined") {
    module.exports = {
      header,
      abc,
      bdi,
      services,
      decompose,
      scenario,
      sheets,
    };
    return;
  }
  const format = (n, p = 3) =>
    n.toLocaleString("pt-BR", { maximumFractionDigits: p });
  const money = (n) =>
    n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const raw = (n) => String(n).replace(".", ",");
  function exportData(name, rows) {
    const csv = rows
      .map((row) =>
        row
          .map(
            (x) =>
              '"' +
              String(x ?? "")
                .replace(/^\s*[=+@\x2d]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(";"),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + csv], { type: "text/csv" }),
    );
    a.download = name + ".csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  window.planilhasAnaliticas = sheets;
  window.analitico = function (root, b, save) {
    const esc = window.IE.u.esc,
      host = document.createElement("section");
    host.className = "om-analise";
    root.append(host);
    let rows;
    try {
      rows = services(b.lines);
    } catch (err) {
      host.textContent = err.message;
      return;
    }
    if (!rows.length) {
      host.textContent =
        "Confirme um serviço para investigar a curva ABC e o BDI.";
      return;
    }
    const state = b.analitico || { a: 80, b: 95, scenarios: [] },
      base = rows.reduce((s, x) => s + x.total, 0);
    const provenance = [
      ["UF", b.uf, "Competência", b.month, "Regime", b.regime],
      ["Fonte declarada", b.url, "SHA-256", b.hash],
      ["Serviços confirmados", rows.length, "Total de linhas", b.lines.length],
    ];
    const describe = (r) => esc(r.code + " · " + r.name);
    const entry = (key, label, v = "") =>
      "<label>" +
      label +
      '<input inputmode="decimal" required name="' +
      key +
      '" value="' +
      esc(v) +
      '"></label>';
    host.innerHTML =
      "<h2>Análise dos serviços confirmados</h2><p>" +
      rows.length +
      " de " +
      b.lines.length +
      " serviços · Custo direto " +
      money(base) +
      ". As simulações preservam o preço de origem.</p>" +
      '<details open><summary>Curva ABC e Pareto</summary><p>O serviço que cruza um limite permanece na classe iniciada. Ajuste os cortes conforme a finalidade da análise.</p><form id="abc-cut">' +
      entry("a", "Fim da faixa A (%)", raw(state.a)) +
      entry("b", "Fim da faixa B (%)", raw(state.b)) +
      '<button>Atualizar faixas</button></form><div role="alert"></div><div id="abc-service"></div></details>' +
      "<details><summary>Composições e insumos</summary><p>Cole do Excel ou use ponto e vírgula, com vírgula decimal. Use os códigos dos serviços como pais. Os tipos aceitos são material, mão de obra, equipamento, encargo, auxiliar e outro. Deixe o preço de cada auxiliar vazio e detalhe seus componentes nas linhas seguintes.</p>" +
      '<form id="cost-graph"><label class="wide">Componentes por unidade do pai<textarea required rows="6" name="text">' +
      esc(state.recipe?.text || header + "\n") +
      '</textarea></label><label>Origem<select name="origin">' +
      ["Própria", "Adaptada", "Transcrição de publicação"]
        .map(
          (v) =>
            "<option " +
            (state.recipe?.origin === v ? "selected" : "") +
            ">" +
            v +
            "</option>",
        )
        .join("") +
      '</select></label><label class="wide">Documento, versão e justificativa<input name="basis" required value="' +
      esc(state.recipe?.basis || "") +
      '"></label><button>Decompor custos</button></form><div role="alert"></div><div id="recipe-report"></div></details>' +
      '<details><summary>BDI analítico e cenários</summary><p>Informe todos os percentuais, inclusive zero quando a rubrica não se aplicar. Confira o regime da obra e retire itens já incluídos no custo direto. A simulação é independente do BDI simples.</p><p><a href="' +
      source +
      '" target="_blank" rel="noopener">Referência de cálculo do TCU</a> · [(1 + AC + S + G + R) × (1 + DF) × (1 + L) ÷ (1 − I)] − 1, usando frações.</p><form id="bdi-parts"><label>Cenário<input required name="title"></label><label>Aplicar sobre<select name="scope"><option value="*">Todos os confirmados</option>' +
      rows
        .map(
          (x) =>
            '<option value="' +
            x.id +
            '">' +
            (x.id + 1) +
            " · " +
            describe(x) +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      Object.entries(inputs)
        .map(([k, l]) => entry(k, l + " · " + k + " (%)"))
        .join("") +
      '<label class="wide">Justificativa, regime e composição tributária<input name="basis" required></label><button>Salvar simulação</button></form><div role="alert"></div><div id="bdi-report"></div></details>';
    const q = (s) => host.querySelector(s);
    function abcView(el, name, records) {
      const ranked = abc(records, state.a, state.b);
      const prefix = document.createElement("div");
      el.append(prefix);
      prefix.innerHTML =
        "<h3>" +
        name +
        "</h3><p>As barras representam o peso individual. A linha laranja indica o acumulado.</p>";
      const slot = document.createElement("div");
      prefix.append(slot);
      const download = document.createElement("button");
      prefix.append(download);
      download.textContent = "Exportar ABC de " + name.toLowerCase();
      download.onclick = () =>
        exportData("ABC-" + name, [
          ...provenance,
          ["Limites", state.a, state.b],
          [
            "Código",
            "Etapa ou tipo",
            "Descrição",
            "Unidade",
            "Quantidade",
            "Preço",
            "Total",
            "Peso (%)",
            "Acumulado (%)",
            "Classe",
          ],
          ...ranked.map((x) => [
            x.code,
            x.stage || x.type,
            x.name,
            x.unit,
            raw(x.qty),
            raw(x.price),
            raw(x.total),
            raw(x.pct),
            raw(x.acc),
            x.group,
          ]),
        ]);
      let limit = 15;
      function draw() {
        const shown = ranked.slice(0, limit);
        const size = Math.max(1, shown.length),
          unit = 100 / size;
        slot.innerHTML =
          '<svg class="om-pareto" role="img" aria-label="Pareto dos primeiros ' +
          shown.length +
          ' itens. Detalhes logo abaixo." viewBox="0 0 100 100" preserveAspectRatio="none">' +
          shown
            .map(
              (r, i) =>
                '<rect x="' +
                (i + 0.08) * unit +
                '" y="' +
                (100 - r.pct) +
                '" width="' +
                unit * 0.84 +
                '" height="' +
                r.pct +
                '"><title>' +
                describe(r) +
                " · " +
                format(r.pct) +
                "%</title></rect>",
            )
            .join("") +
          '<polyline points="0,100 ' +
          shown
            .map((r, i) => (i + 0.5) * unit + "," + (100 - r.acc))
            .join(" ") +
          '"/></svg>' +
          shown
            .map(
              (x, i) =>
                '<div class="om-rank"><strong>' +
                x.group +
                "</strong><span>" +
                describe(x) +
                "<br>" +
                esc(x.stage || x.type) +
                " · " +
                format(x.qty, 8) +
                " " +
                esc(x.unit) +
                " × " +
                format(x.price, 8) +
                "</span><span>" +
                money(x.total) +
                "<br>" +
                format(x.pct) +
                "% · Σ " +
                format(x.acc) +
                "%</span></div>",
            )
            .join("");
        if (limit < ranked.length) {
          const more = document.createElement("button");
          more.textContent =
            "Ver mais · " + shown.length + " de " + ranked.length;
          more.onclick = () => {
            limit += 30;
            draw();
          };
          slot.append(more);
        }
      }
      draw();
    }
    function renderRecipe(graph) {
      const el = q("#recipe-report");
      el.replaceChildren();
      if (!state.recipe) return;
      const { resources, pending, breakdown } =
        graph || decompose(state.recipe.text, rows);
      const total = resources.reduce((s, r) => s + r.total, 0);
      el.innerHTML =
        "<p>" +
        esc(state.recipe.origin + " · " + state.recipe.basis) +
        "</p><p>Insumos decompostos · " +
        money(total) +
        " · " +
        (pending.length
          ? "Parcial. Faltam " + esc(pending.join(", ")) + "."
          : "Todos os serviços confirmados possuem abertura.") +
        " Confira diferenças antes de usar a composição. A linha auxiliar é um subtotal.</p>";
      for (const x of breakdown) {
        const details = document.createElement("details");
        details.innerHTML =
          "<summary>" +
          describe(x) +
          " · " +
          money(x.computed) +
          " · diferença " +
          money(x.difference) +
          "</summary>";
        details.ontoggle = () => {
          if (!details.open || details.childElementCount > 1) return;
          const lines = document.createElement("div");
          lines.innerHTML = x.trace
            .map(
              (item) =>
                '<p style="margin-inline-start:' +
                Math.min(item.depth * 10, 40) +
                'px"><b>' +
                esc(item.type) +
                "</b> · " +
                describe(item) +
                "<br>Coeficiente " +
                format(item.coef, 10) +
                " · " +
                format(item.qty, 10) +
                " " +
                esc(item.unit) +
                " × " +
                format(item.price, 10) +
                " = " +
                money(item.extended) +
                " · " +
                format((100 * item.extended) / x.computed) +
                "%</p>",
            )
            .join("");
          details.append(lines);
        };
        el.append(details);
      }
      const download = document.createElement("button");
      download.textContent = "Exportar memória analítica";
      download.onclick = () =>
        exportData("Analitico", [
          ...provenance,
          [state.recipe.origin, state.recipe.basis],
          ["Sem abertura", ...pending],
          [
            "Serviço",
            "Nível",
            "Tipo",
            "Código",
            "Descrição",
            "Coeficiente",
            "Quantidade",
            "Unidade",
            "Preço",
            "Parcela",
            "Subtotal auxiliar (não somar)",
          ],
          ...breakdown.flatMap((x) =>
            x.trace.map((y) => [
              x.code,
              y.depth,
              y.type,
              y.code,
              y.name,
              raw(y.coef),
              raw(y.qty),
              y.unit,
              raw(y.price),
              y.branch ? "" : raw(y.extended),
              y.branch ? raw(y.extended) : "",
            ]),
          ),
        ]);
      el.append(download);
      abcView(el, "Insumos", resources);
    }
    function renderScenarios() {
      const el = q("#bdi-report");
      el.replaceChildren();
      for (const [i, x] of state.scenarios.entries()) {
        const article = document.createElement("article");
        el.append(article);
        article.innerHTML =
          "<h3>" +
          esc(x.title) +
          "</h3><p>" +
          esc(x.basis) +
          "</p><p>" +
          Object.keys(inputs)
            .map((k) => k + " " + esc(x[k]) + "%")
            .join(" · ") +
          "</p>";
        try {
          const result = scenario(rows, x);
          const target = rows.find((r) => String(r.id) === x.scope);
          article.innerHTML +=
            "<p>" +
            (target
              ? "Somente " +
                describe(target) +
                ". Demais serviços a custo direto."
              : "Todos os confirmados.") +
            "</p><b>BDI " +
            format(100 * result.rate, 6) +
            "% · " +
            money(result.total - base) +
            "</b><p>Preço simulado · " +
            money(result.total) +
            "</p>";
          const btn = document.createElement("button");
          btn.textContent = "Exportar cenário";
          article.append(btn);
          btn.onclick = () =>
            exportData("BDI", [
              ...provenance,
              [x.title, x.basis],
              ["Rubrica", "Percentual"],
              ...Object.entries(inputs).map(([k, l]) => [l, x[k]]),
              [
                "Etapa",
                "Descrição",
                "Código",
                "Unidade",
                "Quantidade",
                "Unitário",
                "Direto",
                "BDI (%)",
                "Acréscimo",
                "Preço de venda",
              ],
              ...result.priced.map((r) => [
                r.stage,
                r.name,
                r.code,
                r.unit,
                raw(r.qty),
                raw(r.price),
                raw(r.total),
                raw(r.rate * 100),
                raw(r.addition),
                raw(r.sale),
              ]),
            ]);
        } catch (err) {
          article.append(err.message);
        }
        const remove = document.createElement("button");
        remove.textContent = "Excluir cenário";
        remove.onclick = () => {
          state.scenarios.splice(i, 1);
          save();
          renderScenarios();
        };
        article.append(remove);
      }
    }
    function renderABC() {
      const el = q("#abc-service");
      el.replaceChildren();
      abcView(el, "Serviços", rows);
    }
    function hook(id, fn) {
      const form = q(id),
        alert = form.nextElementSibling;
      form.onsubmit = (ev) => {
        ev.preventDefault();
        alert.textContent = "";
        try {
          fn(Object.fromEntries(new FormData(form)));
          b.analitico = state;
          save();
        } catch (err) {
          alert.textContent = err.message;
        }
      };
    }
    hook("#abc-cut", (x) => {
      const a = value(x.a, "Limite A"),
        end = value(x.b, "Limite B");
      abc(rows, a, end);
      state.a = a;
      state.b = end;
      renderABC();
      if (state.recipe) renderRecipe();
    });
    hook("#cost-graph", (x) => {
      check(x.basis.trim(), "Documente a origem da composição.");
      const graph = decompose(x.text, rows);
      state.recipe = x;
      renderRecipe(graph);
    });
    hook("#bdi-parts", (x) => {
      scenario(rows, x);
      state.scenarios.push(x);
      renderScenarios();
    });
    renderABC();
    renderScenarios();
    try {
      renderRecipe();
    } catch (err) {
      q("#recipe-report").textContent = err.message;
    }
  };
})();
