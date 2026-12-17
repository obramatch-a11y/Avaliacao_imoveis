const assert=require("node:assert/strict"),test=require("node:test");
const G=require("../static/glossario-estatistica.js");
test("cada termo tem o que é, exemplo com passos, Excel, erro comum e fonte existente",()=>{
  const ids=new Set(G.T.map(t=>t.id));assert.equal(ids.size,G.T.length);
  for(const t of G.T){
    for(const k of ["termo","simples","analogia","importa","exemplo","erro"])assert.ok(t[k]&&t[k].length>20||k==="termo",t.id+" "+k);
    assert.ok(t.passos.length>=3,t.id);assert.ok(t.excel.passos.length>=1,t.id);
    for(const f of t.fontes){assert.ok(G.F[f],t.id+" "+f);assert.match(G.F[f][1],/^https:\/\//)}
    for(const r of t.rel)assert.ok(ids.has(r),t.id+" rel "+r);
  }
});
test("as dez aulas apontam só para termos existentes",()=>{
  assert.equal(G.AULAS.length,10);G.AULAS.flat().forEach(id=>assert.ok(G.porId[id],id));
});
