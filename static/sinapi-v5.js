/* Partições públicas do SINAPI. Arquivos manuais permanecem na sessão da página. */
(() => {
  "use strict";
  const regimes = {
    SD: "Sem desoneração",
    CD: "Com desoneração",
    SE: "Sem encargos sociais",
  };
  const esc = IE.u.esc;
  const norm = (x) =>
    String(x)
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const br = (x) => (x == null ? "" : String(x).replace(".", ","));
  const baseKey = ({ competencia, uf, regime, tipo }) =>
    [competencia, uf, regime, tipo].join("/");
  function database() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open("om-caixa-v1", 1);
      req.onupgradeneeded = () => {
        req.result.createObjectStore("particoes");
        req.result.createObjectStore("indice");
      };
      req.onerror = () => reject(req.error);
      req.onsuccess = () => resolve(req.result);
    });
  }
  async function cache(key, record) {
    const db = await database();
    try {
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(
            ["particoes", "indice"],
            record ? "readwrite" : "readonly",
          ),
          table = tx.objectStore("particoes"),
          index = tx.objectStore("indice");
        tx.onabort = () => reject(tx.error);
        let op;
        if (record) {
          const id = key + "/" + record.hash;
          table.put(record, id);
          index.put(id, key);
        } else if (key) {
          const find = index.get(key);
          find.onsuccess = () => {
            if (find.result) op = table.get(find.result);
          };
        } else op = index.getAllKeys();
        tx.oncomplete = () => resolve(op?.result);
      });
    } finally {
      db.close();
    }
  }
  async function lookup(params, file, offline = false) {
    const key = baseKey(params),
      old = file ? null : await cache(key).catch(() => null);
    if (offline) {
      if (!old) throw Error("Não há cópia local para esta seleção.");
      return { ...old, notice: "Cópia local · verifique retificações." };
    }
    const res = await fetch(
      "/api/custos/caixa/referencias?" + new URLSearchParams(params),
      {
        method: file ? "POST" : "GET",
        headers: old?.etag ? { "If-None-Match": old.etag } : {},
        body: file || undefined,
        cache: "no-store",
      },
    );
    if (res.status === 304 && old)
      return { ...old, notice: ["reserva_verificada", "espelho_oficial", "transcricao_oficial"].includes(old.origem) ? old.notice : "Mesmo arquivo da consulta anterior." };
    const result = await res.json();
    if (!res.ok) {
      const error = Error(result.detail || "Falha ao ler a publicação.");
      error.restrita = res.headers.get("X-Fonte-Restrita") === "CAIXA";
      throw error;
    }
    if (baseKey(result) !== key || !result.registros?.length || !result.hash)
      throw Error("Partição incompleta ou divergente.");
    if (!file && result.url) {
      result.etag = res.headers.get("etag");
      if (old && old.hash !== result.hash)
        result.notice =
          "Arquivo alterado desde a última consulta. Confira a revisão.";
      if (result.origem === "reserva_verificada")
        result.notice = "Cópia conferida por SHA-256. A CAIXA não respondeu à consulta atual. Confira eventuais retificações.";
      if (result.origem === "transcricao_oficial")
        result.notice = "Transcrição do arquivo oficial da CAIXA (SHA-256 do ZIP " + String(result.hash || "").slice(0, 12) + "), coletado automaticamente em " + String(result.obtido || "").slice(0, 10).split("-").reverse().join("/") + ". O original pode ser conferido no portal da CAIXA.";
      if (result.origem === "espelho_oficial")
        result.notice = "Arquivo oficial da CAIXA coletado em " + String(result.obtido || "").slice(0, 10).split("-").reverse().join("/") + " e conferido por SHA-256. A CAIXA não respondeu à consulta atual. Confira eventuais retificações.";
      try {
        await cache(key, result);
      } catch {
        result.notice = "Consulta em memória. Sem espaço para cópia local.";
      }
    }
    return result;
  }
  function describe(data) {
    return data.registros.map(([code, desc, unit, group, price, share]) => ({
      code,
      desc,
      unit,
      group,
      price,
      share,
    }));
  }
  window.precoPNCP=async(service,uf,competencia,regime)=>{
    const params={uf,competencia,regime,tipo:"C"};
    const data=await lookup(params,null);
    const matches=describe(data).filter(row=>String(row.code)===service.codigo);
    if(matches.length!==1||norm(matches[0].unit)!==norm(service.unidade))
      throw Error("Código ausente, duplicado ou unidade divergente. Confira a competência.");
    const ref=matches[0];
    if(!Number.isFinite(ref.price)||ref.price<=0||!/^https:\/\/(?:[\w-]+\.)*caixa\.gov\.br\//i.test(data.url))
      throw Error("Sem preço válido ou origem confirmada para esta seleção.");
    return {ref,source:{...params,label:regimes[regime],hash:data.hash,obtido:data.obtido,url:data.url,
      versao:data.versao,manual:false,notice:data.notice}};
  };
  window.sinapiV5 = (root, ufs, read) => {
    const form = root.querySelector("form"),
      panel = document.createElement("details");
    panel.id = "caixa-v5";
    panel.innerHTML =
      "<summary>SINAPI CAIXA · pesquisar por UF e competência</summary><p>Consulte composições para os serviços da planilha ou pesquise um código. As referências disponíveis dependem da publicação mensal. O indicador IBGE não entra nesta busca.</p><p><a href='#licitacoes' target='_blank' rel='noopener'>Consultar licitações e CNPJ no PNCP ↗</a></p>" +
      '<div class="caixa-grid"><label>UF<select id="caixa-uf">' +
      ufs.map((u) => "<option>" + u + "</option>").join("") +
      '</select></label><label>Competência<input id="caixa-mes" type="month" required></label><label>Regime<select id="caixa-reg">' +
      Object.entries(regimes)
        .map(([v, k]) => '<option value="' + v + '">' + k + "</option>")
        .join("") +
      '</select></label><label>Referência<select id="caixa-tipo"><option value="C">Composições</option><option value="I">Insumos</option></select></label></div>' +
      '<a id="arquivo-caixa" target="_blank" rel="noopener">Abrir ZIP no portal da CAIXA</a><br><button id="caixa-buscar">Consultar CAIXA</button> <button id="caixa-local">Usar cópia local</button><p id="caixa-history"></p>' +
      '<details id="caixa-contingencia"><summary>Contingência · importar ZIP ou XLSX</summary><p>Baixe o arquivo mensal no <a target="_blank" rel="noopener" href="https://www.caixa.gov.br/poder-publico/modernizacao-gestao/sinapi/Paginas/default.aspx">portal oficial da CAIXA</a>. Confira a competência e eventuais retificações. O servidor processa até 32 MiB em memória. A autenticidade do envio manual não é verificada.</p><input aria-label="Arquivo mensal CAIXA" type="file" accept=".xlsx,.zip"><button id="caixa-import">Processar arquivo</button></details>' +
      '<p role="status" id="caixa-msg"></p><div id="caixa-out"></div>';
    form.closest("details").before(panel);
    const q = (s) => panel.querySelector(s),
      msg = q("#caixa-msg"),
      out = q("#caixa-out"),
      controls = [...panel.querySelectorAll("select,input,button")];
    const date = new Date();
    date.setDate(1);
    date.setMonth(date.getMonth() - 1);
    q("#caixa-mes").value =
      form.elements.month.value || date.toISOString().slice(0, 7);
    q("#caixa-uf").value = ufs.includes(form.elements.uf.value)
      ? form.elements.uf.value
      : "PE";
    const params = () => ({
      competencia: q("#caixa-mes").value,
      uf: q("#caixa-uf").value,
      regime: q("#caixa-reg").value,
      tipo: q("#caixa-tipo").value,
    });
    async function history() {
      const { uf, regime, tipo, competencia } = params();
      q("#arquivo-caixa").href =
        "https://www.caixa.gov.br/Downloads/sinapi-relatorios-mensais/SINAPI-" +
        competencia +
        "-formato-xlsx.zip";
      const keys = await cache().catch(() => []);
      const months = keys
        .filter((k) => k.endsWith("/" + [uf, regime, tipo].join("/")))
        .map((k) => k.slice(0, 7))
        .reverse();
      q("#caixa-history").textContent =
        "Competências em cache · " +
        (months.join(", ") || "nenhuma para esta seleção");
    }
    history();
    controls
      .filter((c) => c.tagName !== "BUTTON")
      .forEach(
        (c) =>
          (c.onchange = () => {
            out.replaceChildren();
            msg.textContent = "";
            history();
          }),
      );
    async function run(mode) {
      const p = params(),
        file = mode === "import" ? q("[type=file]").files[0] : null;
      out.replaceChildren();
      if (!p.competencia || (mode === "import" && !file)) {
        msg.textContent = "Confira a competência e o arquivo.";
        return;
      }
      controls.forEach((c) => (c.disabled = true));
      msg.textContent = "Lendo a publicação e conferindo cabeçalhos…";
      try {
        const data = await lookup(p, file, mode === "local");
        const refs = describe(data);
        msg.textContent = [
          p.uf,
          p.competencia,
          regimes[p.regime],
          refs.length + " registros",
          refs.filter((x) => x.price).length + " com preço",
          data.notice,
        ]
          .filter(Boolean)
          .join(" · ");
        out.innerHTML =
          "<details><summary>Origem e integridade</summary><p>" +
          esc(data.url || "Arquivo manual sem autenticação") +
          " · " +
          esc(data.obtido) +
          " · SHA-256 " +
          esc(data.hash) +
          "</p></details>" +
          '<label>Buscar por código, descrição, grupo ou unidade<input type="search"></label><div class="caixa-list"></div>' +
          (p.tipo === "C"
            ? '<button id="caixa-preencher">Buscar para os serviços da planilha</button><p role="status"></p>'
            : "");
        const input = out.querySelector("input"),
          list = out.querySelector(".caixa-list");
        let uso = null;
        fetch("/api/pncp/uso?uf=" + encodeURIComponent(p.uf))
          .then((r) => (r.ok ? r.json() : null))
          .then((j) => {
            uso = j;
            filter();
          })
          .catch(() => {});
        const usoTexto = (code) => {
          const u = uso && uso.codigos && uso.codigos[code];
          return u
            ? " · usado em " + u[0] + " licitação(ões) no PNCP" + (u[1] ? " (" + u[1] + " em " + p.uf + ")" : "")
            : "";
        };
        function filter() {
          const terms = norm(input.value).trim().split(/\s+/);
          const matches = refs.filter((r) =>
            terms.every((t) =>
              norm([r.code, r.desc, r.group, r.unit].join(" ")).includes(t),
            ),
          );
          if (uso && uso.codigos)
            matches.sort((a, b) => ((uso.codigos[b.code] || [0])[0] - (uso.codigos[a.code] || [0])[0]));
          list.innerHTML =
            "<p>" +
            matches.length +
            " resultados · até 12 por consulta" +
            (uso && uso.contratacoes
              ? " · mais usados em licitações primeiro (amostra de " + uso.contratacoes + " contratações do PNCP)"
              : "") +
            "</p>" +
            matches
              .slice(0, 12)
              .map(
                (r) =>
                  "<article><b>" +
                  esc(r.code) +
                  " · " +
                  esc(r.unit) +
                  " · " +
                  (r.price
                    ? r.price.toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                      })
                    : "Preço indisponível") +
                  "</b><br>" +
                  esc(r.desc) +
                  "<br>" +
                  esc(r.group) +
                  esc(usoTexto(r.code)) +
                  (p.tipo === "C" && r.price && r.share != null
                    ? " · Parcela com preços atribuídos de SP (%AS) " +
                      r.share.toLocaleString("pt-BR", {
                        style: "percent",
                        maximumFractionDigits: 3,
                      })
                    : "") +
                  "</article>",
              )
              .join("");
        }
        input.oninput = filter;
        filter();
        if (p.tipo === "C")
          out.querySelector("button").onclick = async (ev) => {
            const btn = ev.currentTarget,
              status = btn.nextElementSibling;
            btn.disabled = true;
            try {
              const original = form.elements.items.value;
              const items = read(original);
              if (items.length > 500) throw Error("Limite a 500 serviços.");
              const selected = new Map();
              for (let i = 0; i < items.length; i++) {
                if (i % 10 === 0) {
                  status.textContent =
                    "Pesquisando serviço " + (i + 1) + " de " + items.length;
                  await new Promise((resolve) => setTimeout(resolve, 0));
                }
                if (!btn.isConnected) return;
                for (const r of window.corresponder(items[i], refs))
                  selected.set(r.code, r);
              }
              if (!selected.size)
                throw Error(
                  "Não houve candidatos. Confira os códigos ou refine os serviços.",
                );
              if (original !== form.elements.items.value)
                throw Error("A planilha mudou. Pesquise novamente.");
              const fields = form.elements;
              const snapshot = [
                "Código\tDescrição\tUnidade\tPreço\tSituação",
                ...[...selected.values()].map((r) =>
                  [
                    r.code,
                    r.desc.replace(/[\r\n\t]/g, " "),
                    r.unit,
                    br(r.price),
                    "",
                  ].join("\t"),
                ),
              ].join("\n");
              fields.refs.value = snapshot;
              fields.refs.dataset.sha = data.hash;
              fields.uf.value = p.uf;
              fields.month.value = p.competencia;
              fields.regime.value = regimes[p.regime];
              fields.url.value = data.url || "";
              fields.refs.oninput = () => delete fields.refs.dataset.sha;
              form.caixa = {
                ...p,
                label: regimes[p.regime],
                hash: data.hash,
                obtido: data.obtido,
                url: data.url,
                versao: data.versao,
                manual: !!file,
                shares: Object.fromEntries(
                  [...selected.values()].map((r) => [r.code, r.share]),
                ),
              };
              form.closest("details").open = true;
              if (data.url) form.requestSubmit();
              else
                status.textContent =
                  "Informe a URL original na planilha e confirme a pesquisa.";
            } catch (err) {
              status.textContent = err.message;
              form.closest("details").open = true;
            } finally {
              btn.disabled = false;
            }
          };
        await history();
      } catch (err) {
        if (err.restrita) q("#caixa-contingencia").open = true;
        msg.textContent = err.restrita ? err.message :
          err.message +
          " Tente novamente, consulte a cópia local ou importe o arquivo.";
      } finally {
        controls.forEach((c) => (c.disabled = false));
      }
    }
    for (const id of ["buscar", "local", "import"])
      q("#caixa-" + id).onclick = () => run(id);
  };
  window.vincularAnalitico = (root, b) => {
    const form = root.querySelector("#cost-graph");
    if (!form || !b.lines.some((l) => l.accepted)) return;
    const btn = document.createElement("button"),
      log = document.createElement("p");
    log.setAttribute("role", "status");
    btn.textContent = "Trazer coeficientes e insumos da CAIXA";
    form.before(btn, log);
    btn.onclick = async () => {
      btn.disabled = true;
      try {
        const { competencia, uf, regime, hash } = b.caixa;
        async function fetchPart(tipo) {
          const params = { competencia, uf, regime, tipo };
          const local = await cache(baseKey(params)).catch(() => null);
          const doc = local?.hash === hash ? local : await lookup(params);
          if (doc.hash !== hash)
            throw Error(
              "O arquivo foi alterado. Refaça a pesquisa antes de decompor.",
            );
          return doc;
        }
        log.textContent =
          "Conferindo composição, auxiliares e preços da mesma versão…";
        const links = (await fetchPart("A")).registros;
        const items = new Map(
          (await fetchPart("I")).registros.map((row) => [row[0], row]),
        );
        const comp = new Map(
          (await fetchPart("C")).registros.map((row) => [row[0], row]),
        );
        const children = new Map();
        for (const line of links) {
          if (!children.has(line[0])) children.set(line[0], []);
          children.get(line[0]).push(line);
        }
        // Teste de reconciliação independente. Não altera o preço publicado nem a abertura.
        function cents(coef, value) {
          const fraction = (x) => {
            const [digits, exponent = "0"] = String(x).split("e");
            const scale =
              (digits.split(".")[1] || "").length - Number(exponent);
            return [
              BigInt(digits.replace(".", "")) *
                10n ** BigInt(Math.max(-scale, 0)),
              10n ** BigInt(Math.max(scale, 0)),
            ];
          };
          const [a, b] = fraction(coef),
            [c, d] = fraction(value);
          return Number((a * c * 100n) / (b * d));
        }
        const comparison = [];
        const seen = new Set(),
          path = new Set(),
          table = ["Pai\tTipo\tCódigo\tDescrição\tUnidade\tCoeficiente\tPreço"];
        function expand(code) {
          if (path.has(code) || path.size >= 40)
            throw Error("Ciclo ou profundidade excessiva em " + code);
          if (seen.has(code)) return;
          if (!children.has(code))
            throw Error("Sem composição analítica para " + code);
          path.add(code);
          let truncated = 0;
          for (const [, kind, id, coef] of children.get(code)) {
            const aux = kind === "COMPOSICAO",
              r = (aux ? comp : items).get(id);
            if (!r || !coef || !r[4])
              throw Error(
                "Confira o item " +
                  id +
                  " da composição " +
                  code +
                  " · preço ou coeficiente indisponível ou nulo.",
              );
            truncated += cents(coef, r[4]);
            const group = norm(r[3]),
              type = aux
                ? "auxiliar"
                : [
                      "material",
                      "mao de obra",
                      "equipamento",
                      "encargo",
                    ].includes(group)
                  ? group
                  : "outro";
            table.push(
              [
                code,
                type,
                id,
                r[1].replace(/[\t\r\n]/g, " "),
                r[2],
                br(coef),
                aux ? "" : br(r[4]),
              ].join("\t"),
            );
            if (aux) expand(id);
          }
          if (b.lines.some((l) => l.accepted === code))
            comparison.push(
              code +
                " · publicado " +
                br(comp.get(code)[4]) +
                " · truncando cada parcela imediata a centavos " +
                br(truncated / 100) +
                " R$/unidade",
            );
          path.delete(code);
          seen.add(code);
        }
        b.lines.filter((x) => x.accepted).forEach((x) => expand(x.accepted));
        form.elements.text.value = table.join("\n");
        form.elements.origin.value = "Transcrição de publicação";
        form.elements.basis.value =
          b.url + " · " + uf + " · " + regimes[regime] + " · " + hash;
        log.textContent =
          comparison.join(" | ") +
          ". Hipótese de conferência, sem substituir o custo original. " +
          (table.length - 1) +
          " itens carregados. Revise antes de decompor. Diferenças de arredondamento ou de origem dos preços exigem conferência.";
      } catch (err) {
        log.textContent = err.message;
      } finally {
        btn.disabled = false;
      }
    };
  };
  // Itens imediatos de uma composição publicada, na MESMA versão (SHA-256) já usada no Orça.
  // Serve de base para a composição adaptada; nada aqui altera o preço publicado.
  window.sinapiBaseComposicao = async (b, code) => {
    const { competencia, uf, regime, hash } = b.caixa || {};
    if (!hash) throw Error("Consulte a CAIXA no Orça antes de adaptar uma composição.");
    async function part(tipo) {
      const params = { competencia, uf, regime, tipo };
      const local = await cache(baseKey(params)).catch(() => null);
      const doc = local?.hash === hash ? local : await lookup(params);
      if (doc.hash !== hash)
        throw Error("O arquivo foi alterado. Refaça a pesquisa antes de adaptar.");
      return doc.registros;
    }
    const links = (await part("A")).filter((r) => r[0] === String(code));
    if (!links.length) throw Error("Sem composição analítica para " + code);
    const ins = new Map((await part("I")).map((r) => [r[0], r]));
    const comp = new Map((await part("C")).map((r) => [r[0], r]));
    const pai = comp.get(String(code));
    const grupos = ["material", "mao de obra", "equipamento", "encargo"];
    return {
      codigo: String(code),
      descricao: pai?.[1] || "",
      unidade: pai?.[2] || "",
      custo_publicado: pai?.[4] ?? null,
      competencia, uf, regime, hash,
      itens: links.map(([, kind, id, coef]) => {
        const aux = kind === "COMPOSICAO",
          r = (aux ? comp : ins).get(id) || [id, "Item " + id, "UN", "", null];
        const g = norm(r[3] || "");
        return {
          tipo: aux ? "auxiliar" : grupos.includes(g) ? g : "outro",
          codigo: id, descricao: r[1], unidade: r[2] || "UN", coeficiente: coef,
          custo_unitario: r[4] ?? null,
          fonte: "SINAPI " + competencia + " " + uf + " " + regime,
        };
      }),
    };
  };
})();
