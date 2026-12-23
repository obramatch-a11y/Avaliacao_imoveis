/* Orça • importação local de recortes documentados. */
(function () {
  "use strict";
  const norm = (x) =>
    String(x ?? "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ");
  function number(x) {
    const s = String(x ?? "").trim();
    if (!/^(?:\d+|\d{1,3}(?:\.\d{3})+)(?:,\d+)?$/.test(s)) return null;
    const n = Number(s.replaceAll(".", "").replace(",", "."));
    return n > 0 && Number.isFinite(n) ? n : null;
  }
  const fail = (m) => {
    throw Error(m);
  };
  function read(text, base = false, context = {}) {
    const rows = text
      .replace(/[\r\n]+$/, "")
      .split(/\r?\n/)
      .filter((s) => s.trim());
    const start = rows.findIndex(
      (s) => norm(s).includes("descricao") && norm(s).includes("unidade"),
    );
    if (start < 0) fail("Inclua o cabeçalho do modelo.");
    const sep = rows[start].includes("\t") ? "\t" : ";";
    const cells = (s) =>
      s.split(sep).map((x) => x.trim().replace(/^"([^"]*)"$/, "$1"));
    const header = cells(rows[start]).map(norm);
    if (new Set(header).size !== header.length) fail("Cabeçalho duplicado.");
    const required = base
      ? ["codigo", "descricao", "unidade", "preco"]
      : ["descricao", "unidade", "quantidade"];
    if (required.some((k) => !header.includes(k)))
      fail("Colunas necessárias: " + required.join(", "));
    const seen = new Set();
    if (rows.length <= start + 1 || rows.length > 15000)
      fail("Use entre 1 e 14.999 linhas de dados.");
    return rows.slice(start + 1).map((line, i) => {
      const c = cells(line),
        at = (k) => c[header.indexOf(k)] || "",
        desc = at("descricao"),
        unit = at("unidade"),
        code = at("codigo");
      if (
        c.length !== header.length ||
        !desc ||
        !unit ||
        /^(sub\s*total|total)\b/.test(norm(desc)) ||
        (sep !== "\t" && c.some((x) => x.includes('"')))
      )
        fail(
          "Confira título, subtotal ou separador na linha " + (i + start + 2),
        );
      const key = base
        ? code
        : JSON.stringify([norm(desc), norm(unit), norm(at("etapa"))]);
      if (seen.has(key))
        fail(
          "Duplicidade na linha " +
            (i + start + 2) +
            ". Consolide ou separe por etapa.",
        );
      seen.add(key);
      if (base) {
        for (const [name, expected] of [
          ["uf", context.uf],
          ["competencia", context.month],
          ["regime", context.regime],
        ]) {
          if (
            expected &&
            header.includes(name) &&
            norm(at(name)) !== norm(expected)
          )
            fail("Divergência em " + name + " na linha " + (i + start + 2));
        }
        if (!code) fail("Falta código na referência.");
        return {
          code,
          desc,
          unit,
          price: number(at("preco")),
          status: at("situacao"),
        };
      }
      const qty = number(at("quantidade"));
      if (!qty) fail("Quantidade inválida na linha " + (i + start + 2));
      return { code, desc, unit, qty, stage: at("etapa") };
    });
  }
  // Confirmações do usuário ficam neste aparelho (local-first) e passam a pesar na próxima busca da mesma descrição.
  const APRENDIDOS = "om-busca-aprendidos-v1";
  const lerAprendidos = () => {
    try {
      return typeof localStorage === "undefined" ? {} : JSON.parse(localStorage.getItem(APRENDIDOS) || "{}");
    } catch {
      return {};
    }
  };
  const aprender = (l, code) => {
    if (typeof window === "undefined" || !window.corresponderChave || !code) return;
    try {
      const a = lerAprendidos();
      a[window.corresponderChave(l.desc, l.unit)] = code;
      const chaves = Object.keys(a);
      for (const k of chaves.slice(0, Math.max(0, chaves.length - 2000))) delete a[k];
      localStorage.setItem(APRENDIDOS, JSON.stringify(a));
    } catch {
      /* sem armazenamento: segue sem aprender */
    }
  };
  const match =
    typeof window === "undefined"
      ? require("./correspondencia.js")
      : (item, refs) => window.corresponder(item, refs, 5, { aprendidos: lerAprendidos() });
  function totals(lines) {
    let direct = 0,
      provisional = 0,
      pending = 0,
      missing = 0;
    for (const l of lines) {
      const r = l.options.find(
        (x) => x.ok && (!l.accepted || x.code === l.accepted),
      );
      if (
        !l.options.some((x) => x.price && norm(x.unit) === norm(l.unit)) ||
        l.rejected
      )
        missing++;
      if (!l.accepted) pending++;
      if (r && !l.rejected) {
        if (l.accepted === r.code) direct += r.price * l.qty;
        else if (l.options.filter((x) => x.ok).length === 1)
          provisional += r.price * l.qty;
      }
    }
    return { direct, provisional, pending, missing };
  }
  // Diferença entre duas versões do orçamento, serviço a serviço (casados por etapa + descrição + unidade).
  // Só compara o que foi CONFIRMADO: provisório não entra no total.
  function compararVersoes(antes, depois) {
    const chave = (l) => [norm(l.stage), norm(l.desc), norm(l.unit)].join("|");
    const valor = (l) => {
      const r = l.accepted && !l.rejected && l.options.find((o) => o.code === l.accepted && o.ok);
      return r ? { code: r.code, price: r.price, qty: l.qty, total: r.price * l.qty } : { code: null, price: null, qty: l.qty, total: 0 };
    };
    const A = new Map(antes.lines.map((l) => [chave(l), l])),
      D = new Map(depois.lines.map((l) => [chave(l), l]));
    const linhas = [];
    for (const [k, l] of D) {
      const d = valor(l);
      if (!A.has(k)) { linhas.push({ tipo: "incluido", desc: l.desc, depois: d, delta: d.total }); continue; }
      const a = valor(A.get(k));
      const mud = [];
      if (a.code !== d.code) mud.push("código " + (a.code || "—") + " → " + (d.code || "—"));
      if (a.qty !== d.qty) mud.push("quantidade " + a.qty + " → " + d.qty);
      if (a.code && a.code === d.code && a.price !== d.price) mud.push("preço unitário");
      if (mud.length) linhas.push({ tipo: "alterado", desc: l.desc, antes: a, depois: d, mudancas: mud, delta: d.total - a.total });
    }
    for (const [k, l] of A) if (!D.has(k)) { const a = valor(l); linhas.push({ tipo: "removido", desc: l.desc, antes: a, delta: -a.total }); }
    const ta = totals(antes.lines).direct, td = totals(depois.lines).direct;
    return {
      linhas,
      total_antes: ta,
      total_depois: td,
      delta: td - ta,
      base_diferente: antes.uf !== depois.uf || antes.month !== depois.month || antes.regime !== depois.regime,
    };
  }
  function factors(rows) {
    const a = rows
      .map((r) => r.market / (r.land + r.build))
      .sort((a, b) => a - b);
    const n = a.length,
      mean = a.reduce((s, x) => s + x, 0) / n;
    return {
      a,
      mean,
      median: (a[Math.floor(n / 2)] + a[Math.floor((n - 1) / 2)]) / 2,
      range: a[n - 1] - a[0],
      sd:
        n > 1
          ? Math.sqrt(a.reduce((s, x) => s + (x - mean) ** 2, 0) / (n - 1))
          : null,
    };
  }
  if (typeof window === "undefined") {
    module.exports = { number, read, match, totals, factors, compararVersoes };
    return;
  }
  const IE = window.IE,
    e = IE.u.esc,
    money = (n) =>
      n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const modes = [
    ["diagnostico", "Vistoria"],
    ["orca", "Orçamentos"],
    ["referencias", "Custos"],
  ];
  IE.TABS.splice(-1, 0, ...modes);
  const fields = (names, data = {}) =>
    Object.entries(names)
      .map(
        ([key, label]) =>
          "<label>" +
          label +
          '<input name="' +
          key +
          '" required value="' +
          e(data[key]) +
          '"></label>',
      )
      .join("");
  function page(v, title, html) {
    v.innerHTML =
      '<div class="page oficina"><small>OBRAMATCH &nbsp; / &nbsp; ' +
      e(IE.P?.nome || "Academia") +
      "</small><h1>" +
      title +
      '</h1><div role="alert"></div>' +
      html +
      "</div>";
    const root = v.firstChild;
    root.querySelectorAll("form").forEach(
      (form) =>
        (form.onsubmit = async (ev) => {
          ev.preventDefault();
          try {
            await form.actionFn(Object.fromEntries(new FormData(form)));
          } catch (err) {
            const a = root.querySelector("[role=alert]");
            a.textContent = err.message;
            a.scrollIntoView();
          }
        }),
    );
    const help = {
      diagnostico: [
        "Comece pelo que foi observado",
        "Registre o ambiente e a extensão do dano. Descreva evidências antes de formular hipóteses. Guarde a fotografia original.",
        "Vincule cada recuperação ao registro da vistoria e confronte o valor com a depreciação antes de adotá-lo.",
      ],
      referencias: [
        "Escolha a referência adequada",
        "Use o IBGE para comparar indicadores, o CUB para projetos-padrão e o Orça para pesquisar composições da CAIXA.",
        "A competência filtra o período publicado. Verifique a origem dos rótulos, o regime e a compatibilidade das datas do FC.",
      ],
      orca: [
        "Do quantitativo à confirmação",
        "Primeiro cole os serviços na planilha. Depois escolha a UF, o mês e os encargos em SINAPI CAIXA. Confirme cada serviço após conferir unidade e especificações.",
        "Confira a versão pelo hash do arquivo. Compare custo publicado, abertura dos auxiliares e preços indisponíveis antes de simular o BDI.",
      ],
      academia: [
        "Comece pelo Professor",
        "Entre no Professor para estudar teoria e exemplos. Na prática PRESS, calcule o erro de exclusão. No escritório, resolva uma demanda simulada.",
        "O caderno Google sincroniza em formato cifrado. O acesso por frase é local. Práticas avulsas e casos não compõem uma certificação profissional.",
      ],
    }[IE.atual];
    if (help) {
      const bar = document.createElement("div"),
        guide = document.createElement("div");
      guide.className = "mode-guide";
      bar.className = "office-mode";
      bar.innerHTML =
        '<label>Modo de trabalho<select aria-label="Modo de trabalho"><option>Aprendiz</option><option>Profissional</option><option>Especialista</option></select></label>';
      const select = bar.querySelector("select");
      select.value = localStorage.getItem("om-view-mode") || "Profissional";
      function apply() {
        const expert = select.value === "Especialista";
        root.dataset.mode = select.value;
        guide.hidden = select.value === "Profissional";
        guide.innerHTML =
          "<b>" +
          (expert ? "Conferência técnica" : help[0]) +
          "</b><br>" +
          help[expert ? 2 : 1];
        if (IE.atual === "orca" && expert && root.querySelector("#caixa-v5"))
          root.querySelector("#caixa-v5").open = true;
      }
      select.onchange = () => {
        localStorage.setItem("om-view-mode", select.value);
        apply();
      };
      root.querySelector("h1").after(bar, guide);
      apply();
    }
    return root;
  }
  const data = () => (IE.P.oficina ??= { reports: [], samples: [] });
  function save() {
    IE.salvar(true);
    IE.render();
  }
  async function fingerprint(file) {
    const bytes = await crypto.subtle.digest(
      "SHA-256",
      await file.arrayBuffer(),
    );
    return Array.from(new Uint8Array(bytes), (x) =>
      x.toString(16).padStart(2, "0"),
    ).join("");
  }
  IE.registrar("diagnostico", "Vistoria", (v) => {
    const d = data(),
      labels = {
        date: "Data da inspeção",
        where: "Ambiente e elemento",
        sign: "Manifestação observada",
        proof: "Evidências e extensão",
        cause: "Hipótese a investigar",
        prognosis: "Prognóstico e incertezas",
        specialist: "Necessidade de especialista",
        test: "Ensaios e limitações",
        next: "Recomendação e prioridade",
      };
    const root = page(
      v,
      "Vistoria e diagnóstico construtivo",
      "<p>Registro de inspeção. Separe o que foi observado das causas ainda em investigação.</p><form>" +
        fields(labels) +
        '<label class="wide">Fotografia opcional · somente prévia e hash no projeto. Guarde o original.<input type="file" accept="image/jpeg,image/png,image/webp"></label>' +
        '<label>Responsável pelo acompanhamento<input name="owner"></label><label>Prazo de revisão<input type="date" name="due"></label><button>Registrar ocorrência</button></form>' +
        d.reports
          .map(
            (x, i) =>
              "<article><h2>" +
              e(x.sign) +
              "</h2>" +
              (x.photo?.startsWith("data:image/jpeg;base64,")
                ? '<figure><img style="max-width:100%;max-height:260px" alt="Registro da inspeção" src="' +
                  e(x.photo) +
                  '"><figcaption>SHA-256 do original · ' +
                  e(x.sha) +
                  "</figcaption></figure>"
                : "") +
              Object.keys(labels)
                .map((k) => "<p><b>" + labels[k] + "</b> · " + e(x[k]) + "</p>")
                .join("") +
              '<p>Responsável · '+e(x.owner||"Não definido")+' · Prazo · '+e(x.due||"Sem data")+'</p><label><input type="checkbox" data-done="'+i+'" '+(x.done?'checked':'')+'> Acompanhamento concluído</label>'+
              '<button data-index="' +
              i +
              '">Orçar recuperação</button></article>',
          )
          .join(""),
    );
    root.querySelectorAll("[data-done]").forEach(el=>el.onchange=()=>{
      d.reports[Number(el.dataset.done)].done=el.checked;
      IE.salvar(true,true);
    });
    root.querySelector("[name=date]").type = "date";
    root.querySelector("form").actionFn = async (x) => {
      const file = root.querySelector("[type=file]").files[0];
      if (file) {
        if (
          file.size > 8000000 ||
          !["image/jpeg", "image/png", "image/webp"].includes(file.type)
        )
          fail("Selecione JPG, PNG ou WebP até 8 MB.");
        const image = await createImageBitmap(file);
        const canvas = document.createElement("canvas"),
          scale = Math.min(1, 800 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas
          .getContext("2d")
          .drawImage(image, 0, 0, canvas.width, canvas.height);
        image.close();
        x.photo = canvas.toDataURL("image/jpeg", 0.8);
        x.sha = await fingerprint(file);
      }
      if (!root.isConnected || IE.P.oficina !== d) return;
      d.reports.push(x);
      if(IE.P.cadernoV9)delete IE.P.cadernoV9.inspecao;
      save();
    };
    root.querySelectorAll("[data-index]").forEach(
      (b) =>
        (b.onclick = () => {
          d.report = Number(b.dataset.index);
          IE.salvar(true);
          IE.ir("orca");
        }),
    );
  });
  const model = "Etapa;Código;Descrição;Unidade;Quantidade\n",
    catalog = "Código;Descrição;Unidade;Preço;Situação\n";
  function csv(rows) {
    const content = rows
      .map((row) =>
        row
          .map(
            (x) =>
              '"' +
              String(x ?? "")
                .replace(/^[\s]*[=+@\x2d]/, "'$&")
                .replaceAll('"', '""') +
              '"',
          )
          .join(";"),
      )
      .join("\r\n");
    const a = document.createElement("a");
    a.download = "ObraMatch-Orca.csv";
    a.href = URL.createObjectURL(
      new Blob(["\ufeff" + content], { type: "text/csv" }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function importer(key, title, sample, value) {
    return (
      '<label class="wide">' +
      title +
      '<input type="file" accept=".csv,.tsv,.txt,.xlsx" data-for="' +
      key +
      '"><textarea rows="4" name="' +
      key +
      '" required>' +
      e(value || sample) +
      "</textarea></label>"
    );
  }
  const uf =
    "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(
      " ",
    );
  // Só importa o serviço após consulta da mesma referência usada pelo Orça.
  IE.orcarPNCP=async function(service,quantity,source,ref,project){
    const qty=number(quantity);
    if(!qty||!Number.isFinite(qty*ref.price)||!(ref.price>0))fail("Confira o preço e a quantidade.");
    if(project!==IE.P)fail("O projeto mudou. Reabra a seleção.");
    const d=project?.oficina, b=d?.budget;
    if(service.codigo!==String(ref.code)||norm(service.unidade)!==norm(ref.unit))fail("Confira código e unidade.");
    if(d?.report!=null&&d.report!==b?.report)fail("Confira primeiro o vínculo com o diagnóstico no Orça.");
    if(b && (b.caixa?.hash!==source.hash || b.uf!==source.uf || b.month!==source.competencia || b.caixa.regime!==source.regime))
      fail("O orçamento aberto usa outra referência. Selecione a mesma tabela ou abra outro projeto.");
    if(b?.lines.some(l=>l.code===service.codigo||l.accepted===service.codigo))
      fail("O código já consta no orçamento. Confira a quantidade no Orça.");
    if(b?.lines.length>=500)fail("Limite de 500 serviços atingido.");
    const cleanCell=t=>String(t).replace(/[\t\r\n]+/g," ");
    const line={stage:"PNCP",code:service.codigo,desc:cleanCell(ref.desc),unit:ref.unit,qty};
    const lines=[...(b?.lines||[]),{...line,options:match(line,[ref])}];
    const items=["Etapa\tCódigo\tDescrição\tUnidade\tQuantidade",...lines.map(l=>
      [l.stage||"",l.code||"",l.desc,l.unit,String(l.qty).replace(".",",")].map(cleanCell).join("\t"))].join("\n");
    const catalogRows=b?read(b.refs,true,b):[];
    const found=catalogRows.find(r=>r.code===ref.code);
    if(found && (found.price!==ref.price||norm(found.unit)!==norm(ref.unit)||norm(found.desc)!==norm(ref.desc)))
      fail("A referência existente difere da CAIXA. Confira a tabela no Orça.");
    if(!found)catalogRows.push(ref);
    const refs=["Código\tDescrição\tUnidade\tPreço\tSituação",...catalogRows.map(r=>
      [r.code,r.desc,r.unit,r.price==null?"":String(r.price).replace(".",","),r.status||""].map(cleanCell).join("\t"))].join("\n");
    read(items);read(refs,true);
    const bytes=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(refs));
    const budget={...b,uf:source.uf,month:source.competencia,regime:source.label,url:source.url,
      at:new Date().toISOString(),hash:Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,"0")).join(""),
      caixa:{...source,shares:{...b?.caixa?.shares,[ref.code]:ref.share}},originalRefs:source.hash,items,refs,lines};
    if(IE.atual!=="licitacoes"||IE.P!==project||project?.oficina?.budget!==b)fail("A seleção mudou. Tente novamente.");
    if(!project){
      const p=IE.novoProjeto("Orçamento SINAPI · "+source.uf);
      await IEDB.setProj(p.id,JSON.stringify(p));
      if(IE.P||IE.atual!=="licitacoes"||!IE.abrir(p.id))fail("Não foi possível abrir o projeto.");
    }
    const dest=data();
    if(b)(dest.versions??=[]).push(structuredClone(b));
    dest.budget=budget;
    IE.salvar(true);
    IE.ir("orca");
  };
  IE.registrar("orca", "Orçamentos", (v) => {
    const d = data(),
      b = d.budget,
      lines = b?.lines || [],
      t = totals(lines),
      report = d.reports[d.report];
    const root = page(
      v,
      "Pré-orçamento",
      '<p class="orca-uso"><a class="btn" href="#licitacoes">Serviços mais usados em obras públicas</a><span>Ajuda a escolher o código SINAPI quando há vários parecidos.</span></p><p>Importe os serviços e consulte a CAIXA ou forneça seu recorte de composições. O indicador IBGE e o CUB ficam em <a href="#referencias">Custos</a>.</p>' +
        (report
          ? "<aside>Recuperação · " +
            e(report.where + " — " + report.sign) +
            '. Defina o serviço e o quantitativo. Não desconte o mesmo dano novamente na avaliação. <button id="unlink">Desvincular</button></aside>'
          : "") +
        "<details " +
        (!b || d.report !== b.report ? "open" : "") +
        "><summary>Planilhas e origem dos preços</summary><p>Cole do Excel ou carregue XLSX (uma aba de valores, códigos em texto) ou CSV UTF-8 com ponto e vírgula. Use vírgula decimal e mantenha os códigos como texto. Para corrigir, edite as células abaixo e processe outra versão.</p><form>" +
        fields(
          {
            uf: "UF",
            month: "Competência · AAAA-MM",
            regime: "Regime de encargos",
            url: "URL da publicação CAIXA",
          },
          b,
        ) +
        importer("items", "01 · Serviços", model, b?.items) +
        importer("refs", "02 · Composições", catalog, b?.refs) +
        "<button>Pesquisar composições</button></form></details>" +
        (b
          ? "<aside>" +
            e(b.uf + " · " + b.month + " · " + b.regime) +
            (b.caixa?.url
              ? " · CAIXA · " + e(b.caixa.obtido)
              : " · Fonte informada pelo usuário") +
            "<br>Confirmado <strong>" +
            money(t.direct) +
            "</strong> · Provisório " +
            money(t.provisional) +
            "<br>" +
            t.pending +
            " pendentes · " +
            t.missing +
            " sem preço aplicável · Sem BDI</aside>" +
            lines
              .map(
                (l, i) =>
                  "<article><h2>" +
                  e((l.stage || i + 1) + " · " + l.desc) +
                  "</h2><p>" +
                  e(l.qty + " " + l.unit) +
                  " · " +
                  (l.accepted
                    ? "Confirmado"
                    : l.rejected
                      ? "Rejeitado"
                      : "Pendente") +
                  "</p>" +
                  (l.options
                    .map(
                      (r, j) =>
                        "<p>" +
                        e(r.code + " · " + r.desc + " · " + r.unit) +
                        " · " +
                        (r.price ? money(r.price) : "—") +
                        " · " +
                        e(r.reason) +
                        (r.price && b.caixa?.shares?.[r.code] != null
                          ? " · Preços atribuídos de SP (%AS) " +
                            b.caixa.shares[r.code].toLocaleString("pt-BR", {
                              style: "percent",
                              maximumFractionDigits: 3,
                            })
                          : "") +
                        (r.ok
                          ? ' <button data-i="' +
                            i +
                            '" data-j="' +
                            j +
                            '">' +
                            (l.accepted === r.code
                              ? "Desfazer"
                              : "Confirmar escopo e preço") +
                            "</button>"
                          : r.reviewable
                            ? '<details><summary>Revisar escopo</summary><label>Justifique a equivalência técnica após conferir a composição<input required></label><button data-review="' +
                              i +
                              '" data-option="' +
                              j +
                              '">Registrar equivalência para confirmação</button></details>'
                            : "") +
                        (r.rationale ? "<br>Revisão · " + e(r.rationale) : "") +
                        "</p>",
                    )
                    .join("") || "Sem referência disponível") +
                  (!l.accepted && !l.options.some((o) => o.ok)
                    ? '<p class="refino"><button type="button" data-chips="' +
                      i +
                      '">Detalhar o serviço</button></p>'
                    : "") +
                  (l.refinos?.length
                    ? "<p>Detalhes informados · " +
                      e(l.refinos.join(", ")) +
                      ' <button type="button" data-limpar="' +
                      i +
                      '">Desfazer detalhes</button></p>'
                    : "") +
                  ' <button data-i="' +
                  i +
                  '">Rejeitar</button></article>',
              )
              .join("") +
            '<button id="export">Exportar CSV</button> <button id="excel">Gerar Excel no servidor</button> <button id="print">Imprimir / PDF</button> <button type="button" id="pares-busca" title="Descrições suas com o código SINAPI que você confirmou, para melhorar a busca">Exportar pares confirmados</button> ' +
            (!t.pending && b.report == null && d.report == null
              ? '<form id="transfer">' +
                fields({
                  area: "Área equivalente (m²)",
                  scope: "Escopo da reprodução e exclusões",
                }) +
                "<button>Salvar custo direto no evolutivo</button></form>"
              : "")
          : ""),
    );
    root.querySelectorAll("[data-for]").forEach(
      (f) =>
        (f.onchange = async () => {
          const file = f.files[0],
            target = f.form.elements[f.dataset.for],
            alert = root.querySelector("[role=alert]");
          if (!file) return;
          target.value = "";
          alert.textContent = "Lendo arquivo…";
          f.disabled = true;
          try {
            if (file.size > 3000000) fail("Use um recorte de até 3 MB.");
            target.dataset.sha = await fingerprint(file);
            target.oninput = () => {
              delete target.dataset.sha;
            };
            target.value = /\.xlsx$/i.test(file.name)
              ? await (await import("./leitura-xlsx.js")).planilha(file)
              : new TextDecoder("utf-8", { fatal: true }).decode(
                  await file.arrayBuffer(),
                );
            alert.textContent = "";
          } catch (err) {
            alert.textContent = err.message;
          } finally {
            f.disabled = false;
          }
        }),
    );
    root.querySelector("form").actionFn = async (x) => {
      x.uf = x.uf.trim().toUpperCase();
      if (
        !uf.includes(x.uf) ||
        !/^\d{4}-(0[1-9]|1[0-2])$/.test(x.month) ||
        !/^https:\/\/(?:[\w-]+\.)*caixa\.gov\.br\//i.test(x.url) ||
        !x.regime.trim()
      )
        fail("Confira UF, mês, regime e endereço HTTPS da CAIXA.");
      const items = read(x.items),
        refs = read(x.refs, true, x);
      if (items.length > 500) fail("Reduza o recorte antes de pesquisar.");
      const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(x.refs),
      );
      if (!root.isConnected || IE.P.oficina !== d) return;
      const source = root.querySelector("form").caixa || b?.caixa;
      const linked =
        source &&
        source.hash ===
          (root.querySelector("[name=refs]").dataset.sha ||
            (b?.refs === x.refs && b?.originalRefs)) &&
        source.uf === x.uf &&
        source.competencia === x.month &&
        source.label === x.regime &&
        (!source.url || source.url === x.url);
      if (
        source &&
        root.querySelector("[name=refs]").dataset.sha === source.hash &&
        !linked
      )
        fail(
          "Origem alterada. Consulte a CAIXA novamente para estes parâmetros.",
        );
      d.versions ??= [];
      if (b) d.versions.push(b);
      d.budget = {
        ...x,
        caixa: linked ? source : null,
        originalRefs:
          root.querySelector("[name=refs]").dataset.sha ||
          (b?.refs === x.refs && b.originalRefs) ||
          null,
        report: d.report,
        at: new Date().toISOString(),
        hash: Array.from(new Uint8Array(hash), (n) =>
          n.toString(16).padStart(2, "0"),
        ).join(""),
        lines: items.map((l) => ({ ...l, options: match(l, refs) })),
      };
      save();
    };
    root.querySelectorAll("[data-i]").forEach(
      (btn) =>
        (btn.onclick = () => {
          const l = lines[btn.dataset.i],
            r = l.options[btn.dataset.j];
          l.rejected = !r;
          l.accepted = r && l.accepted !== r.code ? r.code : null;
          if (l.accepted) aprender(l, l.accepted);
          save();
        }),
    );
    // Desambiguação: mostra os termos que separam os candidatos; o usuário diz qual vale e a busca é refeita.
    const refazer = (l, refs) => {
      l.options = match({ ...l, desc: [l.desc, ...(l.refinos || [])].join(" ") }, refs);
      l.accepted = null;
      l.rejected = false;
      save();
    };
    root.querySelectorAll("[data-chips]").forEach(
      (btn) =>
        (btn.onclick = () => {
          const l = lines[btn.dataset.chips],
            refs = read(b.refs, true, b),
            alvo = btn.parentElement,
            ts = (window.termosQueSeparam || (() => []))(
              { ...l, desc: [l.desc, ...(l.refinos || [])].join(" ") },
              refs,
            );
          alvo.textContent = ts.length
            ? "Qual destes vale para o serviço? "
            : "Nenhum detalhe distingue os candidatos. Confira as composições ou reescreva a descrição.";
          for (const t of ts) {
            const c = document.createElement("button");
            c.type = "button";
            c.textContent = t.termo;
            c.title = t.candidatos.length + " candidato(s) com este termo";
            c.onclick = () => {
              l.refinos = (l.refinos || []).concat(t.termo);
              refazer(l, refs);
            };
            alvo.append(" ", c);
          }
        }),
    );
    root.querySelectorAll("[data-limpar]").forEach(
      (btn) =>
        (btn.onclick = () => {
          const l = lines[btn.dataset.limpar];
          l.refinos = [];
          refazer(l, read(b.refs, true, b));
        }),
    );
    root.querySelectorAll("[data-review]").forEach(
      (btn) =>
        (btn.onclick = () => {
          const field = btn.parentElement.querySelector("input");
          if (!field.value.trim()) {
            field.value = "";
            field.reportValidity();
            return;
          }
          const l = lines[btn.dataset.review],
            r = l.options[btn.dataset.option];
          if (!r.reviewable) return;
          r.rationale = field.value.trim();
          r.ok = true;
          r.reviewable = false;
          r.reason = "Equivalência declarada pelo responsável";
          l.accepted = null;
          l.rejected = false;
          save();
        }),
    );
    const unlink = root.querySelector("#unlink");
    if (unlink)
      unlink.onclick = () => {
        delete d.report;
        save();
      };
    window.sinapiV5(root, uf, read);
    if (!b) return;
    const source = document.createElement("p");
    source.textContent =
      "Origem declarada · " +
      b.url +
      " · " +
      b.at +
      " · SHA-256 do texto importado " +
      b.hash +
      (b.originalRefs
        ? " · SHA-256 do arquivo importado " + b.originalRefs
        : "");
    root.append(source);
    const analysis = document.createElement("section");
    const stages = new Map();
    for (const l of lines) {
      const price = l.options.find((x) => x.code === l.accepted)?.price;
      if (price)
        stages.set(
          l.stage || "Sem etapa",
          (stages.get(l.stage || "Sem etapa") || 0) + price * l.qty,
        );
    }
    analysis.innerHTML =
      "<h2>Participação no custo direto confirmado</h2>" +
      ([...stages]
        .sort((a, b) => b[1] - a[1])
        .map(
          ([name, value]) =>
            "<p>" +
            e(name) +
            " · " +
            money(value) +
            ' <progress value="' +
            value +
            '" max="' +
            t.direct +
            '"></progress> ' +
            ((100 * value) / t.direct).toFixed(1) +
            "%</p>",
        )
        .join("") ||
        "Confirme o escopo dos serviços para analisar as etapas.") +
      "<details><summary>Versões anteriores · " +
      (d.versions || []).length +
      "</summary>" +
      (d.versions || [])
        .map((previous, i) => {
          const old = totals(previous.lines);
          return (
            "<p>" +
            e(
              previous.at +
                " · " +
                previous.month +
                " · " +
                previous.uf +
                " · " +
                previous.regime,
            ) +
            " · " +
            money(old.direct) +
            " · " +
            old.pending +
            ' pendentes' +
            (previous.rotulo ? " · " + e(previous.rotulo) : "") +
            ' <button data-version="' +
            i +
            '">Abrir versão</button> <button type="button" data-comparar="' +
            i +
            '">Comparar com a atual</button></p>'
          );
        })
        .join("") +
      '<p><label>Nome da versão <input id="rotulo-versao" maxlength="80" placeholder="ex.: proposta revisada após visita"></label> <button type="button" id="guardar-versao">Guardar versão atual</button></p><div id="diff-versao" role="status"></div>' +
      "</details>";
    root.append(analysis);
    window.analitico?.(root, b, () => IE.salvar(true));
    window.planejamento(root,b,()=>IE.salvar(true));
    window.composicoesProprias?.(root,b,()=>IE.salvar(true));
    if (b.caixa?.url) window.vincularAnalitico(root, b);
    if (t.direct) {
      const form = document.createElement("form");
      form.innerHTML =
        fields(
          { rate: "BDI informado (%)", basis: "Memória e referência do BDI" },
          b.bdi,
        ) + "<button>Simular sobre confirmados</button>";
      const scenario = document.createElement("aside");
      const calculate = () => {
        const value = (t.direct * number(b.bdi.rate)) / 100;
        scenario.textContent =
          "Simulação sobre confirmados · BDI " +
          money(value) +
          " · Preço " +
          money(t.direct + value) +
          ". Não altera a referência de custo direto.";
      };
      analysis.append(form);
      if (b.bdi) {
        calculate();
        analysis.append(scenario);
      }
      form.onsubmit = (ev) => {
        ev.preventDefault();
        const input = Object.fromEntries(new FormData(form));
        if (!number(input.rate) || !input.basis.trim()) {
          scenario.textContent = "Informe percentual positivo e fundamentação.";
          analysis.append(scenario);
          return;
        }
        b.bdi = input;
        calculate();
        analysis.append(scenario);
        IE.salvar(true);
      };
    }
    analysis.querySelector("#guardar-versao").onclick = () => {
      const rotulo = analysis.querySelector("#rotulo-versao").value.trim();
      d.versions ??= [];
      d.versions.push({ ...structuredClone(b), at: new Date().toISOString(), rotulo: rotulo || "Versão guardada" });
      save();
    };
    analysis.querySelectorAll("[data-comparar]").forEach(
      (btn) =>
        (btn.onclick = () => {
          const c = compararVersoes(d.versions[+btn.dataset.comparar], b),
            out = analysis.querySelector("#diff-versao"),
            nome = { incluido: "Incluído", removido: "Removido", alterado: "Alterado" };
          out.innerHTML =
            "<p><strong>Confirmado: " + money(c.total_antes) + " → " + money(c.total_depois) + " (" + (c.delta >= 0 ? "+" : "") + money(c.delta) + ")</strong>" +
            (c.base_diferente ? " · Atenção: UF, competência ou regime diferentes entre as versões." : "") + "</p>" +
            (c.linhas.length
              ? "<ul>" + c.linhas.map((x) => "<li>" + nome[x.tipo] + " · " + e(x.desc) + (x.mudancas ? " · " + e(x.mudancas.join("; ")) : "") + " · " + (x.delta >= 0 ? "+" : "") + money(x.delta) + "</li>").join("") + "</ul>"
              : "<p>Nenhum serviço mudou.</p>");
        }),
    );
    analysis.querySelectorAll("[data-version]").forEach(
      (btn) =>
        (btn.onclick = () => {
          const [selected] = d.versions.splice(+btn.dataset.version, 1);
          d.versions.push(b);
          d.budget = selected;
          d.report = selected.report;
          save();
        }),
    );
    // Base humana da busca (P03): cada serviço confirmado pelo responsável vira um par (descrição dele, código).
    // Só sai o que foi confirmado; preço e quantidades não entram. O arquivo é do usuário: nada é enviado.
    root.querySelector("#pares-busca").onclick = () => {
      const pares = lines
        .filter((l) => l.accepted && !l.rejected)
        .map((l) => {
          const r = l.options.find((o) => o.code === l.accepted);
          return {
            consulta: l.desc,
            refinos: l.refinos || [],
            unidade: l.unit,
            esperado: l.accepted,
            descricao_oficial: r?.desc || "",
            equivalencia_declarada: r?.rationale || null,
          };
        });
      if (!pares.length) return IE.u.toast("Confirme ao menos um serviço antes de exportar.", true);
      const corpo = JSON.stringify(
        { tipo: "om-busca-pares", versao: 1, origem: "confirmação humana no Orça", uf: b.uf, competencia: b.month, regime: b.regime, exportado_em: new Date().toISOString(), pares },
        null,
        1,
      );
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([corpo], { type: "application/json" }));
      a.download = "pares-busca-" + (b.uf || "") + "-" + (b.month || "") + ".json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    };
    root.querySelector("#export").onclick = () =>
      csv([
        [
          "Etapa",
          "Descrição",
          "Quantidade",
          "Unidade",
          "Código",
          "Composição",
          "Unitário",
          "Total direto",
          "Situação",
          "UF",
          "Competência",
          "Regime",
          "URL informada",
          "SHA256 texto",
          "Importação",
          "Ocorrência",
          "Parcela SP (fração)",
          "Justificativa",
          "SHA-256 original",
        ],
        ...lines.map((l) => {
          const r = l.options.find((x) => x.code === l.accepted);
          return [
            l.stage,
            l.desc,
            String(l.qty).replace(".", ","),
            l.unit,
            r?.code || l.code,
            r?.desc,
            r?.price.toLocaleString("pt-BR", { maximumFractionDigits: 10 }),
            r ? money(r.price * l.qty) : "",
            r ? "Confirmado" : l.rejected ? "Rejeitado" : "Pendente",
            b.uf,
            b.month,
            b.regime,
            b.url,
            b.hash,
            b.at,
            d.reports[b.report]?.sign,
            b.caixa?.shares?.[r?.code],
            r?.rationale,
            b.originalRefs,
          ];
        }),
      ]);
    root.querySelector("#print").onclick = () => window.print();
    root.querySelector("#excel").onclick = async () => {
      const rows = lines.map((l) => {
        const r = l.options.find((o) => o.code === l.accepted);
        return [
          l.stage,
          l.desc,
          l.unit,
          l.qty,
          r?.code || l.code,
          r?.desc,
          r?.price,
          r ? "Confirmado" : l.rejected ? "Rejeitado" : "Pendente",
        ];
      });
      try {
        const res = await fetch("/api/exportar/xlsx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            abas: [
              {
                nome: "Pré-orçamento sem BDI",
                total_orca: true,
                cabecalho: [
                  "Etapa",
                  "Serviço",
                  "Unidade",
                  "Quantidade",
                  "Código",
                  "Composição",
                  "Preço",
                  "Situação",
                  "Total direto",
                ],
                linhas: rows,
              },
              {
                nome: "Origem informada",
                cabecalho: [
                  "UF",
                  "Competência",
                  "Regime",
                  "Endereço",
                  "SHA-256 do texto",
                  "Importação",
                  "SHA-256 original",
                  "Layout",
                  "Obtenção",
                ],
                linhas: [
                  [
                    b.uf,
                    b.month,
                    b.regime,
                    b.url,
                    b.hash,
                    b.at,
                    b.originalRefs,
                    b.caixa?.versao,
                    b.caixa?.obtido,
                  ],
                ],
              },
              ...window.planilhasAnaliticas(b),
              {
                nome: "Aceites",
                cabecalho: [
                  "Código",
                  "Descrição original",
                  "Parcela SP (fração)",
                  "Justificativa de equivalência",
                ],
                linhas: lines
                  .filter((l) => l.accepted)
                  .map((l) => [
                    l.accepted,
                    l.desc,
                    b.caixa?.shares?.[l.accepted],
                    l.options.find((o) => o.code === l.accepted)?.rationale,
                  ]),
              },
            ],
          }),
        });
        if (
          !res.ok ||
          !res.headers.get("content-type")?.includes("spreadsheetml")
        )
          fail("Falha ao gerar Excel. Use o CSV local.");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(await res.blob());
        a.download = "ObraMatch-Orca.xlsx";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      } catch (err) {
        root.querySelector("[role=alert]").textContent = err.message;
      }
    };
    const transfer = root.querySelector("#transfer");
    if (transfer)
      transfer.actionFn = (x) => {
        if (d.report != null)
          fail("Recuperação não representa reprodução integral.");
        if (!number(x.area) || !x.scope.trim())
          fail("Informe área positiva e escopo.");
        const k = (IE.P.custos ??= {});
        (k.ref ??= []).push({
          tipo: "Orça",
          uf: b.uf,
          mes: b.month,
          valor: t.direct / number(x.area),
          fonte:
            "Custo direto sem BDI · " +
            x.scope +
            " · " +
            b.regime +
            " · " +
            b.url +
            " · " +
            b.hash +
            " · " +
            x.area +
            " m²",
        });
        IE.salvar(true);
        IE.ir("custos");
      };
  });
  IE.registrar("referencias", "Custos", (v) => {
    const d = data(),
      f = d.samples.length ? factors(d.samples) : null;
    const root = page(
      v,
      "Referências de custo",
      "<form>" +
        fields({ uf: "UF", competencia: "Competência · AAAA-MM" }) +
        '<label>Referência<select name="tipo"><option value="sinapi">SINAPI IBGE · indicador</option><option value="cub">CUB · projetos publicados</option></select></label><button>Consultar</button></form><section aria-live="polite"></section>' +
        '<h2>Fator de comercialização</h2><p>Use elementos independentes, na mesma data e com escopos compatíveis. FC individual = mercado ÷ (terreno + reedição). A escolha exige justificativa no <a href="#custos">evolutivo</a>.</p><form id="fc">' +
        fields({
          source: "Identificação e fonte",
          date: "Data-base",
          market: "Mercado (R$)",
          land: "Terreno (R$)",
          build: "Reedição (R$)",
          scope: "Compatibilidade de escopo",
        }) +
        "<button>Adicionar elemento</button></form>" +
        (f
          ? "<aside>Média " +
            f.mean.toFixed(4) +
            " · Mediana " +
            f.median.toFixed(4) +
            " · Amplitude " +
            f.range.toFixed(4) +
            " · Desvio amostral " +
            (f.sd?.toFixed(4) ?? "indisponível") +
            "</aside>" +
            d.samples
              .map(
                (x, i) =>
                  "<p>" +
                  e(x.source + " · " + x.date + " · " + x.scope) +
                  " · " +
                  (x.market / (x.land + x.build)).toFixed(4) +
                  ' <button data-remove="' +
                  i +
                  '">Remover</button></p>',
              )
              .join("")
          : ""),
    );
    root.querySelector("#fc").actionFn = (x) => {
      if (
        d.samples.some(
          (y) => norm(y.source) === norm(x.source) || y.date !== x.date,
        )
      )
        fail("Confira duplicidade e data-base comum.");
      for (const k of ["market", "land", "build"])
        x[k] = number(x[k]) || fail("Use valores positivos em reais.");
      d.samples.push(x);
      save();
    };
    root.querySelectorAll("[data-remove]").forEach(
      (btn) =>
        (btn.onclick = () => {
          d.samples.splice(+btn.dataset.remove, 1);
          save();
        }),
    );
    const form = root.querySelector("form"),
      out = root.querySelector("section");
    form.actionFn = async ({ uf, competencia, tipo }) => {
      out.textContent = "Consultando…";
      form.querySelector("button").disabled = true;
      try {
        const res = await fetch(
          "/api/custos/" +
            tipo +
            "?" +
            new URLSearchParams({ uf, competencia }),
        );
        const j = await res.json();
        if (
          !res.ok ||
          j.nao_oficial ||
          j.desatualizado ||
          (j.mes ?? j.meses?.[0]?.mes) !== competencia
        )
          fail(j.erro || "Sem fonte oficial atualizada para esta competência.");
        out.innerHTML =
          "<article>" +
          e(j.uf + " · " + competencia + " · " + j.fonte) +
          "<p>" +
          e(j.url) +
          "</p>" +
          Object.entries(j.projetos || { "Indicador médio": j.meses[0].valor })
            .map(
              ([k, n]) =>
                "<p>" +
                e(k) +
                (j.padroes_inferidos?.includes(k)
                  ? " · padrão inferido, confirmar no PDF"
                  : "") +
                " · " +
                money(n) +
                "/m²</p>",
            )
            .join("") +
          (j.nao_identificados && j.nao_identificados.length
            ? "<p>Sem rótulo de padrão no boletim, não usados: " + e(j.nao_identificados.join(", ")) + ".</p>"
            : "") +
          "Referência parcial. Confira exclusões, região e encargos no boletim.</article>";
      } catch (err) {
        out.textContent = "Consulta indisponível. " + err.message;
      } finally {
        form.querySelector("button").disabled = false;
      }
    };
    window.boletins?.(root);
  });
  IE.registrar("academia", "Academia", (v) => {
    const key = "om-aula-press",
      n = Number(localStorage.getItem(key) || 0),
      r = 2 + (n % 7);
    const root = page(
      v,
      "Validação fora da amostra",
      '<a href="/static/estudo.html">Abrir trilha de estudos</a><h2>Simulação · apartamento em Jaboatão</h2><p>Um modelo ajusta bem os apartamentos pesquisados. Quanto ele erra quando cada venda é retirada e prevista pelas demais?</p><p>Em mínimos quadrados com especificação fixa, divida cada resíduo por (1 − alavancagem). Uma observação com alavancagem alta pode parecer bem ajustada porque influencia sua própria previsão. Se a retirada tornar a matriz singular, interrompa o cálculo.</p><article>Exemplo em milhares de reais · com resíduo 3 e alavancagem 0,25, o erro de exclusão é 3 ÷ 0,75 = 4. A contribuição ao PRESS é 4² = 16. No Excel, coloque o resíduo em A2 e a alavancagem em B2 e use =(A2/(1-B2))^2. Some a coluna e divida pelo número de vendas antes de extrair a raiz para obter o RMSE.</article><p>Na modelagem, compare o erro na mesma escala e amostra. A exclusão individual pode ser otimista se houver anúncios duplicados ou imóveis do mesmo edifício.</p><form>' +
        fields({
          answer:
            "Com resíduo " +
            r +
            " e alavancagem 0,5, qual a contribuição ao PRESS?",
        }) +
        '<label>Um erro menor basta para adotar o modelo?<select name="essential" required><option value="">Escolha</option><option>Sim</option><option>Não</option></select></label><button>Conferir</button></form><p role="status"></p><button id="retry">Novo exercício</button> <button id="reset">Apagar progresso local</button><p>Última nota desta prática · ' +
        e(localStorage.getItem(key + "grade") || "—") +
        "</p>",
    );
    root.querySelector("form").actionFn = (x) => {
      const grade =
        (number(x.answer) === (2 * r) ** 2 ? 7 : 0) +
        (x.essential === "Não" ? 3 : 0);
      localStorage.setItem(key + "grade", String(grade));
      root.querySelector(".practice [role=status]").textContent =
        grade +
        "/10 · " +
        (grade > 7 ? "Prática concluída. " : "Revise e tente novamente. ") +
        r +
        " ÷ 0,5 = " +
        2 * r +
        ". Ao quadrado, " +
        (2 * r) ** 2 +
        ". Confira também representatividade e coerência econômica.";
    };
    root.querySelector("#retry").onclick = () => {
      localStorage.setItem(key, n + 1);
      IE.render();
    };
    root.querySelector("#reset").onclick = () => {
      localStorage.removeItem(key);
      localStorage.removeItem(key + "grade");
      IE.render();
    };
    const title = root.querySelector("h1");
    title.textContent = "Academia ObraMatch";
    const nav = document.createElement("div");
    nav.className = "learning-nav";
    nav.setAttribute("role", "group");
    nav.setAttribute("aria-label", "Atividades");
    const press = [...root.children].slice(
      [...root.children].indexOf(root.querySelector("a")),
    );
    const practice = document.createElement("section");
    practice.className = "practice";
    practice.append(...press);
    root.append(nav, practice);
    window.professor(root);
    window.casosV5(root);
    const sections = [
      practice,
      root.querySelector(".omprof"),
      root.querySelector(".casos-v5"),
    ];
    ["Prática PRESS", "Professor", "Escritório virtual"].forEach((label, i) => {
      const btn = document.createElement("button");
      btn.textContent = label;
      nav.append(btn);
    });
    root.classList.add("academy");
    root.querySelector("small").textContent="Academia ObraMatch";
    root.querySelector("h1").textContent="Minha trilha";
    const help=document.createElement("details");
    help.className="study-help";
    help.innerHTML=`<summary>Como estudar</summary>
      <ol><li>Abra o caderno no Professor. Comece por Data-base e siga a indicação de próxima aula.</li>
      <li>Leia o exemplo, pratique o cálculo e responda à avaliação. Acerte o cálculo e a decisão para avançar. Se errar, consulte a correção e tente de novo.</li>
      <li>Depois das duas aulas, abra o trabalho do módulo e resolva o caso indicado no Escritório virtual. Baixe o parecer antes de sair.</li>
      <li>Use a Prática PRESS ao estudar o erro fora da amostra no módulo 8. Exercícios extras e casos têm registros separados das 32 aulas.</li></ol>
      <a href="/static/estudo.html">Biblioteca e treinamento NBR 14653</a> · <a href="/static/residencia.html">Residência prática</a>`;
    const links=document.createElement("nav");
    links.className="academia-atalhos";
    links.setAttribute("aria-label","Academia completa");
    links.innerHTML=[["aulas","Aulas"],["videos","Vídeos"],["praticar","Praticar"],["casos","Casos"],["labLivre","Laboratório"],["progresso","Progresso"]]
      .map(([h,t])=>'<a href="/static/estudo.html#'+h+'">'+t+'</a>').join("");
    help.insertAdjacentHTML("beforeend",'<p>Atalhos antigos: <a href="/static/estudo.html#norma">Norma na prática</a> · <a href="/static/estudo.html#grau">Enquadramento</a> · <a href="/static/estudo.html#clinica">Clínica de gráficos</a> · <a href="/static/estudo.html#portfolio">Portfólio de oficinas</a></p>');
    const library=document.createElement("details");
    library.className="av-library";
    library.innerHTML="<summary>Biblioteca e atividades</summary>";
    library.append(links,help);
    const provas=document.createElement("a");provas.href="/static/estudo.html#provasFinais";provas.textContent="Provas finais por módulo";library.append(provas);
    root.querySelector("h1").after(library);
    const bar=root.querySelector(".office-mode");
    help.append(bar,root.querySelector(".mode-guide"));
    nav.prepend(nav.children[1]);
    const buttons=[nav.children[1],nav.children[0],nav.children[2]];
    buttons.forEach((button,i)=>button.onclick=()=>{
      sections.forEach((section,j)=>{
        section.hidden=i!==j;
        buttons[j].setAttribute("aria-pressed",String(i===j));
      });
      if(i===2) sections[2].open=true;
    });
    buttons[1].click();
  });
})();
