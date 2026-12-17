(async () => {
  const V = window.OMVideos,
    $ = (id) => document.getElementById(id),
    key = "om.curadoria.1";
  const info = (t) => ($("notice").textContent = t);
  let records = [],
    history = [],
    current = null,
    replace = null;
  const fields = {
    id: "ID do YouTube",
    title: "Título",
    channel: "Canal ou instituição",
    teacher: "Professor",
    module: "Módulo (1 a 14)",
    topic: "Competência",
    links: "Códigos das aulas",
    duration: "Duração em segundos",
    date: "Publicação AAAA-MM-DD",
    checked: "Última conferência AAAA-MM-DD",
    reviewed: "Análise AAAA-MM-DD",
    language: "Idioma",
    captions: "Legendas",
    role: "Principal, Complementar ou Prático",
    level: "Dificuldade",
    practice: "Destino da prática",
    lab: "Oficina opcional (0 a 8)",
    answer: "Resposta numérica",
  };
  const proof = {
    permission: "Origem e autorização legítima",
    method: "Como o conteúdo foi analisado",
    evidence: "Justificativa e evidências da pontuação",
    norm: "Compatibilidade normativa",
    intro: "Introdução em português",
    glossary: "Glossário para conteúdo estrangeiro",
    before: "Pergunta orientadora",
    summary: "Síntese autoral",
    task: "Exercício",
    solution: "Correção comentada",
  };
  function field(target, k, label, type) {
    const l = document.createElement("label"),
      e = document.createElement(type === "textarea" ? "textarea" : "input");
    e.id = "v-" + k;
    l.textContent = label;
    if (type !== "textarea") e.type = type;
    l.append(e);
    $(target).append(l);
    return e;
  }
  for (const [k, v] of Object.entries(fields)) field("fields", k, v, "text");
  for (const [k, v] of Object.entries(proof)) field("proof", k, v, "textarea");
  V.flags.forEach((t, i) => field("flags", "f" + i, t, "checkbox"));
  V.criteria.forEach((t, i) => {
    const e = field("scores", "s" + i, t + " / " + V.limits[i], "number");
    e.min = 0;
    e.max = V.limits[i];
  });
  const input = (k) => $("v-" + k),
    pick = $("pick");
  function render(v = {}) {
    current = v.id || null;
    for (const k of Object.keys({ ...fields, ...proof }))
      input(k).value = k === "links" ? v.links?.join(" ") || "" : (v[k] ?? "");
    $("chapters").value = (v.chapters || [])
      .map((c) => [c.start, c.end, c.title].join(" | "))
      .join("\n");
    V.flags.forEach((t, i) => (input("f" + i).checked = v.flags?.includes(t)));
    V.criteria.forEach((_, i) => (input("s" + i).value = v.scores?.[i] ?? ""));
    $("av").checked = !!v.avPending;
    $("down").checked = v.available === false;
    $("noEmbed").checked = v.embed === false;
    info(
      (v.status || "Novo registro") +
        " · " +
        (V.score(v) ?? "Sem nota") +
        " · " +
        V.classify(V.score(v)),
    );
  }
  function filter(id) {
    const q = $("query").value.trim().toLowerCase();
    pick.replaceChildren();
    records
      .filter((v) =>
        [
          v.id,
          v.title,
          v.channel,
          v.topic,
          "M" + String(v.module).padStart(2, "0"),
        ]
          .join(" ")
          .toLowerCase()
          .includes(q),
      )
      .forEach((v) => pick.add(new Option(v.status + " · " + v.title, v.id)));
    if (id) pick.value = id;
    replace = null;
    render(records.find((v) => v.id === pick.value));
  }
  function dashboard() {
    const ok = records.filter(V.eligible),
      map = Array.from(
        { length: 14 },
        (_, i) => ok.filter((v) => v.module === i + 1).length,
      );
    const active = new Set(ok.flatMap((v) => v.links));
    $("metrics").textContent =
      ok.length +
      " vídeos com recomendação · " +
      ok.filter((v) => v.status === "aprovado").length +
      " integrais · " +
      active.size +
      " vínculos distintos · " +
      map.filter(Boolean).length +
      "/14 módulos com trechos.\n" +
      records.filter((v) => v.status === "pendente").length +
      " pendentes · " +
      records.filter((v) => v.available === false).length +
      " indisponíveis · " +
      ok.filter((v) => v.avPending).length +
      " com audiovisual pendente.\n" +
      map.map((n, i) => "M" + (i + 1) + " (" + n + ")").join(" · ");
    const parent = $("reports");
    parent.replaceChildren();
    const line = (t) => {
      const p = document.createElement("p");
      p.textContent = t;
      parent.append(p);
    };
    line(
      "Sem trecho nos módulos " +
        map.flatMap((n, i) => (n ? [] : [i + 1])).join(", "),
    );
    line(
      "Competências candidatas ainda sem correspondência editorial · " +
        [
          ...new Set(
            records
              .filter(
                (v) =>
                  v.status === "pendente" &&
                  !ok.some((w) => w.topic === v.topic),
              )
              .map((v) => v.topic),
          ),
        ].join(" · "),
    );
    line(
      "Tentativas anteriores e posteriores à marcação manual de visualização neste navegador. Não há inferência causal.",
    );
    for (const [id, r] of Object.entries(V.data.records)) {
      const rate = (seen) => {
        const a = r.trials.filter((t) => t.watched === seen);
        return a.length
          ? a.filter((t) => t.ok).length + "/" + a.length
          : "sem dados";
      };
      line(
        id +
          " · " +
          (r.feedback || "sem avaliação") +
          (r.problem ? " · falha no player " + r.problem : "") +
          " · antes " +
          rate(false) +
          " · após " +
          rate(true),
      );
    }
    $("history").textContent = history
      .map(
        (h) =>
          h.at +
          " · " +
          h.after.id +
          " · " +
          (h.before?.status || "novo") +
          " → " +
          h.after.status +
          " · " +
          h.after.evidence,
      )
      .join("\n");
  }
  function save(status) {
    const v = { ...records.find((x) => x.id === current), status };
    for (const k of Object.keys({ ...fields, ...proof }))
      v[k] = input(k).value.trim();
    if (
      !V.validId(v.id) ||
      !v.title ||
      !v.topic ||
      !/^([1-9]|1[0-4])$/.test(v.module)
    )
      return info(
        "Preencha ID de 11 caracteres, título, módulo e competência.",
      );
    if (
      (current && current !== v.id) ||
      (!current && records.some((x) => x.id === v.id))
    )
      return info(
        "ID existente ou alteração de ID. Use o registro correto ou substitua por um novo ID.",
      );
    v.module = +v.module;
    v.url = V.link(v.id);
    v.links = v.links.split(/\s+/).filter(Boolean);
    for (const k of ["duration", "answer", "lab"]) {
      if (!v[k]) delete v[k];
      else v[k] = Number(v[k].replace(",", "."));
    }
    v.chapters = $("chapters")
      .value.split("\n")
      .filter((t) => t.trim())
      .map((t) => {
        const [a, b, title] = t.split("|").map((x) => x.trim());
        return {
          start: a ? Number(a) : null,
          end: b ? Number(b) : null,
          title,
        };
      });
    v.flags = V.flags.filter((t, i) => input("f" + i).checked);
    v.scores = V.criteria.map((_, i) =>
      input("s" + i).value === "" ? null : +input("s" + i).value,
    );
    v.avPending = $("av").checked;
    v.available = !$("down").checked;
    v.embed = !$("noEmbed").checked;
    if (
      ["aprovado", "trecho"].includes(status) &&
      (!V.eligible(v) ||
        !v.links.every((c) =>
          /^(m(0[1-9]|1[0-6])b?|[us]\d|lab[0-8]|case\d|clinica|reading)$/.test(
            c,
          ),
        ) ||
        ![v.date, v.reviewed, v.checked].every(
          (d) =>
            /^\d{4}-\d{2}-\d{2}$/.test(d) &&
            Date.parse(d) <= Date.now() + 86400000,
        ) ||
        !["Principal", "Prático", "Complementar"].includes(v.role) ||
        !v.practice)
    )
      return info(
        "Aprovação bloqueada. Confira datas, vínculos, origem, análise, trechos, atividade e nota mínima 80. Nenhum impedimento é permitido.",
      );
    if (replace && !V.eligible(v))
      return info(
        "A referência anterior será preservada até uma substituição aprovada.",
      );
    const next = records
      .filter((x) => x.id !== v.id)
      .map((x) => (x.id === replace ? { ...x, status: "substituído" } : x));
    const changes = [
      ...history,
      {
        at: new Date().toISOString(),
        before: records.find((x) => x.id === (replace || current)),
        after: v,
      },
    ];
    next.unshift(v);
    try {
      localStorage.setItem(key, JSON.stringify({ changes }));
      records = next;
      history = changes;
      $("query").value = "";
      filter(v.id);
      dashboard();
    } catch {
      info("Falha de armazenamento. Nenhuma alteração publicada.");
    }
  }
  try {
    records = (
      await Promise.all(
        ["videoaulas", "triagem-videos"].map(async (n) =>
          (await fetch("/static/" + n + ".json")).json(),
        ),
      )
    ).flat();
    history = JSON.parse(localStorage.getItem(key) || '{"changes":[]}').changes;
    for (const h of history) {
      records = records
        .filter((v) => v.id !== h.after.id)
        .map((v) =>
          v.id === h.before?.id ? { ...v, status: "substituído" } : v,
        );
      records.unshift(h.after);
    }
    filter();
    dashboard();
  } catch {
    info("Não foi possível ler o catálogo ou a revisão local.");
    return;
  }
  $("query").oninput = () => filter();
  pick.onchange = () => {
    replace = null;
    render(records.find((v) => v.id === pick.value));
  };
  $("add").onclick = () => {
    replace = null;
    render();
  };
  $("replace").onclick = () => {
    replace = current;
    const v = records.find((x) => x.id === current);
    if (v)
      render({
        module: v.module,
        topic: v.topic,
        links: v.links,
        practice: v.practice,
      });
  };
  $("verify").onclick = () => {
    const id = input("id").value;
    if (V.validId(id)) window.open(V.link(id), "_blank", "noopener");
    else info("Confira o ID.");
  };
  document
    .querySelectorAll("[data-status]")
    .forEach((b) => (b.onclick = () => save(b.dataset.status)));
  $("export").onclick = () => {
    const a = document.createElement("a");
    a.download = "revisao-videoaulas.json";
    a.href = URL.createObjectURL(
      new Blob(
        [
          JSON.stringify(
            {
              published: records.filter(V.eligible),
              review: records.filter((v) => !V.eligible(v)),
              history,
            },
            null,
            2,
          ),
        ],
        { type: "application/json" },
      ),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
})();
