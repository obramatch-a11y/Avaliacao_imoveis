/* A série auditada é explícita. Nenhum preenchimento de competências ausentes. */
window.boletins = function (root) {
  const project = IE.P,
    box = document.createElement("details");
  box.id = "boletins";
  box.innerHTML =
    "<summary>CUB · comparar boletins e levar ao evolutivo</summary>" +
    "<p>Arquivo parcial de Pernambuco e Alagoas. O histórico compara apenas a mesma entidade, regime e projeto. Não há interpolação dos meses ausentes.</p>" +
    '<p role="status"></p><div class="series"></div>';
  root.querySelector("section").after(box);
  const hist = () => window.cubHistorico.historico(window.cubHistorico.backendIndexedDB(indexedDB));
  const histBox = document.createElement("div");
  histBox.className = "historico-cub";
  box.append(histBox);
  const pct = (x) => (x == null ? "—" : x.toLocaleString("pt-BR", { maximumFractionDigits: 2 }) + " %");
  async function painel() {
    if (!window.cubHistorico || !window.indexedDB) return;
    const ss = await hist().series();
    histBox.innerHTML =
      "<h4>Histórico guardado neste navegador</h4><p>Cada série reúne uma só UF, projeto, regime e fonte. Meses ausentes aparecem como lacuna e não entram na variação. A limpeza dos dados do navegador apaga o histórico: exporte uma cópia.</p>" +
      (ss.length ? "" : "<p>Nada guardado ainda.</p>");
    for (const x of ss) {
      const d = document.createElement("details");
      d.innerHTML =
        "<summary>" + e(x.uf + " · " + x.projeto + " · " + x.regime + " · " + x.fonte) + " (" + x.pontos.length + " mês(es))</summary>" +
        '<div style="overflow-x:auto"><table><thead><tr><th>Competência</th><th>R$/m²</th><th>Mês</th><th>12 meses</th><th>Conferido</th></tr></thead><tbody>' +
        x.pontos.map((p) => "<tr><td>" + e(p.mes) + "</td><td>" + e(format(p.valor)) + "</td><td>" + pct(p.mensal) + "</td><td>" + pct(p.doze_meses) + "</td><td>" + (p.conferido ? "sim" : "não") + "</td></tr>").join("") +
        "</tbody></table></div>" +
        (x.lacunas.length ? "<p>Lacunas: " + x.lacunas.map((l) => e(l.depois_de + " → " + l.antes_de + " (" + l.meses_ausentes + " ausente(s))")).join("; ") + "</p>" : "");
      histBox.append(d);
    }
    const bar = document.createElement("p");
    bar.innerHTML =
      '<button type="button" class="exp">Exportar histórico (JSON)</button> <label>Importar <input type="file" accept="application/json,.json" class="imp"></label> <small role="status" class="hist-st"></small>';
    histBox.append(bar);
    bar.querySelector(".exp").onclick = async () => {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([await hist().exportar()], { type: "application/json" }));
      a.download = "cub-historico.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    };
    bar.querySelector(".imp").onchange = async (ev) => {
      const st = bar.querySelector(".hist-st");
      try {
        const r = await hist().importar(await ev.target.files[0].text());
        st.textContent = r.salvos + " novo(s), " + r.ja_existiam + " já existiam, " + r.conflitos + " em conflito (não alterados), " + r.rejeitados.length + " rejeitado(s).";
        await painel();
        histBox.querySelector(".hist-st").textContent = st.textContent;
      } catch (err) {
        st.textContent = err.message;
      }
    };
  }
  const status = box.querySelector("[role=status]"),
    series = box.querySelector(".series");
  const e = IE.u.esc,
    format = (n) =>
      n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const api = "/api/custos/cub/boletins",
    key = "om.cub.boletins.v1";
  const saved = () => {
    try {
      return JSON.parse(localStorage.getItem(key));
    } catch {
      return null;
    }
  };
  async function request(url, options) {
    const res = await fetch(url, options);
    const data = await res.json();
    if (!res.ok)
      throw Error(data.detail || "Não foi possível consultar a fonte.");
    return data;
  }
  function show(data) {
    const rows = data.boletins.slice();
    series.innerHTML =
      '<form><label>UF<select name="estado">' +
      data.consulta
        .map(
          (u) =>
            "<option" +
            (u === "PE" ? " selected" : "") +
            ">" +
            e(u) +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      '<label>Adicionar competência<input type="month" required name="periodo"></label><button>Consultar boletim</button><details style="min-width:0;grid-column:1/-1"><summary>Tenho o PDF do sindicato</summary><p>Escolha UF e mês acima. Envie apenas o boletim público sem desoneração. O servidor lê até quatro páginas e devolve uma prévia para conferência. A autoria não é autenticada.</p><label>PDF até 4 MB<input style="max-width:100%;min-width:0" type="file" name="pdf" accept="application/pdf"></label><button value="pdf">Conferir PDF</button></details></form>' +
      '<label>Projeto e regime<select name="padrao"></select></label><div class="resultados"></div>';
    const form = series.querySelector("form"),
      state = form.elements.estado,
      pattern = series.querySelector("[name=padrao]"),
      result = series.querySelector(".resultados");
    let groups = [];
    function display() {
      const g = groups[pattern.selectedIndex];
      if (!g) {
        result.textContent =
          "Sem boletins no arquivo local para esta UF. Tente consultar uma competência.";
        return;
      }
      const list = g.list.sort((a, b) => a.mes.localeCompare(b.mes));
      result.innerHTML =
        "<p>O projeto-padrão orienta a comparação. Confira uso, pavimentos e acabamento no memorial. Verifique fundações, elevadores, projetos e demais exclusões antes de estimar o custo de reprodução.</p>";
      list.forEach((row, i) => {
        const page = row.pagina || row.paginas[g.code],
          n = row.projetos[g.code];
        const previous = list[i - 1];
        const delta = previous
          ? ((n / previous.projetos[g.code] - 1) * 100).toLocaleString(
              "pt-BR",
              { maximumFractionDigits: 2 },
            ) +
            "% desde " +
            previous.mes
          : "";
        const article = document.createElement("article");
        const source =
          row.fonte + " · " + row.regime + " · " + row.mes + " · pág. " + page;
        article.innerHTML =
          "<b>" +
          e(source) +
          "</b><p>" +
          e(g.code) +
          " · " +
          format(n) +
          "/m² · " +
          e(delta) +
          "</p><p>" +
          e(row.verificacao) +
          " · " +
          e(row.obtido) +
          "</p>" +
          (row.sha256 ? "<small>SHA-256 · " + e(row.sha256) + "</small>" : "") +
          '<p><a target="_blank" rel="noopener noreferrer">Consultar fonte</a></p>' +
          '<label><input style="width:auto;display:inline" type="checkbox"> Conferi o boletim e a compatibilidade do projeto</label>' +
          '<button type="button" disabled>Salvar referência no evolutivo</button> ' +
          '<button type="button" class="hist">Guardar no histórico deste navegador</button> <small class="hist-msg" role="status"></small>';
        const link = article.querySelector("a");
        const allowed = new Set(['sindusconjp.com.br', 'sinduscondf.org.br', 'www.sinduscon-rio.com.br', 'sinduscon-se.com.br', 'www.sinduscon-ma.com.br', 'sinduscon.fiea.com.br', 'sindusconap.sitedosindicato.com.br', 'sinduscon-mg.org.br', 'www.sinduscon-es.com.br', 'sindusconro.com.br', 'www.cub.org.br', 'www.sindusconpe.com.br', 'sindusconpe.com.br', 'sindusconpr.com.br', 'sinduscon-ba.com.br', 'sindusconsp.com.br', 'sindusconce.com.br', 'www.sinduscongoias.com.br', 'cbic.org.br']);
        try {
          const sourceUrl = new URL(row.url);
          if (sourceUrl.protocol === "https:" && allowed.has(sourceUrl.host)) {
            if (row.fonte.startsWith("PDF do usuário")) link.textContent = "Página institucional";
            else sourceUrl.hash = "page=" + page;
            link.href = sourceUrl.href;
          } else link.hidden = true;
        } catch { link.hidden = true; }
        const button = article.querySelector("button:not(.hist)");
        article.querySelector(".hist").onclick = async (ev) => {
          const msg = article.querySelector(".hist-msg");
          ev.target.disabled = true;
          try {
            const h = hist();
            let out = await h.guardar(row, g.code);
            if (
              out.status === "conflito" &&
              confirm(
                "Já existe " + format(out.registro.valor) + " guardado para esta competência e fonte. Substituir por " +
                  format(out.novo.valor) + "? O valor anterior fica registrado.",
              )
            )
              out = await h.guardar(row, g.code, { substituir: true });
            msg.textContent =
              { salvo: "Guardado.", ja_existia: "Já estava guardado.", substituido: "Valor substituído.", conflito: "Conflito: nada foi alterado." }[out.status];
            await painel();
          } catch (err) {
            msg.textContent = err.message;
          } finally {
            ev.target.disabled = false;
          }
        };
        article.querySelector("input").onchange = (ev) =>
          (button.disabled = !ev.target.checked);
        button.onclick = () => {
          if (project !== IE.P || !root.isConnected) return;
          const refs = ((project.custos ??= {}).ref ??= []);
          const fonte =
            source + " · " + row.url + " · " + (row.sha256 || row.verificacao);
          if (
            !refs.some(
              (r) => r.fonte === fonte && r.projeto === g.code && r.valor === n,
            )
          ) {
            refs.push({
              tipo: "CUB",
              uf: row.uf,
              mes: row.mes,
              valor: n,
              projeto: g.code,
              fonte,
            });
            IE.salvar(true);
          }
          IE.ir("custos");
        };
        result.append(article);
      });
    }
    function regroup() {
      const map = new Map();
      for (const row of rows.filter((r) => r.uf === state.value)) {
        for (const code of Object.keys(row.projetos)) {
          const id = JSON.stringify([code, row.fonte, row.regime]);
          if (!map.has(id)) map.set(id, { code, list: [] });
          map.get(id).list.push(row);
        }
      }
      groups = Array.from(map.values());
      pattern.replaceChildren(
        ...groups.map(
          ({ code, list }) =>
            new Option(code + " · " + list[0].fonte + " · " + list[0].regime),
        ),
      );
      display();
    }
    pattern.onchange = display;
    state.onchange = regroup;
    regroup();
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const uf = state.value,
        competencia = form.elements.periodo.value;
      const go = ev.submitter || form.querySelector("button");
      go.disabled = true;
      status.textContent = "Consultando a competência solicitada…";
      try {
        const query = "?" + new URLSearchParams({ uf, competencia });
        const file = form.elements.pdf.files[0];
        if (go.value === "pdf" && (!file || file.size > 4000000))
          throw Error("Selecione um PDF de até 4 MB.");
        const row = go.value === "pdf"
          ? await request(api + "/pdf" + query, {method:"POST", headers:{"Content-Type":"application/pdf"}, body:file})
          : await request(api + query);
        if (row.mes !== competencia || row.uf !== uf)
          throw Error("Competência ou UF divergente.");
        const pos = rows.findIndex(
          (r) =>
            r.uf === uf &&
            r.mes === competencia &&
            r.regime === row.regime &&
            r.fonte === row.fonte,
        );
        if (pos === -1) rows.push(row);
        else rows[pos] = row;
        status.textContent =
          uf + " · " + competencia + " disponível para conferência.";
        state.value = uf;
        regroup();
        const selected = groups.findIndex(g => g.list.includes(row) && g.code === "R8-N");
        if (selected >= 0) { pattern.selectedIndex = selected; display(); }
        if (row.avisos?.length) status.textContent += " " + row.avisos.join(" ");
      } catch (err) {
        status.textContent = err.message;
      } finally {
        go.disabled = false;
      }
    };
  }
  box.ontoggle = async () => {
    if (box.open) painel().catch(() => {});
    if (!box.open || series.children.length) return;
    status.textContent = "Carregando arquivo de referência…";
    try {
      const data = await request(api);
      show(data);
      status.textContent = "";
      try {
        localStorage.setItem(key, JSON.stringify(data));
      } catch {
        status.textContent = "Cache local indisponível.";
      }
    } catch {
      const cache = saved();
      status.textContent = cache
        ? "Sem conexão. Exibindo cópia local."
        : "Arquivo indisponível. Feche e reabra para tentar novamente.";
      if (cache) show(cache);
    }
  };
};
