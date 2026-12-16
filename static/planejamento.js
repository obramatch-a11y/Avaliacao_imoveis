window.planejamento = (root, b, save) => {
  if (!b.lines.length) return;
  const box = document.createElement("section");
  root.append(box);
  box.id = "planejamento";
  const $ = (s) => box.querySelector(s);
  const plan = (b.planejamento ??= { bdi: {}, distrib: [] });
  const stages = [...new Set(b.lines.map((l) => l.stage || "Sem etapa"))];
  const fields = {
    AC: "Administração central",
    S: "Seguros",
    G: "Garantias",
    R: "Riscos",
    DF: "Despesas financeiras",
    L: "Lucro",
    I: "Tributos",
  };
  const metaFields = {
    titulo: "Título do orçamento",
    obra: "Obra",
    local: "Local",
    cliente: "Cliente",
    responsavel: "Responsável técnico",
    registro: "Registro profissional (CREA/CAU)",
    art: "ART/RRT",
  };
  plan.meta ??= {};
  box.innerHTML = `<h3>Planejamento e compras</h3><details><summary>Cronograma e Excel com fórmulas</summary>
 <p>Informe o BDI geral desta exportação em %. Use zero nas parcelas inaplicáveis. Confira o regime e os custos já incluídos.</p>
 <form id="exportPlan"><div class="grid2">${Object.entries(fields)
   .map(
     ([k, v]) =>
       `<label class="f">${v}<input name="${k}" type="number" required min="0" step="any"></label>`,
   )
   .join("")}</div>
 <h4>Distribuição mensal por etapa</h4><p>Separe os meses por ponto e vírgula. Exemplo 30;70. Cada etapa deve somar 100%. Deixe todas em branco para exportar sem cronograma.</p>
 <div id="etapas"></div>
 <h4>Dados do documento (PDF)</h4><p>Aparecem no cabeçalho e na assinatura do PDF. Nada aqui altera os cálculos.</p>
 <div class="grid2">${Object.entries(metaFields)
   .map(([k, v]) => `<label class="f">${v}<input name="meta_${k}" maxlength="200"></label>`)
   .join("")}</div>
 <p id="prev" role="status"></p><button>Baixar Excel com fórmulas</button> <button type="button" id="baixarPdf">Baixar PDF profissional</button><p role="alert"></p></form></details>
 <details><summary>Cotações por serviço</summary><p>Valores para análise. A referência aceita permanece inalterada.</p>
 <label class="f">Serviço<select id="servico"></select></label>
 <form id="quote"><div class="grid2"><label class="f">Fornecedor<input required name="fornecedor"></label><label class="f">Preço unitário (R$)<input required type="number" min="0.000001" step="any" name="preco"></label><label class="f">Data<input required type="date" name="data"></label><label class="f">Válida até<input type="date" name="validade"></label><label class="f">Fonte e condições<input required name="observacao"></label><label>Frete incluído <input name="frete_incluso" type="checkbox"></label></div><button>Registrar cotação</button></form><div id="lista" aria-live="polite"></div></details>`;
  const form = $("#exportPlan");
  for (const k in fields) form.elements[k].value = plan.bdi[k] ?? "";
  for (const k in metaFields) form.elements["meta_" + k].value = plan.meta[k] ?? "";
  const inputs = stages.map((etapa) => {
    const label = document.createElement("label"),
      input = document.createElement("input");
    label.className = "f";
    label.textContent = etapa + " (%)";
    input.value = plan.distrib.find((x) => x.etapa === etapa)?.raw ?? "";
    label.append(input);
    $("#etapas").append(label);
    return input;
  });
  function read() {
    const comp = window.composicoesOrca?.paraExportacao(b.lines, b.composicoes || []) || {
      servicos: [],
      composicoes: [],
    };
    const servicos = b.lines.map((l, i) => ({
      etapa: l.stage || "Sem etapa",
      codigo: l.accepted || l.code || "",
      descricao: l.desc,
      unidade: l.unit,
      quantidade: l.qty,
      custo_unitario:
        (!l.rejected && l.accepted
          ? l.options.find((x) => x.ok && x.code === l.accepted)?.price
          : null) ?? null,
      ...(comp.servicos[i] || {}),
    }));
    const missing = servicos.filter((s) => s.custo_unitario == null).length;
    $("#prev").textContent = missing
      ? "Parcial · " + missing + " sem preço confirmado."
      : "Todos os serviços têm preço confirmado.";
    const body = {
      servicos,
      composicoes: comp.composicoes,
      meta: {
        ...Object.fromEntries(
          Object.keys(metaFields).map((k) => [k, form.elements["meta_" + k].value]),
        ),
        uf: b.uf,
        competencia: b.month,
        regime: b.regime,
        hash: b.hash,
      },
      bdi: Object.fromEntries(
        Object.keys(fields).map((k) => [k, form.elements[k].valueAsNumber]),
      ),
    };
    if (inputs.some((x) => x.value.trim())) {
      const etapas = inputs.map((x, i) => ({
        etapa: stages[i],
        percentuais: x.value
          .split(";")
          .map((v) => (v.trim() ? Number(v.replace(",", ".")) : NaN)),
      }));
      const periodos = etapas[0].percentuais.length;
      for (const { etapa, percentuais: p } of etapas)
        if (
          periodos > 60 ||
          p.length !== periodos ||
          p.some((v) => !Number.isFinite(v) || v < 0) ||
          Math.abs(p.reduce((a, b) => a + b, 0) - 100) > 1e-6
        )
          throw Error(
            etapa +
              " — confira a soma de 100% e o mesmo número de meses (até 60).",
          );
      body.cronograma = { periodos, etapas };
    }
    return body;
  }
  form.oninput = () => {
    plan.bdi = Object.fromEntries(
      Object.keys(fields).map((k) => [k, form.elements[k].value]),
    );
    plan.distrib = inputs.map((x, i) => ({ etapa: stages[i], raw: x.value }));
    plan.meta = Object.fromEntries(
      Object.keys(metaFields).map((k) => [k, form.elements["meta_" + k].value]),
    );
    save();
    try {
      read();
      $("p[role=alert]").textContent = "";
    } catch (e) {
      $("p[role=alert]").textContent = e.message;
    }
  };
  try {
    read();
  } catch (e) {
    $("p[role=alert]").textContent = e.message;
  }
  async function baixar(rota, nome, btn) {
    btn.disabled = true;
    try {
      const body = read();
      const res = await fetch(rota, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const j = await res.json().catch(() => ({}));
        throw Error(j.erro || j.detail || "Revise o orçamento.");
      }
      const a = document.createElement("a");
      a.href = URL.createObjectURL(await res.blob());
      a.download = nome;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      $("p[role=alert]").textContent = "";
    } catch (e) {
      $("p[role=alert]").textContent = e.message;
    } finally {
      btn.disabled = false;
    }
  }
  form.onsubmit = (ev) => {
    ev.preventDefault();
    return baixar("/api/orca/xlsx", "Orca.xlsx", form.querySelector("button:not([type])"));
  };
  $("#baixarPdf").onclick = (ev) => baixar("/api/orca/pdf", "Orca.pdf", ev.target);
  const sel = $("#servico"),
    q = $("#quote");
  b.lines.forEach((l, i) =>
    sel.add(new Option(i + 1 + " · " + l.desc + " (" + l.unit + ")", i)),
  );
  const quotes = () => (b.lines[sel.value].cotacoes ??= []);
  function render() {
    const list = $("#lista"),
      today = new Date().toLocaleDateString("sv-SE"),
      r = window.cotacoes.analisar(quotes(), today);
    list.textContent =
      "Válidas " +
      r.validas +
      (r.mediana != null
        ? " · Mediana R$ " + r.mediana.toLocaleString("pt-BR")
        : "") +
      " " +
      r.avisos.join(" ");
    quotes().forEach((c, i) => {
      const row = document.createElement("p"),
        del = document.createElement("button");
      row.textContent = [
        c.fornecedor,
        "R$ " + c.preco,
        c.data,
        c.validade || "sem validade informada",
        c.frete_incluso ? "com frete" : "sem frete",
        c.observacao,
        ...(window.cotacoes.analisar([c], today).descartadas[0]?.motivos || []),
      ].join(" · ");
      del.textContent = "Remover";
      del.onclick = () => {
        quotes().splice(i, 1);
        save();
        render();
      };
      row.append(del);
      list.append(row);
    });
  }
  sel.onchange = () => {
    q.reset();
    render();
  };
  q.onsubmit = (e) => {
    e.preventDefault();
    const c = Object.fromEntries(new FormData(q));
    quotes().push({
      ...c,
      preco: Number(c.preco),
      frete_incluso: !!c.frete_incluso,
    });
    save();
    q.reset();
    render();
  };
  render();
};
