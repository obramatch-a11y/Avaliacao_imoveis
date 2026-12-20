const assert=require('node:assert/strict'),s=require('fs').readFileSync('static/base-modules.js','utf8');
const IE={mod:{},atual:'projetos',on(){},indice:()=>[{nome:'Casa',cidade:'Jaboatão',id:1},{nome:'Terreno',cidade:'Olinda',id:2,arquivado:true}]},window={},esc=String,u={dataBR:()=>''},busca={focus(){}},body={},v={querySelector:q=>q==='#avBusca'?busca:body},ev={},$=q=>({addEventListener:(k,f)=>ev[q]=f}),$$=()=>[];
eval(s.slice(s.indexOf('  function normalizarProjeto'),s.indexOf('  IE.registrar("projetos"')))
IE.mod.projetos(v)
assert(v.innerHTML.indexOf('project-list')<v.innerHTML.indexOf('start-paths'))
const search=t=>{busca.value=t;busca.oninput();return body.innerHTML}
assert.match(search(' JABOATAO '),/Casa/)
assert.doesNotMatch(search('terreno'),/Olinda/)
IE._arq=true;IE.mod.projetos(v);assert.equal(busca.value,'terreno');assert.match(v.innerHTML,/Olinda/)
assert.match(search('xyz'),/Limpar busca/)
ev['.project-list']({target:{closest:()=>({dataset:{a:'limpar'}})}});assert.match(body.innerHTML,/Casa/);assert.match(body.innerHTML,/Terreno/)
assert.doesNotMatch(search('<b>'),/<b>/)
console.log('OK')
