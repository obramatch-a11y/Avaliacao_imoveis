// Busca local. Cada lote de referências corresponde a uma fotografia imutável.
(() => {
  "use strict";
  const indexes = new WeakMap();
  const norm = (x) =>
    String(x ?? "")
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ");
  const unit = (x) =>
    norm(x)
      .replace(/^m\s*(quadrados?|quad\.?)$/, "m2")
      .replace(/^m\s*(cubicos?|cub\.?)$/, "m3")
      .replace(/^(unidades?|und|un\.)$/, "un");
  const aliases = new Map(
    Object.entries({
      pint: "pintura",
      acr: "acrilica",
      acrilico: "acrilica",
      conc: "concreto",
      concr: "concreto",
      alv: "alvenaria",
      ceram: "ceramica",
      ceramico: "ceramica",
      blocos: "bloco",
      assent: "assentamento",
      porcel: "porcelanato",
      paredes: "parede",
      pisos: "piso",
      esp: "espessura",
      int: "interno",
      ext: "externo",
      arg: "argamassa",
      tubos: "tubo",
      telhas: "telha",
      fachadas: "fachada",
      demao: "demaos",
      remover: "remocao", removendo: "remocao", demolir: "demolicao",
      desmontar: "desmontagem", substituir: "substituicao", limpar: "limpeza",
      interna: "interno", internas: "interno", internos: "interno",
      externa: "externo", externas: "externo", externos: "externo",
      forros: "forro", portas: "porta", janelas: "janela",
      vaso: "bacia",
    }),
  );
  const stop = new Set(
    "a o ao as os de da do das dos e em na no nas nos para por com uma um ou p".split(
      " ",
    ),
  );
  function parse(text) {
    const raw = norm(text)
      .replace(/(\d),(?=\d)/g, "$1.")
      .replace(/×/g, "x");
    const tokens = (
      raw
        .replace(/\baf_?\d{2}\/\d{4}(?:_[a-z]+)?\b/g, "")
        .match(/\d+(?:\.\d+)?|[a-z]+/g) || []
    )
      .filter((t) => !stop.has(t))
      .map((x) => /^\d+\.\d+$/.test(x)
        ? x.replace(/0+$/, "").replace(/\.$/, "")
        : aliases.get(x) || x);
    const words = new Set(tokens);
    if (
      words.has("reboco") ||
      words.has("emboco") ||
      (words.has("massa") && words.has("unica"))
    )
      words.add("@argamassamento");
    if (words.has("tijolo") || words.has("bloco")) words.add("@vedacao");
    return {
      raw,
      words,
      specs: tokens
        .filter(
          (t) =>
            /^\d/.test(t) ||
            /^(mg|kg|cm|mm|mpa|kpa|m|pol|kv|v|w|bar|l|x|fck)$/.test(t),
        )
        .join(" "),
    };
  }
  function trigrams(t) {
    const out = new Set();
    for (let i = 0; i + 2 < t.length; i++) out.add(t.slice(i, i + 3));
    return out;
  }
  function add(map, key, value) {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  }
  function index(refs) {
    const saved = indexes.get(refs);
    if (saved && saved.docs.length === refs.length) return saved;
    const byCode = new Map(),
      byWord = new Map(),
      byGram = new Map(),
      exact = new Map();
    const docs = refs.map((r, i) => {
      const doc = parse(r.desc);
      if (r.code) add(byCode, String(r.code), i);
      add(exact, doc.raw, i);
      for (const t of doc.words) {
        if (!byWord.has(t) && /^[a-z]{5,40}$/.test(t))
          for (const gram of trigrams(t)) add(byGram, gram, t);
        add(byWord, t, i);
      }
      return doc;
    });
    const weight = (t) =>
      (t.startsWith("@") ? 0.55 : 1) *
      (1 + Math.log((1 + docs.length) / (1 + (byWord.get(t)?.length || 0))));
    function length(words) {
      let sq = 0;
      for (const w of words) sq += weight(w) ** 2;
      return Math.sqrt(sq) || 1;
    }
    for (const doc of docs) doc.len = length(doc.words);
    const built = { docs, byCode, byWord, byGram, exact, weight, length };
    indexes.set(refs, built);
    return built;
  }
  function fuzzy(word, byGram) {
    if (!/^[a-z]{5,40}$/.test(word)) return [];
    const grams = trigrams(word),
      overlap = new Map();
    for (const g of grams)
      for (const v of byGram.get(g) || [])
        if (Math.abs(word.length - v.length) <= 2)
          overlap.set(v, (overlap.get(v) || 0) + 1);
    return [...overlap]
      .map(([v, hits]) => [v, (2 * hits) / (grams.size + trigrams(v).size)])
      .filter(([, s]) => s >= 0.45)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3);
  }
  const ACOES = ["limpeza", "remocao", "demolicao", "retirada", "recolocacao", "reinstalacao", "manutencao", "reparo",
    "recuperacao", "desmontagem", "lavagem", "raspagem", "regularizacao", "substituicao"];
  // Aprendizado por confirmação humana: descrição normalizada + unidade -> código que o usuário confirmou.
  const chaveAprendida = (desc, un) => parse(desc).raw + "|" + unit(un);
  function corresponder(item, refs, limite = 5, opcoes = {}) {
    if (!item?.desc?.trim() || !Array.isArray(refs) || !refs.length) return [];
    const aprendido = opcoes.aprendidos?.[chaveAprendida(item.desc, item.unit)];
    const uso = opcoes.uso || null;
    // Rótulos de projeto (JA-06, PM1, PV1) e "conforme projeto de esquadrias" não descrevem o serviço.
    const pedido = String(item.desc)
      .replace(/(^|[\s(\-–])(?:JA|PA|PM|PV|PJ|JM|PT|J|P)-?\d{1,2}(?=\s*[-–,;)]|\s*$)/g, " ")
      .replace(/\bconforme\s+projeto(\s+de\s+\w+)?/gi, " ");
    const q = parse(pedido),
      ix = index(refs),
      dot = new Map(),
      qLength = ix.length(q.words);
    const codes = item.code ? ix.byCode.get(String(item.code)) || [] : null;
    if (codes && !codes.length) return [];
    const codeSet = codes && new Set(codes);
    for (const i of codes || ix.exact.get(q.raw) || []) dot.set(i, 0);
    const learnedIx = new Set(aprendido && !codes ? ix.byCode.get(String(aprendido)) || [] : []);
    for (const i of learnedIx) if (!dot.has(i)) dot.set(i, 0);
    for (const word of q.words) {
      const candidates = ix.byWord.has(word)
        ? [[word, 1]]
        : fuzzy(word, ix.byGram);
      for (const [token, strength] of candidates) {
        const contribution = ix.weight(word) * ix.weight(token) * strength;
        for (const i of ix.byWord.get(token) || []) {
          if (codeSet && !codeSet.has(i)) continue;
          if (
            !codeSet &&
            !dot.has(i) &&
            (/^\d/.test(word) ||
              /^(x|m|cm|mm|mpa|kg|sem|para|interno|externo)$/.test(word))
          )
            continue;
          dot.set(i, (dot.get(i) || 0) + contribution);
        }
      }
    }
    const scored = [];
    for (const [i, d] of dot) {
      const r = refs[i],
        doc = ix.docs[i],
        same = doc.raw === q.raw;
      let score = same ? 1 : Math.min(0.999, d / (qLength * doc.len));
      const badUnit = !unit(r.unit) || unit(r.unit) !== unit(item.unit),
        badSpecs = q.specs !== doc.specs;
      const opposite = [["interno","externo"],["manual","mecanizada"],["fria","quente"]]
        .some(([a,b])=>q.words.has(a)!==q.words.has(b) && doc.words.has(a)!==doc.words.has(b) && q.words.has(a)!==doc.words.has(a));
      const differentAction = ACOES.some(a=>q.words.has(a)!==doc.words.has(a));
      // Na composição horária de equipamento, manutenção pode ser parcela do custo da máquina.
      const hourly = unit(r.unit)==="h" && doc.words.has("manutencao") && !q.words.has("manutencao")
        && /equipamento/i.test(r.group || "") && !ACOES.some(a=>q.words.has(a));
      if (opposite || (differentAction && !hourly)) score *= 0.45;
      if (badUnit) score *= 0.4;
      // Ação diferente da pedida (limpeza, remoção, demolição...) é outro serviço.
      for (const a of ACOES) if (doc.words.has(a) && !q.words.has(a)) { score *= 0.7; break; }
      if (badSpecs) {
        // Pedido curto traz só parte das especificações: tudo o que ele informa constar na referência pesa menos
        // do que informar algo que a referência não tem. Divergência de número continua pesando forte.
        const qs = q.specs ? q.specs.split(" ") : [],
          ds = new Set(doc.specs ? doc.specs.split(" ") : []);
        const missing = qs.filter((t) => !ds.has(t)).length;
        // Referência genérica (sem nenhum número) serve a várias medidas: a dimensão da peça pesa pouco.
        const missingNumber = qs.some(t => /^\d/.test(t) && !ds.has(t));
        score *= qs.length && !missing ? 0.9 : missingNumber ? 0.55 : 0.85;
      }
      const validPrice = Number.isFinite(r.price) && r.price > 0;
      const retired =
        norm(r.status) && !["ativo", "ativa"].includes(norm(r.status));
      const duplicate = ix.byCode.get(String(r.code))?.length !== 1;
      let reason = badUnit
        ? "Unidade incompatível"
        : retired
          ? "Verificar situação: " + r.status
          : !validPrice
            ? "Preço indisponível"
            : duplicate
              ? "Código ausente ou duplicado"
              : opposite ? "Ambiente ou execução incompatível"
              : differentAction ? "Conferir ação do serviço solicitado"
              : badSpecs
                ? "Especificações divergentes ou ausentes · " +
                  (q.specs || "não informadas") +
                  " / " +
                  (doc.specs || "não informadas")
                : null;
      if (!reason && same) {
        if (
          doc.words.has("alvenaria") &&
          doc.words.has("bloco") &&
          !/\d/.test(q.specs)
        )
          reason = "Esclarecer dimensões e espessura do bloco";
        if (
          doc.words.has("concreto") &&
          doc.words.has("fck") &&
          !/\d/.test(q.specs)
        )
          reason = "Esclarecer resistência do concreto";
      }
      const reviewable = !same && !reason;
      const ok = same && !reason;
      if (!same && !reason) {
        const extra = [...doc.words]
          .filter((t) => !q.words.has(t) && !t.startsWith("@"))
          .slice(0, 5);
        const omitted = [...q.words]
          .filter((t) => !doc.words.has(t) && !t.startsWith("@"))
          .slice(0, 5);
        reason =
          "Conferir escopo" +
          (extra.length ? " · só na referência: " + extra.join(", ") : "") +
          (omitted.length ? " · só no pedido: " + omitted.join(", ") : "");
      }
      const learned = learnedIx.has(i) && (reviewable || ok);
      const hint = learned
        ? "Você já confirmou este código para esta descrição · conferir escopo"
        : ok ? "Descrição coincidente · confirmar escopo" : reason;
      // Uso em licitações (PNCP) só desempata: no máximo alguns por cento.
      const n = Math.min(100, Math.max(0, Number(uso?.[r.code]) || 0));
      const rank = (learned ? 2 : score) * (retired || !validPrice ? 0.75 : 1) * (1 + 0.02 * Math.log1p(n));
      scored.push({
        i,
        learned,
        rank,
        score,
        ok,
        reviewable,
        reason:
          (codes ? "Código localizado · " : "") +
          "similaridade de busca " +
          Math.floor(score * 100) +
          "% · " +
          hint,
      });
    }
    return scored
      .sort(
        (a, b) =>
          Number(b.learned) - Number(a.learned) ||
          Number(b.ok) - Number(a.ok) || b.rank - a.rank || a.i - b.i,
      )
      .slice(0, limite)
      .map(({ i, score, reason, ok, reviewable }) => ({
        ...refs[i],
        score,
        reason,
        ok,
        reviewable,
      }));
  }
  // Desambiguação (P03): o pedido curto costuma servir a várias composições que diferem por um detalhe que ele não
  // traz. Em vez de adivinhar, mostra ao usuário os termos que SEPARAM os candidatos (presentes em uns e não em
  // outros) para ele dizer qual vale para o serviço dele. Escolher um termo refaz a busca com o termo acrescentado.
  // palavras que não ajudam o usuário a escolher (unidades, conectivos, termos de forma)
  const GENERICOS = new Set("mm cm m m2 m3 kg un h va tipo sem com inclusive incluso local instalado instalada conforme fornecimento instalacao execucao exceto".split(" "));
  function termosQueSeparam(item, refs, { candidatos = 10, max = 6 } = {}) {
    const top = corresponder(item, refs, candidatos);
    if (top.length < 2) return [];
    const q = parse(item.desc).words;
    const conj = top.map((r) => new Set([...parse(r.desc).words].filter((t) => !t.startsWith("@") && !q.has(t))));
    const conta = new Map();
    conj.forEach((ws, k) => ws.forEach((t) => conta.set(t, (conta.get(t) || []).concat(k))));
    const n = top.length;
    return [...conta]
      .filter(([t, ks]) => ks.length < n && t.length > 1 && !/^\d/.test(t) && !GENERICOS.has(t))
      // melhor termo: divide o grupo perto da metade e aparece cedo na lista (candidatos mais prováveis)
      .map(([t, ks]) => ({ termo: t, candidatos: ks.map((k) => top[k].code), peso: Math.min(ks.length, n - ks.length) + (ks[0] === 0 ? 0.5 : 0) - ks[0] * 0.01 }))
      .sort((a, b) => b.peso - a.peso || a.termo.localeCompare(b.termo))
      .slice(0, max)
      .map(({ termo, candidatos }) => ({ termo, candidatos }));
  }
  function refinar(item, refs, termo) {
    return corresponder({ ...item, desc: item.desc + " " + termo }, refs);
  }
  if (typeof window !== "undefined") Object.assign(window, { termosQueSeparam, refinarBusca: refinar });

  if (typeof module !== "undefined" && module.exports) {
    module.exports = corresponder;
    module.exports.corresponder = corresponder;
    module.exports.termosQueSeparam = termosQueSeparam;
    module.exports.refinar = refinar;
    module.exports.chaveAprendida = chaveAprendida;
  } else {
    window.corresponder = corresponder;
    window.corresponderChave = chaveAprendida;
  }
})();
