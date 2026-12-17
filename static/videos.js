"use strict";
const OMVideos = (() => {
  const limits = [25, 20, 15, 15, 10, 5, 5, 5],
    criteria = [
      "Didática",
      "Técnica",
      "Aplicação",
      "Compatibilidade",
      "Exemplos",
      "Atualidade",
      "Audiovisual",
      "Acessibilidade",
    ];
  const flags = [
    "Erro técnico relevante",
    "Incompatibilidade normativa",
    "Enganoso",
    "Título incompatível",
    "Publicidade excessiva",
    "Inacessível",
    "Publicação sem autorização legítima",
  ];
  const validId = (id) => /^[\w-]{11}$/.test(id);
  const classify = (n) =>
    n === null
      ? "Pendente de validação"
      : n >= 95
        ? "Excelente"
        : n >= 90
          ? "Altamente recomendada"
          : n >= 85
            ? "Muito boa"
            : n >= 80
              ? "Complementar"
              : "Não recomendar";
  function score(v) {
    if (
      !Array.isArray(v.scores) ||
      v.scores.length !== 8 ||
      v.scores.some(
        (n, i) =>
          !(i === 6 && n === null && v.avPending && v.status === "trecho") &&
          (!Number.isInteger(n) || n < 0 || n > limits[i]),
      )
    )
      return null;
    return v.scores.reduce((a, b) => a + (b ?? 0), 0);
  }
  function eligible(v) {
    return (
      ["trecho", "aprovado"].includes(v.status) &&
      validId(v.id) &&
      score(v) >= 80 &&
      Array.isArray(v.flags) &&
      !v.flags.length &&
      v.available !== false &&
      v.permission &&
      v.evidence &&
      v.reviewed &&
      v.checked &&
      v.norm &&
      v.before &&
      v.task &&
      v.summary &&
      v.solution &&
      v.teacher &&
      v.language &&
      v.captions &&
      v.channel &&
      v.title &&
      v.topic &&
      v.level &&
      v.date &&
      v.method &&
      v.links?.length &&
      Number.isFinite(v.answer) &&
      Number.isInteger(v.duration) &&
      v.duration > 0 &&
      v.chapters?.length > 0 &&
      v.chapters.every(
        (c) =>
          c.title &&
          Number.isInteger(c.start) &&
          Number.isInteger(c.end) &&
          c.start >= 0 &&
          c.end > c.start &&
          c.end <= v.duration,
      ) &&
      (v.language === "pt-BR" || (v.glossary && v.intro))
    );
  }
  const clock = (t) =>
    Math.floor(t / 60) + ":" + String(t % 60).padStart(2, "0");
  const link = (id) => "https://www.youtube.com/watch?v=" + id;
  const key = "om.videos.1";
  let data = { records: {}, errors: {}, minutes: 0, lang: "", events: [] },
    failed = false,
    cache;
  try {
    if (typeof window !== "undefined") {
      const s = JSON.parse(localStorage.getItem(key));
      if (s?.records && s.errors && Array.isArray(s.events)) data = s;
    }
  } catch {
    failed = true;
  }
  function save() {
    try {
      if (failed) throw Error();
      localStorage.setItem(key, JSON.stringify(data));
    } catch {
      document
        .querySelectorAll(".omv-save")
        .forEach(
          (el) =>
            (el.textContent =
              "Gravação indisponível. Copie suas anotações antes de sair."),
        );
    }
  }
  function log(type, id, extra = {}) {
    data.events.push({ type, id, at: Date.now(), ...extra });
    save();
  }
  function outcome(code, pass) {
    data.errors[code] = pass ? 0 : (data.errors[code] || 0) + 1;
    const record = Object.entries(data.records).find(
      ([, r]) => r.awaiting === code,
    );
    if (record) {
      delete record[1].awaiting;
      record[1].helped = pass;
      log("retorno", record[0], { code, pass });
    }
    save();
    if (!pass && data.errors[code] >= 2)
      document.querySelectorAll(".omv").forEach((el) => {
        if (el.dataset.code === code)
          el.querySelector("summary").textContent =
            "Aprenda também em vídeo · reforço sugerido após duas tentativas";
      });
  }
  function rank(rows, code, s = data) {
    const filtered = rows.filter(
      (v) =>
        eligible(v) &&
        (!code || v.links.includes(code)) &&
        (!s.lang || v.language === s.lang) &&
        (!s.minutes ||
          v.chapters[0].end - v.chapters[0].start <= s.minutes * 60),
    );
    const priority = (v) =>
      (s.records[v.id]?.helped === false ? -200 : 0) +
      (s.records[v.id]?.watched ? -100 : 0) +
      (v.language === "pt-BR" ? 2 : 0) +
      score(v);
    return filtered.sort((a, b) => priority(b) - priority(a));
  }
  function el(p, tag, text, cls) {
    const n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    p.append(n);
    return n;
  }
  function button(p, t, fn) {
    const b = el(p, "button", t);
    b.type = "button";
    b.onclick = fn;
    return b;
  }
  function field(p, t, tag = "input", value = "") {
    const label = el(p, "label", t),
      n = el(label, tag);
    n.value = value;
    return n;
  }
  function external(p, text, url) {
    const a = el(p, "a", text);
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.href = url;
    return a;
  }
  function catalog() {
    return (cache ??= fetch("/static/videoaulas.json")
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .catch((e) => {
        cache = null;
        throw e;
      }));
  }
  function showPractice(v) {
    const local = ["practice", "reading", "statsLab", "oficinaCub"].includes(
      v.practice,
    );
    const target =
      "/static/estudo.html" +
      (Number.isInteger(v.lab) ? "?oficina=" + v.lab : "") +
      "#" +
      (local
        ? v.practice
        : ["norma", "clinica", "escritorio", "grau", "intervalos"].includes(
              v.practice,
            )
          ? v.practice
          : "formacao");
    if (local && document.getElementById(v.practice)) {
      document.getElementById(v.practice).scrollIntoView();
      return;
    }
    window.open(target, "_blank", "noopener");
  }
  let pendingAPI;
  function playerAPI() {
    if (window.YT?.Player) return Promise.resolve(window.YT);
    if (pendingAPI) return pendingAPI;
    pendingAPI = new Promise((resolve, reject) => {
      const previous = window.onYouTubeIframeAPIReady;
      const script = document.createElement("script");
      const timer = setTimeout(
        () => reject(new Error("API indisponível")),
        12000,
      );
      window.onYouTubeIframeAPIReady = () => {
        clearTimeout(timer);
        resolve(window.YT);
        if (typeof previous === "function") previous();
      };
      script.src = "https://www.youtube.com/iframe_api";
      script.onerror = () => {
        clearTimeout(timer);
        reject(new Error("API indisponível"));
      };
      document.head.append(script);
    }).catch((err) => {
      pendingAPI = null;
      throw err;
    });
    return pendingAPI;
  }
  function card(parent, v, code, other) {
    const r = (data.records[v.id] ??= { notes: [], trials: [] });
    const panel = el(parent, "div", null, "omv-card");
    el(
      panel,
      "small",
      "M" +
        String(v.module).padStart(2, "0") +
        " · " +
        v.role +
        " · " +
        v.level +
        " · " +
        v.language,
    );
    el(panel, "h3", v.title);
    el(
      panel,
      "p",
      v.teacher +
        " · " +
        v.channel +
        " · " +
        clock(v.duration) +
        " · publicado em " +
        v.date,
    );
    el(
      panel,
      "p",
      v.captions + ". Conferência documental em " + v.checked + ".",
    );
    el(
      panel,
      "strong",
      classify(score(v)) +
        " · " +
        score(v) +
        "/100 " +
        (v.status === "trecho" ? "para o trecho" : "para a aula"),
    );
    if (v.avPending)
      el(
        panel,
        "small",
        "Pontuação mínima documentada. Som e imagem sem avaliação. Aula integral pendente.",
      );
    el(panel, "p", v.evidence);
    el(panel, "h4", "Antes · " + v.topic);
    el(
      panel,
      "p",
      v.intro ||
        "Ao final, explique " +
          v.topic.toLowerCase() +
          " e aplique ao caso abaixo.",
    );
    el(
      panel,
      "p",
      "Antes de assistir, identifique no exercício a unidade, a fonte e o que já foi medido. " +
        v.task,
    );
    el(panel, "p", v.norm);
    el(panel, "strong", v.before);
    if (v.glossary) el(panel, "p", v.glossary);
    const slot = el(panel, "div"),
      status = el(
        panel,
        "p",
        "O YouTube só será contatado após sua escolha. Se o player falhar, prossiga para o exercício.",
      );
    status.setAttribute("role", "status");
    const actions = el(panel, "div", null, "omv-actions");
    let controller = null;
    function play(c) {
      controller = null;
      if (v.embed === false) {
        status.textContent =
          "Incorporação desativada. Use o link externo ou pratique.";
        return;
      }
      slot.replaceChildren();
      const f = el(slot, "iframe");
      f.title = v.title;
      f.allowFullscreen = true;
      f.referrerPolicy = "strict-origin-when-cross-origin";
      f.src =
        "https://www.youtube-nocookie.com/embed/" +
        v.id +
        "?autoplay=0&playsinline=1&cc_load_policy=1&enablejsapi=1&origin=" +
        encodeURIComponent(location.origin) +
        (c ? "&start=" + c.start + "&end=" + c.end : "");
      playerAPI()
        .then((YT) => {
          if (!f.isConnected) return;
          controller = new YT.Player(f, {
            events: {
              onError: (event) => {
                if (!slot.querySelector("iframe")) return;
                r.problem = event.data;
                status.textContent =
                  "Player indisponível (código " +
                  event.data +
                  "). Abra no YouTube ou continue com o exercício. A ocorrência ficou registrada neste navegador.";
                if (other) button(slot, "Consultar outra explicação", other);
                log("falha", v.id, { error: event.data });
              },
            },
          });
        })
        .catch(() => {
          if (f.isConnected)
            status.textContent =
              "Controles adicionais indisponíveis. Use o player ou o link externo e anote o tempo manualmente.";
        });
      f.onerror = () => {
        status.textContent =
          "Falha ao carregar. Abra no YouTube ou continue com a prática.";
        log("falha", v.id);
      };
      status.textContent =
        "Pressione reproduzir no player. Se estiver indisponível, use o link externo ou siga para a prática.";
      button(slot, "Fechar player", () => slot.replaceChildren());
      log("abertura", v.id, { code, start: c?.start ?? 0 });
    }
    if (v.embed !== false) {
      for (const c of v.chapters)
        button(
          actions,
          "Assistir trecho recomendado · " +
            clock(c.start) +
            "–" +
            clock(c.end) +
            " · " +
            c.title,
          () => play(c),
        );
      button(actions, "Assistir agora · aula completa", () => play());
    }
    external(actions, "Abrir no YouTube", link(v.id));
    button(actions, "Ver miniatura oficial", () => {
      slot.replaceChildren();
      const img = el(slot, "img");
      img.alt = v.title;
      img.src = "https://i.ytimg.com/vi/" + v.id + "/hqdefault.jpg";
    });
    for (const [k, t, alt] of [
      ["saved", "Salvar para depois", "Remover dos salvos"],
      ["watched", "Já assisti", "Desmarcar como assistido"],
    ]) {
      const b = button(actions, r[k] ? alt : t, () => {
        r[k] = !r[k];
        b.textContent = r[k] ? alt : t;
        b.setAttribute("aria-pressed", r[k]);
        if (k === "watched") {
          if (r[k]) r.awaiting = code;
          else delete r.awaiting;
        }
        log(k, v.id, { value: r[k], code });
      });
      b.setAttribute("aria-pressed", !!r[k]);
    }
    if (other) button(actions, "Ver outra explicação", other);
    el(panel, "h4", "Durante · pause e registre");
    el(
      panel,
      "p",
      "Ao final do trecho, explique em uma frase qual hipótese precisa ser verificada no imóvel.",
    );
    const time = field(
      panel,
      "Tempo indicado pelo player (min:seg)",
      "input",
      clock(v.chapters[0].start),
    );
    button(panel, "Usar tempo atual", () => {
      const position =
        slot.querySelector("iframe") && controller?.getCurrentTime?.();
      if (!Number.isFinite(position)) {
        status.textContent =
          "Sem posição disponível. Digite o tempo mostrado no vídeo.";
        return;
      }
      time.value = clock(Math.floor(position));
    });
    const note = field(
      panel,
      "Anotação local · use apenas dados fictícios",
      "textarea",
      r.draft || "",
    );
    note.oninput = () => {
      r.draft = note.value;
      save();
    };
    const notes = el(panel, "div");
    function list() {
      notes.replaceChildren();
      for (const n of r.notes) {
        external(notes, clock(n.t), link(v.id) + "&t=" + n.t + "s");
        el(notes, "p", n.text);
      }
    }
    list();
    button(panel, "Vincular anotação ao tempo", () => {
      const m = /^(\d+):([0-5]\d)$/.exec(time.value),
        t = m && Number(m[1]) * 60 + Number(m[2]);
      if (!m || t >= v.duration || !note.value.trim()) {
        status.textContent = "Informe um tempo dentro da aula e uma anotação.";
        status.scrollIntoView({ block: "nearest" });
        return;
      }
      r.notes.push({ t, text: note.value.trim() });
      note.value = r.draft = "";
      save();
      list();
    });
    const help = el(panel, "details");
    el(help, "summary", "Tirar dúvidas · rever conceito");
    el(help, "p", v.summary);
    el(help, "p", v.norm);
    el(panel, "h4", "Depois · aplicar ao laudo");
    el(panel, "p", v.summary);
    const reason = field(
      panel,
      "Sua interpretação, evidência e limitação · revisão humana",
      "textarea",
      r.reason || "",
    );
    reason.oninput = () => {
      r.reason = reason.value;
      save();
    };
    const num = field(panel, v.task);
    num.className = "omv-numeric";
    num.inputMode = "decimal";
    const result = el(
      panel,
      "p",
      r.trials.length
        ? "Última tentativa · " + (r.trials.at(-1).ok ? "correta" : "revisar")
        : "",
    );
    result.setAttribute("role", "status");
    button(panel, "Corrigir exercício", () => {
      const input = num.value.trim().replace(",", ".");
      if (!/^[+-]?\d+(\.\d+)?$/.test(input) || !Number.isFinite(+input)) {
        result.textContent = "Informe um número sem separador de milhar.";
        return;
      }
      const ok = Math.abs(+input - v.answer) < 0.005;
      r.trials.push({
        at: Date.now(),
        ok,
        value: +input,
        watched: !!r.watched,
      });
      if (r.watched) r.helped = ok;
      log("exercício", v.id, { ok, watched: !!r.watched, code });
      result.textContent =
        (ok ? "Cálculo correto. " : "Revise o cálculo. ") +
        v.solution +
        " Referência " +
        v.answer +
        ". Esta prática não altera a nota do curso.";
    });
    if (v.transfer) {
      const follow = el(panel, "details");
      el(follow, "summary", "Tentar outro caso sem ajuda");
      const a = field(follow, v.transfer[0]);
      a.inputMode = "decimal";
      const msg = el(follow, "p");
      msg.setAttribute("role", "status");
      button(follow, "Conferir novo caso", () => {
        const raw = a.value.trim().replace(",", ".");
        if (!/^[+-]?\d+(\.\d+)?$/.test(raw) || !Number.isFinite(+raw)) {
          msg.textContent = "Informe um número.";
          return;
        }
        const ok = Math.abs(+raw - v.transfer[1]) < 0.005;
        r.trials.push({
          at: Date.now(),
          ok,
          transfer: true,
          value: +raw,
          watched: !!r.watched,
        });
        if (r.watched) r.helped = ok;
        log("transferência", v.id, { ok, code });
        msg.textContent =
          (ok ? "Acertou. " : "Compare com o cálculo. ") +
          v.transfer[2] +
          " Redija uma limitação da conclusão.";
      });
    }
    button(panel, "Praticar este assunto", () => showPractice(v));
    const feedback = el(panel, "details");
    el(feedback, "summary", "Avaliar ou reportar problema");
    const type = field(feedback, "Avaliação local", "select");
    for (const t of [
      "Ajudou",
      "Não ajudou",
      "Indisponível",
      "Erro técnico",
      "Legenda incorreta",
      "Conteúdo desatualizado",
    ])
      type.add(new Option(t, t));
    button(feedback, "Registrar avaliação", () => {
      r.feedback = type.value;
      r.helped = type.selectedIndex === 0;
      log("avaliação", v.id, { value: type.value });
      el(
        feedback,
        "p",
        "Registro local salvo para a curadoria deste navegador. Nenhum dado foi enviado.",
      );
    });
    el(
      panel,
      "small",
      "Anotações armazenadas sem cifra neste navegador, separadas do caderno do Professor.",
      "omv-save",
    );
  }
  function mount(parent, code, library = false) {
    if (!parent) return;
    const box = el(parent, "details", null, "omv");
    box.dataset.code = code;
    el(
      box,
      "summary",
      library
        ? "Biblioteca de videoaulas · todos os trechos"
        : "Aprenda também em vídeo" +
            (data.errors[code] >= 2 ? " · reforço sugerido" : ""),
    );
    box.ontoggle = async () => {
      if (!box.open) {
        box
          .querySelectorAll("iframe")
          .forEach((f) => f.parentElement.replaceChildren());
        return;
      }
      if (box.querySelector(".omv-body")) return;
      const body = el(box, "div", "Consultando catálogo local…", "omv-body");
      try {
        const rows = await catalog();
        body.replaceChildren();
        const group = el(body, "div", null, "omv-actions");
        const lang = field(group, "Idioma", "select");
        for (const [value, label] of [
          ["", "Todos"],
          ["pt-BR", "Português"],
          ["en", "Inglês"],
        ])
          lang.add(new Option(label, value));
        lang.value = data.lang;
        const duration = field(group, "Tempo para o trecho", "select");
        for (const n of [0, 1, 2, 5, 10])
          duration.add(new Option(n ? n + " min" : "Livre", n));
        duration.value = data.minutes;
        const filter = field(group, "Exibir", "select");
        for (const t of [
          "Disponíveis",
          "Salvos",
          "Assistidos",
          "Ainda não assisti",
        ])
          filter.add(new Option(t));
        const content = el(body, "div");
        function redraw() {
          content.replaceChildren();
          const matches = rank(rows, library ? null : code).filter((v) => {
            const r = data.records[v.id];
            return [true, r?.saved, r?.watched, !r?.watched][
              filter.selectedIndex
            ];
          });
          if (
            rows.some(
              (v) =>
                (library || v.links?.includes(code)) && v.available === false,
            )
          )
            el(
              content,
              "p",
              "Há vídeo indisponível em revisão. Continue com o material autoral.",
            );
          const choices = library
            ? matches
            : matches
                .filter(
                  (v) =>
                    data.records[v.id]?.helped !== false &&
                    !data.records[v.id]?.problem,
                )
                .slice(0, 3);
          if (!library && data.errors[code] >= 2 && choices.length)
            el(
              content,
              "p",
              "Dificuldade recorrente nesta atividade. Revise " +
                choices[0].topic +
                " e tente o segundo caso. A recomendação considera o histórico desta aula, sem inferir a causa do erro.",
            );
          if (!choices.length) {
            el(
              content,
              "p",
              "Sem recomendação verificada para esta seleção. Continue com o exemplo e a prática da aula.",
            );
            if (!library)
              external(
                content,
                "Consultar biblioteca de trechos",
                "/static/estudo.html#videos",
              );
            return;
          }
          let i = 0;
          const picker = field(content, "Assunto e trecho", "select");
          choices.forEach((v, k) =>
            picker.add(new Option(v.topic + " · " + v.channel, k)),
          );
          const holder = el(content, "div");
          function load() {
            holder.replaceChildren();
            i = picker.selectedIndex;
            card(
              holder,
              choices[i],
              code,
              choices.length > 1
                ? () => {
                    picker.selectedIndex = (i + 1) % choices.length;
                    load();
                  }
                : null,
            );
          }
          picker.onchange = load;
          load();
        }
        lang.onchange =
          duration.onchange =
          filter.onchange =
            () => {
              data.lang = lang.value;
              data.minutes = +duration.value;
              save();
              redraw();
            };
        redraw();
      } catch {
        body.textContent =
          "Catálogo indisponível. O conteúdo e os exercícios continuam disponíveis.";
        button(body, "Tentar novamente", () => {
          body.remove();
          box.open = false;
          box.open = true;
        });
      }
    };
    return box;
  }
  return {
    score,
    eligible,
    rank,
    criteria,
    limits,
    flags,
    classify,
    validId,
    clock,
    link,
    mount,
    outcome,
    data,
  };
})();
if (typeof module !== "undefined") module.exports = OMVideos;
else window.OMVideos = OMVideos;
