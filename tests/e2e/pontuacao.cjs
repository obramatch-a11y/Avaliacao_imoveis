// Teste isolado das condições da Tabela 2. Execute com node tests/e2e/pontuacao.cjs.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const context = {window:{IE:{}}};
vm.runInNewContext(fs.readFileSync('static/revisao-urbana.js','utf8').replace('  IE.revisaoUrbana =','  IE.assess = assess; IE.revisaoUrbana ='),context);
const check=(v,flags=[true,true,true,true])=>context.window.IE.assess(v,flags,true,false).gaps.map(g=>g.length===0).join(',');
assert.equal(check([2,3,2,3,3,3]),'true,true,true');
assert.equal(check([1,3,3,3,3,3]),'true,true,false');
assert.equal(check([1,2,1,2,2,2]),'true,true,false');
assert.equal(check([3,1,3,3,3,3]),'true,false,false');
assert.equal(check([1,1,1,1,1,1]),'true,false,false');
assert.equal(check([3,3,3,null,3,3]),'false,false,false');
assert.equal(check([3,3,3,3,3,3],[true,false,true,true]),'true,true,false');
assert.equal(check([3,3,3,0,3,3]),'false,false,false');
