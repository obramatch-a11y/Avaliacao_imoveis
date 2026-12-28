// Comparação apenas dentro da execução, com resposta, IDs e perfil fixos.
(function () {
  "use strict";
  function pareto(rows) {
    const dimensions = [(r) => r.k, (r) => r.loo.rmse, (r) => r.max_cook];
    return rows.filter(
      (a) =>
        !rows.some(
          (b) =>
            dimensions.every((f) => f(b) <= f(a)) &&
            dimensions.some((f) => f(b) < f(a)),
        ),
    );
  }
  function combinations(settings) {
    let runs = [[]];
    for (const { variable, mode, tr } of settings) {
      if (mode === "off") continue;
      const options = tr.map((transformacao) => ({
        ...variable,
        transformacao,
        papel: "independente",
      }));
      if (mode === "try") options.push(null);
      runs = runs.flatMap((r) => options.map((o) => (o ? r.concat(o) : r)));
      if (runs.length > 33)
        throw Error(
          "Limite a pesquisa a 32 modelos. Fixe variáveis ou reduza as transformações.",
        );
    }
    const result = runs.filter((r) => r.length);
    if (result.length > 32 || result.some((r) => r.length > 8))
      throw Error("Use até oito preditores e 32 modelos por rodada.");
    if (!result.length) throw Error("Escolha um preditor.");
    return result;
  }
  if (typeof window === "undefined") {
    module.exports = { pareto, combinations };
    return;
  }
  const ie = window.IE,
    esc = ie.u.esc,
    fmt = (x) =>
      Number.isFinite(x)
        ? x.toLocaleString("pt-BR", { maximumSignificantDigits: 6 })
        : "—";
  const titles = {
    nenhuma: "Linear",
    ln: "ln",
    raiz: "Raiz",
    quadrado: "Quadrado",
    inversa: "Inversa",
  };
  const opts = (values) =>
    Object.entries(values)
      .map(([v, n]) => '<option value="' + esc(v) + '">' + esc(n) + "</option>")
      .join("");
  const spec = (vs) =>
    vs
      .map((v) => (titles[v.transformacao] || "Linear") + " (" + v.nome + ")")
      .join(" + ");
  ie.SUB.splice(ie.SUB.indexOf("modelo") + 1, 0, "laboratorio");
  ie.SUBN.laboratorio = "Laboratório";
  /* pesquisa manual, dentro da tela de sugestões (laboratorio-sugestoes.js) */
  ie.labAvancado = (v) => {
    const p = ie.P,
      dep = p.variaveis.find((v) => v.papel === "dependente");
    if (
      !dep ||
      p.variaveis.filter((v) => v.papel === "dependente").length !== 1
    ) {
      v.innerHTML =
        '<div>Defina uma única resposta em <a href="#variaveis">Variáveis</a>.</div>';
      return;
    }
    const vars = p.variaveis.filter(
      (x) =>
        x !== dep &&
        ![dep.campo, "valor_unitario", "valor_total"].includes(x.campo),
    );
    v.innerHTML =
      '<section class="lab-v5"><h3>Pesquisa manual</h3><p>Resposta fixa · <strong>' +
      esc(
        dep.nome +
          " · " +
          dep.unidade +
          " · " +
          (dep.transformacao || "nenhuma"),
      ) +
      "</strong> · " +
      p.amostras.filter((a) => a.usar).length +
      ' imóveis selecionados.</p><p>Compare hipóteses econômicas antes de ajustar o <a href="#modelo">modelo definitivo</a>. Só entram candidatos que preservam todas as observações selecionadas. A busca não altera a base nem adota uma equação.</p>' +
      "<details open><summary>Variáveis e restrições</summary><fieldset><p>Fixar mantém a variável em todas as equações. Testar inclui também a opção de omiti-la. O sinal se refere à escala transformada.</p>" +
      vars
        .map(
          (x, i) =>
            '<div class="lab-field"><b>' +
            esc(x.nome) +
            '</b><label>Inclusão<select data-mode="' +
            i +
            '">' +
            opts({ off: "Ignorar", fixed: "Fixar", try: "Testar" }) +
            '</select></label><label>Forma<select data-tr="' +
            i +
            '">' +
            opts(
              ["continua", "discreta", "derivada"].includes(x.tipo)
                ? { ...titles, both: "Linear e ln" }
                : { nenhuma: "Original" },
            ) +
            "</select></label>" +
            (x.tipo === "nominal"
              ? ""
              : '<label>Coeficiente<select data-sign="' +
                i +
                '">' +
                opts({ any: "Livre", plus: "Positivo", minus: "Negativo" }) +
                "</select></label>") +
            "</div>",
        )
        .join("") +
      '<label>Máximo de regressoras após codificação <input type="number" min="1" max="12" value="6" id="lab-max"></label></fieldset></details>' +
      '<div class="lab-actions"><button class="btn pri" id="lab-run">Pesquisar modelos</button><button class="btn" disabled id="lab-pause">Pausar</button><button class="btn" disabled id="lab-audit">Baixar auditoria JSON</button></div><p role="status"></p>' +
      '<p class="note">Fronteira de Pareto · minimize conjuntamente o RMSE por exclusão individual, o número de regressoras e o maior Cook. Cook é um indicador de influência, não uma prova de estabilidade. Os erros são medidos na escala da resposta transformada. Após busca, confirme em dados independentes antes de interpretar significâncias.</p>' +
      '<details class="lab-guia"><summary>Guia dos indicadores · o que significa, risco e como fazer no Excel</summary><div class="lab-guia-corpo"><p class="note">Carregando…</p></div></details><div class="lab-out"></div><div class="lab-focus"></div><details><summary>Rodadas neste projeto</summary><div class="lab-history"></div></details></section>';
    const guiaEl = v.querySelector(".lab-guia");
    if (guiaEl)
      guiaEl.addEventListener(
        "toggle",
        () => {
          const corpo = guiaEl.querySelector(".lab-guia-corpo");
          if (corpo.dataset.ok) return;
          fetch("/api/laboratorio/guia")
            .then((r) => r.json())
            .then((g) => {
              const e = window.IE?.u?.esc || ((x) => String(x));
              corpo.dataset.ok = "1";
              corpo.innerHTML =
                '<p class="note">' + e(g.aviso) + "</p>" +
                (g.layout_excel ? '<p class="note"><b>Antes de usar as fórmulas do Excel:</b> ' + e(g.layout_excel) + "</p>" : "") +
                Object.values(g.indicadores)
                  .map(
                    (i) =>
                      "<details><summary><b>" + e(i.nome) + "</b></summary><dl>" +
                      [["O que significa", i.significado], ["Como interpretar", i.interpretar], ["Risco técnico", i.risco],
                       ["Impacto na avaliação", i.impacto], ["O que investigar", i.investigar], ["No Excel", i.excel]]
                        .map(([t, d]) => "<dt>" + t + "</dt><dd>" + e(d) + "</dd>")
                        .join("") +
                      "</dl></details>",
                  )
                  .join("");
            })
            .catch(() => (corpo.innerHTML = '<p class="note">Guia indisponível sem conexão.</p>'));
        },
        { once: false },
      );
    const q = (s) => v.querySelector(s),
      root = q(".lab-v5"),
      status = q("[role=status]"),
      run = q("#lab-run"),
      pause = q("#lab-pause"),
      audit = q("#lab-audit");
    vars.forEach((x, i) => {
      q("[data-mode='" + i + "']").value =
        x.papel === "independente" ? "fixed" : "off";
      const tr = q("[data-tr='" + i + "']");
      if ([...tr.options].some((o) => o.value === x.transformacao))
        tr.value = x.transformacao;
    });
    let session,
      stop = false,
      controller;
    ie.sair = () => {
      stop = true;
      controller?.abort();
    };
    const live = () =>
      root.isConnected && p === ie.P && ie.atual === "laboratorio";
    function history() {
      q(".lab-history").innerHTML =
        (p.labHistorico || [])
          .slice()
          .reverse()
          .map(
            (h) =>
              "<details><summary>" +
              esc(
                h.date +
                  " · " +
                  h.response +
                  " · " +
                  h.models.length +
                  " avaliados",
              ) +
              "</summary>" +
              h.models
                .map(
                  (r) =>
                    "<p>" +
                    esc(r.label) +
                    " · " +
                    (r.error
                      ? esc(r.error)
                      : "RMSE " + fmt(r.rmse) + " · " + esc(r.hash)) +
                    "</p>",
                )
                .join("") +
              "</details>",
          )
          .join("") || "Nenhuma rodada registrada.";
    }
    history();
    function focus(row) {
      const u = esc(dep.unidade),
        m = row.result;
      const peaks = m.observacoes.filter((o) => o.variacao != null);
      const max = Math.max(0, ...peaks.map((o) => Math.abs(o.variacao)));
      const est =
        m.estimativa == null
          ? "Preencha ou confira o avaliando · " +
            esc(m.falta.join(", ") || "inversão indisponível")
          : fmt(m.estimativa) +
            " " +
            u +
            " · IC " +
            fmt(100 * session.nivel) +
            "% entre " +
            m.ic.map(fmt).join(" e ") +
            " · precisão (IC de 80%) " +
            esc(m.precisao80 || "pendente");
      const cvHtml = m.cv
        ? '<p class="note"><b>Validação cruzada (' + m.cv.k + " dobras × " + m.cv.repeticoes + ")</b>: erro fora da amostra, RMSE " +
          fmt(m.cv.rmse) + ", MAE " + fmt(m.cv.mae) + (m.cv.r2_fora_da_amostra == null ? "" : ", R² fora da amostra " + m.cv.r2_fora_da_amostra.toFixed(3)) +
          (m.cv.dobras_descartadas ? " · " + m.cv.dobras_descartadas + " dobra(s) descartada(s) por ajuste singular" : "") +
          ' <span title="Cada imóvel é previsto por um modelo ajustado sem ele (e sem outros do mesmo grupo). Valores na escala da resposta ajustada, por exemplo ln se a resposta estiver em logaritmo. Não substitui os testes da NBR 14653 nem define grau de fundamentação.">ⓘ</span></p>'
        : '<p class="note">Validação cruzada indisponível para este modelo (dados insuficientes ou ajuste singular nas dobras).</p>';
      const nomeTr = { nenhuma: "nenhuma", ln: "logaritmo (ln)", raiz: "raiz quadrada", inversa: "inversa" };
      const bc = m.box_cox;
      const bcHtml = bc
        ? '<p class="note"><b>Box-Cox da resposta</b>: λ̂ = ' + bc.lambda.toFixed(2) + " (IC 95% de " + bc.ic95[0].toFixed(2) + " a " + bc.ic95[1].toFixed(2) + (bc.ic_no_limite_da_grade ? ", chega ao limite pesquisado de −2 a 2: dados pouco informativos sobre a transformação" : "") + ")" +
          (bc.sugerida ? " · compatível com " + esc(nomeTr[bc.sugerida.transformacao]) : " · nenhuma transformação usual dentro do IC") +
          " · resposta hoje: " + esc(bc.transformacao_atual) +
          ' <span title="Perfil de verossimilhança da regressão com as mesmas variáveis. Diagnóstico: a transformação continua escolhida por você em Variáveis, com justificativa técnica.">ⓘ</span></p>'
        : "";
      const mo = m.moran;
      const moHtml = mo
        ? mo.disponivel
          ? '<p class="note"><b>Autocorrelação espacial dos resíduos (I de Moran)</b>: I = ' + mo.I.toFixed(3) + " (esperado " + mo.E_I.toFixed(3) + "), p = " +
            mo.p_permutacao.toFixed(3) + " por " + mo.permutacoes + " permutações, " + mo.k + " vizinhos · " + esc(mo.leitura) +
            (mo.com_coordenadas < mo.total ? " · " + (mo.total - mo.com_coordenadas) + " amostra(s) sem coordenadas fora do teste" : "") +
            ' <span title="Resíduos parecidos entre vizinhos indicam que falta no modelo uma variável de localização.">ⓘ</span></p>'
          : '<p class="note">I de Moran indisponível: ' + esc(mo.motivo) + "</p>"
        : "";
      q(".lab-focus").innerHTML =
        '<article class="card"><h3>' +
        esc(row.label) +
        "</h3><p>Estimativa na escala original · " +
        est +
        "</p>" +
        "<p>" +
        esc(
          m.fora.length
            ? "Extrapolação · pesquise imóveis próximos ao avaliando em " +
                m.fora.join(", ")
            : m.estimativa != null
              ? "Dentro das faixas marginais. Confira também as combinações de atributos."
              : "Sem verificação de extrapolação.",
        ) +
        "</p>" +
        cvHtml + bcHtml + moHtml +
        m.alertas.map((a) => '<p class="warnbox">' + esc(a) + "</p>").join("") +
        "<p>Equação na escala ajustada · ŷ = " +
        fmt(m.coeficientes[0]) +
        m.nomes
          .slice(1)
          .map((n, i) => " + (" + fmt(m.coeficientes[i + 1]) + ") × " + esc(n))
          .join("") +
        "</p>" +
        '<div class="lab-scroll"><table class="t"><thead><tr><th>Termo</th><th>Coeficiente</th><th>p</th><th>p HC3</th><th>VIF</th></tr></thead><tbody>' +
        m.nomes
          .map(
            (n, i) =>
              "<tr><th>" +
              esc(n) +
              "</th><td>" +
              fmt(m.coeficientes[i]) +
              "</td><td>" +
              fmt(m.p_valores[i]) +
              "</td><td>" +
              fmt(m.robusto_hc3?.p_valores[i]) +
              "</td><td>" +
              fmt(m.vif[n]) +
              "</td></tr>",
          )
          .join("") +
        "</tbody></table></div>" +
        "<p>ANOVA · SQ regressão " +
        fmt(m.sq_regressao) +
        " (" +
        m.k +
        " gl) · SQ residual " +
        fmt(m.sq_residuos) +
        " (" +
        m.gl_residuos +
        " gl) · SQ total " +
        fmt(m.sq_total) +
        " · F " +
        fmt(m.F) +
        " · p " +
        fmt(m.F_p_valor) +
        " · erro padrão " +
        fmt(m.erro_padrao_regressao) +
        "</p>" +
        "<p>Triagem quantitativa urbana, edição 2011 · " +
        Object.entries(m.triagem)
          .map(([k, x]) => esc(k + " " + x))
          .join(" · ") +
        " · A fundamentação final exige revisão profissional.</p>" +
        "<h3>Sensibilidade por imóvel</h3><p>Variação = estimativa sem a linha − estimativa completa, em " +
        u +
        ". Cobertura " +
        peaks.length +
        "/" +
        m.n +
        '. Barras mostram magnitudes. Investigue a ficha antes de justificar qualquer exclusão.</p><div class="lab-scroll"><table class="t"><thead><tr><th>ID</th><th>Sem linha</th><th>Variação</th><th>Magnitude</th><th>Resíduo</th><th>Cook</th><th>Alavancagem</th></tr></thead><tbody>' +
        m.observacoes
          .map(
            (o, i) =>
              '<tr><td><button class="btn" data-row="' +
              i +
              '">' +
              esc(o.id) +
              "</button></td><td>" +
              fmt(o.sem_linha) +
              "</td><td>" +
              fmt(o.variacao) +
              "</td><td>" +
              (o.variacao == null
                ? "—"
                : '<progress aria-label="Magnitude da variação" max="' +
                  (max || 1) +
                  '" value="' +
                  Math.abs(o.variacao) +
                  '"></progress>') +
              "</td><td>" +
              fmt(o.residuo) +
              "</td><td>" +
              fmt(o.cook) +
              "</td><td>" +
              fmt(o.alavancagem) +
              "</td></tr>",
          )
          .join("") +
        '</tbody></table></div><p id="lab-record" aria-live="polite"></p></article>';
      const boot = document.createElement("details");
      boot.innerHTML = `<summary>Bootstrap dos coeficientes</summary>
        <p class="note">Reamostragem de pares na escala ajustada. Pressupõe observações independentes. Uso exploratório, sem correção pela seleção de modelos. Semente 0.</p>
        <label>Réplicas <select><option>100</option><option selected>500</option><option>1000</option></select></label>
        <button type="button" id="lab-bootstrap">Calcular intervalos</button>
        <div role="status"></div>`;
      q(".lab-focus .card").prepend(boot);
      const button = boot.querySelector("button"), output = boot.querySelector("div"), count = boot.querySelector("select");
      count.onchange = () => output.replaceChildren();
      button.onclick = async () => {
        const { registros, specs, rows, nivel, maximo, revision } = session;
        const xs = specs[rows.indexOf(row)];
        button.disabled = count.disabled = true;
        output.textContent = "Reamostrando…";
        try {
          if (!xs || revision !== ie.revision(p)) throw Error("Projeto alterado. Inicie nova busca.");
          const res = await fetch("/api/laboratorio/candidato/bootstrap", {
            method:"POST", headers:{"Content-Type":"application/json"},
            body:JSON.stringify({ registros, variaveis:[dep,...xs], nivel, maximo, b:Number(count.value) })
          });
          const r = await res.json();
          if (!res.ok) throw Error(r.erro || "Revise o modelo.");
          if (revision !== ie.revision(p)) throw Error("Projeto alterado. Inicie nova busca.");
          output.textContent = r.validas + " válidas de " + r.b + " · " + r.descartadas +
            " descartadas · Intervalos de " + fmt(100*r.nivel) + "% · " + r.nota;
          for (const [name, x] of Object.entries(r.intervalos)) {
            const line = document.createElement("p");
            line.textContent = name + " · " + x.inferior.toPrecision(6) + " a " + x.superior.toPrecision(6);
            output.append(line);
          }
        } catch(e) { output.textContent = "Bootstrap indisponível. " + e.message; }
        finally { button.disabled = count.disabled = false; }
      };
      root.querySelectorAll("[data-row]").forEach(
        (button) =>
          (button.onclick = () => {
            const o = m.observacoes[button.dataset.row],
              reg = session.registros.find((x) => x.id === o.id);
            root
              .querySelectorAll("[data-row]")
              .forEach((b) =>
                b.closest("tr").classList.toggle("chosen", b === button),
              );
            q("#lab-record").textContent = Object.entries(reg)
              .filter(([, a]) => a != null && a !== "")
              .map(([k, a]) => k + " · " + a)
              .join(" | ");
            q("#lab-record").scrollIntoView({ block: "nearest" });
          }),
      );
    }
    function render() {
      const rows = session.rows,
        good = rows.filter((r) => r.result),
        front = pareto(good.map((r) => r.result));
      status.textContent =
        rows.length +
        " de " +
        session.specs.length +
        " pesquisados · " +
        good.length +
        " considerados · " +
        (rows.length - good.length) +
        " descartados · " +
        front.length +
        " na fronteira " +
        (rows.length < session.specs.length ? "provisória" : "") +
        (session.semDado ? " · " + session.semDado + " imóvel(is) fora por falta de dado" : "");
      q(".lab-out").innerHTML =
        (good.length
          ? '<div class="lab-scroll" tabindex="0" aria-label="Modelos comparáveis"><table class="t"><thead><tr><th>Inspecionar</th><th>Pareto</th><th>n</th><th>k</th><th>RMSE</th><th>MAE</th><th>Cook máx.</th><th>R²</th><th>R² aj.</th><th>PRESS</th><th>AIC</th><th>AICc</th><th>BIC</th></tr></thead><tbody>' +
            good
              .map(
                ({ result: m, label }, i) =>
                  '<tr><td><button class="btn" data-detail="' +
                  i +
                  '">' +
                  esc(label) +
                  "</button></td><td>" +
                  (front.includes(m) ? "Sim" : "Não") +
                  "</td>" +
                  [
                    m.n,
                    m.k,
                    m.loo.rmse,
                    m.loo.mae,
                    m.max_cook,
                    m.r2,
                    m.r2_ajustado,
                    m.loo.press,
                    m.aic,
                    m.aicc,
                    m.bic,
                  ]
                    .map((x) => "<td>" + fmt(x) + "</td>")
                    .join("") +
                  "</tr>",
              )
              .join("") +
            "</tbody></table></div>"
          : "") +
        rows
          .filter((r) => r.error)
          .map(
            (r) =>
              '<p class="warnbox">' + esc(r.label + " · " + r.error) + "</p>",
          )
          .join("");
      if (good.length) ie.compararV9?.(q(".lab-out"),good,focus,dep.unidade);
      root
        .querySelectorAll("[data-detail]")
        .forEach(
          (btn) => (btn.onclick = () => focus(good[btn.dataset.detail])),
        );
      if (good.length && !q(".lab-focus").childElementCount) focus(good[0]);
      audit.disabled = !rows.length;
    }
    function settings() {
      const sinais = {},
        fields = new Set();
      const specs = combinations(
        vars.map((variable, i) => {
          const mode = q("[data-mode='" + i + "']").value;
          const tr = q("[data-tr='" + i + "']").value;
          const sign = q("[data-sign='" + i + "']")?.value;
          if (mode !== "off") {
            fields.add(variable.campo);
            if (variable.derivada) {
              fields.add(variable.derivada.a);
              fields.add(variable.derivada.b);
            }
            if (sign && sign !== "any")
              sinais[variable.nome] = sign === "plus" ? 1 : -1;
          }
          return {
            mode,
            variable,
            tr: tr === "both" ? ["nenhuma", "ln"] : [tr],
          };
        }),
      );
      fields.add(dep.campo);
      fields.add("id");
      if (dep.derivada) {
        fields.add(dep.derivada.a);
        fields.add(dep.derivada.b);
      }
      // coordenadas vão junto só para o diagnóstico espacial (I de Moran); não entram no modelo
      // imóvel sem algum dado escolhido sai da rodada inteira, para todos os modelos usarem a mesma base
      const cheio = (r) => [...fields].every((k) => (r[k] ?? "") !== "" || vars.concat(dep).some((x) => x.campo === k && x.derivada));
      const completos = ie.registrosAnalise(true).filter(cheio),
        semDado = ie.registrosAnalise(true).length - completos.length;
      const registros = completos
        .map((r) =>
          Object.fromEntries(Object.entries(r).filter(([k]) => fields.has(k) || k === "latitude" || k === "longitude")),
        );
      const perfil = {};
      for (const k of fields) {
        const raw = p.avaliando[k] ?? p.avaliando.extras?.[k];
        const variable = vars.find((x) => x.campo === k);
        perfil[k] =
          ["nominal", "ordinal"].includes(variable?.tipo) || variable?.mapa
            ? raw
            : (ie.u.num(raw) ?? raw);
      }
      if (!q("#lab-max").reportValidity() || !q("#lab-max").value)
        throw Error("Confira o limite de regressoras.");
      return {
        registros,
        perfil,
        sinais,
        specs,
        rows: [],
        semDado,
        nivel: p.modelo_cfg?.nivel || 0.8,
        maximo: Number(q("#lab-max").value),
        date: new Date().toISOString(),
        revision: ie.revision(p),
      };
    }
    async function execute() {
      stop = false;
      run.disabled = true;
      pause.disabled = false;
      pause.textContent = "Pausar";
      q("fieldset").disabled = true;
      try {
        while (session.rows.length < session.specs.length && !stop && live()) {
          if (session.revision !== ie.revision(p))
            throw Error("Projeto alterado. Inicie nova busca.");
          const xs = session.specs[session.rows.length],
            { registros, perfil, sinais, nivel, maximo } = session;
          controller = new AbortController();
          const response = await fetch("/api/laboratorio/candidato", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
              registros,
              perfil,
              sinais,
              nivel,
              maximo,
              variaveis: [dep, ...xs],
            }),
          });
          const data = await response.json();
          if (!live()) return;
          if (!response.ok && response.status !== 422)
            throw Error("Serviço indisponível.");
          if (session.revision !== ie.revision(p))
            throw Error("Projeto alterado. Inicie nova busca.");
          session.rows.push(
            response.ok
              ? { result: data, label: spec(xs) }
              : { error: data.erro || "Verifique os campos.", label: spec(xs) },
          );
          render();
        }
      } catch (err) {
        if (live() && err.name !== "AbortError")
          status.textContent = err.message + " Retome ou inicie nova busca.";
      } finally {
        if (live()) {
          stop = true;
          run.disabled = false;
          pause.disabled = session.rows.length === session.specs.length;
          pause.textContent = "Retomar";
          q("fieldset").disabled = !pause.disabled;
          run.textContent = pause.disabled
            ? "Pesquisar modelos"
            : "Reiniciar com outros critérios";
          if (session.rows.length) {
            p.labHistorico = (p.labHistorico || []).filter(
              (h) => h.date !== session.date,
            );
            p.labHistorico.push({
              date: session.date,
              response: dep.nome + " · " + dep.transformacao,
              models: session.rows.map((r) => ({
                label: r.label,
                error: r.error,
                hash: r.result?.assinatura,
                rmse: r.result?.loo.rmse,
              })),
            });
            ie.salvar(true, true);
            history();
          }
        }
      }
    }
    run.onclick = () => {
      if (q("fieldset").disabled) {
        q("fieldset").disabled = false;
        pause.disabled = true;
        run.textContent = "Pesquisar modelos";
        status.textContent = "Edite os critérios e inicie outra rodada.";
        return;
      }
      try {
        session = settings();
        q(".lab-focus").replaceChildren();
        render();
        execute();
      } catch (err) {
        status.textContent = err.message;
      }
    };
    pause.onclick = () => {
      if (stop) execute();
      else {
        stop = true;
        pause.disabled = true;
        pause.textContent = "Finalizando candidato…";
      }
    };
    audit.onclick = () => {
      const a = document.createElement("a"),
        { registros, ...rest } = session;
      a.href = URL.createObjectURL(
        new Blob(
          [
            JSON.stringify(
              { ...rest, resposta: dep, ids: registros.map((r) => r.id) },
              null,
              2,
            ),
          ],
          { type: "application/json" },
        ),
      );
      a.download = "auditoria-modelos.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
  };
})();
