// Sincroniza os modelos de planilha a partir do conteúdo usado pelo Professor.
const {EXCEL}=require('../static/excel-professor.js');
(async()=>{
 const {aplicacao}=await import('../static/licoes-v5/aplicacoes.mjs');
 const out={...EXCEL};
 for(let i=1;i<=16;i++)out['m'+String(i).padStart(2,'0')+'b']=aplicacao(i).excelPassos;
 process.stdout.write(JSON.stringify(out,null,2)+'\n');
})();
