// Recebe registros produzidos por app.sinapi_caixa.extract para PE, novembro/2026, CSD.
const find = require("../static/correspondencia.js");
const refs = JSON.parse(require("fs").readFileSync(process.argv[2])).map(
  ([code, desc, unit, group, price]) => ({ code, desc, unit, group, price }),
);
const cases = [
  [
    "pintura latex acrilica economica manual paredes duas demãos",
    "M2",
    "104641",
  ],
  ["limpeza piso porcelanato pano umido", "M2", "99803"],
  [
    "conc. FCK 25 MPa areia média seixo rolado preparo mecânico",
    "M3",
    "102482",
  ],
  ["alv. de blocos ceramicos furados horizontal 11,5x14x24 cm", "M2", "103354"],
  ["escavaçao manual vala", "M3", "93358"],
  ["piso podotatil alerta direcional concreto sobre argamassa", "M2", "104658"],
];
const result = cases.map(([desc, unit, expected]) => {
  const top = find({ desc, unit }, refs);
  return {
    desc,
    unit,
    expected,
    position: top.findIndex((x) => x.code === expected) + 1 || null,
    first: top[0]?.code,
    confirmable: top.some((x) => x.ok),
  };
});
console.log(JSON.stringify(result, null, 2));
