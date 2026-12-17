const assert=require("node:assert/strict"),test=require("node:test");
const N=require("../static/normas-etica.js"),C=require("../static/curriculo.js");
test("seis aulas de AV02 com exercício e conferência declarada",()=>{
  assert.equal(N.lessons.length,6);
  N.lessons.forEach((l,i)=>{
    assert.equal(l.id,"n"+i);assert.ok(l.text.length>=2&&l.conferido&&l.why);
    assert.equal(l.options.length,3);assert.ok(l.right>=0&&l.right<3);
    assert.equal(N.grade(i,l.right).ok,true);assert.equal(N.grade(i,(l.right+1)%3).ok,false);
  });
});
test("só cita as referências conferidas, sem artigo inventado",()=>{
  const tudo=JSON.stringify(N.lessons);
  const leis=[...tudo.matchAll(/Lei\s+(\d[\d.]*\/\d{4})/g)].map(m=>m[1]);
  for(const n of leis)assert.ok(["5.194/1966","6.496/1977"].includes(n),n);
  const res=[...tudo.matchAll(/Resolução\s+Confea\s+(\d[\d.]*\/\d{4})/g)].map(m=>m[1]);
  for(const n of res)assert.equal(n,"1.002/2002");
  assert.ok(!/Art\.\s*\d+[ºo]?\s*(do|da)\s*C[óo]digo/i.test(tudo),"não numerar artigos do código sem conferência");
  assert.match(tudo,/Revisão|revisão/);
});
test("não reproduz normas nem afirma conformidade",()=>{
  const tudo=N.lessons.map(l=>l.text.join(" ")).join(" ");
  assert.ok(!/certifica(do)? conformidade|garante conformidade|atende integralmente/i.test(tudo.replace(/não (declara|certifica)[^.]*\./gi,"")));
  assert.match(tudo,/não substitui|não comprova|não os cobre|não declara/);
});
test("AV02 passa a ter aulas próprias e progresso por exercício correto",()=>{
  const ids=C.doModulo("AV02");
  for(let i=0;i<6;i++)assert.ok(ids.includes("n"+i));
  assert.ok(ids.includes("c0"));
  const nada=C.progresso({}).find(m=>m.id==="AV02");assert.equal(nada.aprovadas,0);
  const meio=C.progresso({normas:{result:{0:true,1:false,2:true}}}).find(m=>m.id==="AV02");
  assert.equal(meio.aprovadas,2);assert.equal(meio.tentadas,3);
  const total=C.progresso({normas:{result:{0:true,1:true,2:true,3:true,4:true,5:true}}}).find(m=>m.id==="AV02");
  assert.equal(total.aprovadas,6);
});
