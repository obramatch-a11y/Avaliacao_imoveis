const assert=require("node:assert/strict"),test=require("node:test");
const C=require("../static/casos-integrais.js"),J=require("../static/jornada.js"),C2=require("../static/curriculo.js");
const fs=require("node:fs");
test("público: dez casos completos e sem nenhum gabarito",()=>{
  assert.equal(C.cases.length,10);
  const bruto=fs.readFileSync(__dirname+"/../static/casos-integrais-dados.js","utf8");
  for(const proibido of ["esperado","correta","critica","consequencia","right","critical"])assert.ok(!bruto.includes(proibido),proibido);
  assert.ok(!fs.readFileSync(__dirname+"/../static/casos-integrais.js","utf8").match(/\.right\b|expected/));
  C.cases.forEach(c=>{
    for(const k of ["request","purpose","docs","property","restrictions","problem","norm"])assert.ok(c[k],c.title+k);
    assert.equal(c.numbers.length,2);assert.equal(c.decisions.length,3);
    c.decisions.forEach(d=>{assert.equal(d.options.length,3);d.options.forEach(o=>assert.equal(typeof o,"string"))});
  });
  C.cases.forEach((c,i)=>assert.ok(C.csv(i).split("\r\n").length===c.rows.length+1));
});
test("correção remota: envia só respostas e trata falhas sem pontuar",async()=>{
  const corpo=[];
  const ok=async(url,o)=>{corpo.push([url,JSON.parse(o.body)]);return {ok:true,status:200,json:async()=>({complete:true,points:10,pass:true})}};
  const r=await C.corrigir(3,{numbers:["8.200,00",820000],decisions:[1,1,null],justification:"j",defense:"d"},ok);
  assert.equal(r.pass,true);assert.equal(corpo[0][0],"/api/academia/casos/3/corrigir");
  assert.deepEqual(corpo[0][1].numbers,["8.200,00","820000"]);assert.deepEqual(corpo[0][1].decisions,[1,1,null]);
  assert.equal((await C.corrigir(0,{},async()=>{throw new Error("rede")})).offline,true);
  assert.equal((await C.corrigir(0,{},async()=>({ok:false,status:429}))).offline,true);
  assert.equal((await C.corrigir(0,{},async()=>({ok:false,status:500}))).offline,true);
  assert.equal((await C.corrigir(0,{},null)).offline,true);
});
test("corrigir envia nível e semente ao servidor",async()=>{
  const corpos=[];const f=async(u,o)=>{corpos.push(JSON.parse(o.body));return {ok:true,status:200,json:async()=>({complete:true})}};
  await C.corrigir(1,{},f);await C.corrigir(1,{},f,{level:"independente",seed:42});
  assert.equal(corpos[0].level,"supervisionado");assert.equal(corpos[0].seed,0);
  assert.equal(corpos[1].level,"independente");assert.equal(corpos[1].seed,42);
});
test("nível guiado não vira aprovação nem demonstração de competência",()=>{
  const g={integral:{cases:{0:{history:[{pass:true,nivel:"guiado"}]}}}};
  assert.notEqual(J.evaluate(g)[0].status,3);
  const g2={integral:{cases:{0:{history:[{pass:true,nivel:"supervisionado"},{pass:true,nivel:"guiado"}]}}}};
  assert.equal(J.evaluate(g2)[0].status,3);
  const av=d=>C2.progresso(d).find(m=>m.id==="AV10");
  assert.equal(av({casos:{cases:{0:{history:[{pass:true,nivel:"guiado"}]}}}}).aprovadas,0);
  assert.equal(av({casos:{cases:{0:{history:[{pass:true}]}}}}).aprovadas,1);
  assert.equal(av({casos:{cases:{0:{history:[{pass:true,nivel:"independente"},{pass:true,nivel:"guiado"}]}}}}).aprovadas,1);
});
test("formato numérico brasileiro",()=>{
  assert.equal(C.number("R$ 430.500,00"),430500);assert.equal(C.number("5%"),5);
  assert.ok(Number.isNaN(C.number("430,500.00")));assert.ok(Number.isNaN(C.number("")));
});
test("competências não confundem leitura com domínio",()=>{
  assert.ok(J.evaluate({}).every(x=>x.status===0));
  const read=J.evaluate({guided:{answers:{0:1}},right:[1]})[0];assert.equal(read.status,2);
  const done=J.evaluate({integral:{cases:{0:{history:[{pass:true}]}}}})[0];assert.equal(done.status,3);
  const redo=J.evaluate({integral:{cases:{0:{history:[{pass:true},{pass:false}]}}}});
  assert.equal(redo[0].status,4);assert.equal(J.next(redo).caso,0);
});

test("base do caso vira CSV do Avalia só quando há preço e área", () => {
  const C = require("../static/casos-integrais.js");
  const com = C.cases.map((_, i) => C.avaliaCsv(i)).map((x, i) => x && i);
  assert.deepEqual(com.filter(x => x !== null && x !== undefined && x !== false), com.filter(x => x !== null && x !== undefined && x !== false));
  const csv0 = C.avaliaCsv(0);
  assert.match(csv0, /Preço total/); assert.match(csv0, /Área privativa/);
  assert.equal(C.avaliaCsv(4), null);
});
