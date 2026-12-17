import {aplicacao} from '../static/licoes-v5/aplicacoes.mjs';
import curriculo from '../static/curriculo.js';
import xl from '../static/excel-professor.js';
import assert from 'node:assert/strict';

console.log('# Matriz do Professor V7\n');
console.log('Gerar com `node scripts/matriz_professor_v7.mjs`. Horas planejadas nos 14 módulos · '+curriculo.horas+'. Sem duração aferida para as atividades. A contagem de palavras considera apenas as passagens didáticas distintas de cada lição e não representa horas.\n');
console.log('Triagem por inspeção estrutural · cada linha tem objetivo, exemplo, prática, decisão, recuperação e texto de laudo. “Revisar” indica menos de três trechos de teoria ou exemplo com menos de 20 palavras, sinal para análise editorial. “Conferir” exige leitura qualitativa mesmo com mais material. Nenhuma linha recebe aprovação ou pontos por extensão. Os 20 experimentos compartilhados ficam fora desta contagem.\n');
console.log('|Módulo|Aula e conteúdo|Competência|Demonstração|Laboratório e exercício|Evidência esperada|Triagem|\n|---|---|---|---|---|---|---|');
const words=t=>t.trim().split(/\s+/).length;
for(let n=1;n<=16;n++){
 const code='m'+String(n).padStart(2,'0');
 for(const [id,l] of [[code,(await import('../static/licoes-v5/'+code+'.mjs')).lesson],[code+'b',aplicacao(n)]]){
  const task=l.task(0), excel=l.excelPassos||xl.EXCEL[id];
  for(const s of [l.aim,l.example,l.guided,l.report,l.remedy,task.right,task.steps])assert.ok(s?.trim(),id);
  for(let i=0;i<100;i++)assert.ok(Number.isFinite(l.task(i).result),id);
  const size=words([...new Set([l.context,l.simple,...l.theory,l.formula,l.example,l.guided,l.summary])].join(' '));
  const cells=excel.passos.map(p=>p.onde).join(', ');
  const status=l.theory.length<3||words(l.example)<20?'Revisar':'Conferir';
  console.log('|'+[curriculo.atividades[id],id+' · '+l.title,l.aim,l.example,'Excel '+cells+' · '+task.prompt,l.report+' '+task.critical,status+' · '+size+' palavras'].map(s=>s.replaceAll('|','/').replaceAll('\n',' ')).join('|')+'|')
 }
}
