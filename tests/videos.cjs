const test = require("node:test"),
  a = require("node:assert/strict"),
  V = require("../static/videos"),
  cat = require("../static/videoaulas.json"),
  queue = require("../static/triagem-videos.json");
test("matriz e limiares", () => {
  a.equal(
    V.limits.reduce((x, y) => x + y),
    100,
  );
  a.deepEqual([79, 80, 84, 85, 89, 90, 94, 95, 100].map(V.classify), [
    "Não recomendar",
    "Complementar",
    "Complementar",
    "Muito boa",
    "Muito boa",
    "Altamente recomendada",
    "Altamente recomendada",
    "Excelente",
    "Excelente",
  ]);
  a.equal(
    new Set([...cat, ...queue].map((v) => v.id)).size,
    cat.length + queue.length,
  );
  for (const v of cat) {
    a.ok(V.eligible(v));
    a.equal(v.url, V.link(v.id));
    a.equal(v.status, "trecho");
    a.equal(v.scores[6], null);
  }
  a.ok(queue.every((v) => !V.eligible(v)));
});
test("nenhum impedimento pode ser compensado por nota", () => {
  for (const reason of V.flags)
    a.ok(!V.eligible({ ...cat[0], flags: [reason] }));
  for (const patch of [
    { status: "aprovado" },
    { id: "../../../bad" },
    { available: false },
    { scores: [25, 21, 15, 15, 10, 5, 5, 5] },
    { chapters: [{ start: 0, end: 99999, title: "x" }] },
    { language: "en" },
    { evidence: "" },
  ])
    a.ok(!V.eligible({ ...cat[0], ...patch }));
});
test("histórico, tempo e idioma alteram recomendações", () => {
  const s = { records: {}, minutes: 0 };
  const match = V.rank(cat, "s0", s);
  a.equal(match.length, 2);
  s.records[match[0].id] = { helped: false };
  a.equal(V.rank(cat, "s0", s)[0], match[1]);
  a.equal(V.rank(cat, "s0", { ...s, lang: "en" }).length, 0);
  a.equal(V.rank(cat, "s0", { ...s, minutes: 1 }).length, 0);
});
