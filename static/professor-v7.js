(()=>{
"use strict";
const practice=[
 ['Para explicar a variação de preços totais, qual é Y?','Preço total. Usar R$/m² muda a pergunta e altera a variação que estamos explicando.'],
 ['Qual previsão ignora completamente a área e minimiza a soma dos quadrados?','A média. Os desvios somam zero. Deslocar a referência por d acrescenta n × d² à soma.'],
 ['Uma venda de 450 foi estimada em 470. Qual o resíduo em milhares?','450 − 470 = −20. O modelo superestimou. Inverter a ordem troca o diagnóstico.'],
 ['Some os quadrados de resíduos +20 e −20. Por que não somar diretamente?','400 + 400 = 800 (R$ mil)². A soma simples daria zero mesmo com dois erros.'],
 ['SQ total 320 e residual 80. Quanto foi explicado?','1 − 80/320 = 0,75. São 75% da variação amostral, não uma margem de segurança.'],
 ['Todos os preços são iguais. Como informar R²?','SQ total é zero. O quociente fica indefinido. Revise seleção, arredondamentos e duplicatas.'],
 ['A nuvem de resíduos desenha um U. O ajuste alto basta?','Não. A média condicional pode ser curva. Compare especificações plausíveis e valide fora da amostra.'],
 ['A faixa de resíduos cresce com o preço. O que revisar?','Investigue variância desigual e erros de escala. Erros padrão clássicos podem ser inadequados. Examine intervalos e alternativas robustas.'],
 ['O maior imóvel desloca a reta. Deve sair?','Confira área, fonte e segmento. Compare ajustes com e sem o ponto e documente a sensibilidade. Influência sozinha não justifica exclusão.'],
 ['Uma etiqueta eleva R² e reduz R² ajustado. O que mudou?','Caiu a soma residual, mas não o suficiente para compensar a perda de um grau de liberdade. Exija justificativa econômica.'],
 ['A tem R² ajustado 0,94, VIF 18,2 e RMSE R$ 82 mil. B tem 0,88, 3,1 e R$ 41 mil. Qual investigar?','B primeiro, se a validação for comparável. A erra mais e pode ter coeficientes instáveis. Confira influência, resíduos, domínio e vazamento entre treino e teste antes de decidir.'],
 ['Redija uma ressalva para um alvo de 145 m² usando vendas de 50 a 105 m².','Registre o intervalo observado e a extrapolação. Solicite comparáveis maiores e verifique aplicabilidade antes de emitir conclusão. Não atribua precisão ao R².']
];
window.ProfessorV7=(article,l,id,mem,write)=>{
 const O=window.OficinaV7;if(!O)return;
 const root=document.createElement('section');root.className='om7';
 const q=s=>root.querySelector(s);
 const r=O.base(),f=O.model(r),n=O.fmt,d=f.points[0];
 const csv='Área (m²);Preço simulado (R$ mil);Z\r\n'+r.map(x=>[x.area,x.total,x.z].join(';')).join('\r\n');
 root.innerHTML=`<details class="focus"><summary>Estudar por etapas · ${id.toUpperCase()}</summary>
 <div tabindex="-1" class="step"></div><button type="button" class="back">Voltar</button> <button type="button" class="next">Continuar</button></details>
 <details class="r2"><summary>Regressão e R² · aula e ${window.OFICINA_V7_N?window.OFICINA_V7_N+' experimentos':'experimentos'}</summary>
 <h3>Quanto a área ajuda a explicar?</h3>
 <p>Em Boa Viagem, seu cliente quer avaliar 85 m². Doze vendas simuladas variam de R$ 291 mil a R$ 575 mil. Antes de calcular, pense em duas diferenças além da área que poderiam alterar o preço.</p>
 <details><summary>Não entendi · o que comparar?</summary><p>Imagine dar o mesmo palpite para todos. A média é a melhor constante se erros grandes custam quadraticamente mais. Agora permita um palpite por área. Quanto do erro inicial desaparece? Andar e conservação ainda podem importar.</p></details>
 <p>Área X em m², preço Y em R$ mil. A reta Ŷ = a + bX minimiza a soma dos quadrados das distâncias verticais. Divida a soma dos produtos (X−média X)(Y−média Y) pela soma de (X−média X)² para obter b. Para passar pelo centro da nuvem, a = média Y − b × média X.</p>
 ${O.graph(f)}
 <h4>De onde saíram os números?</h4>
 <p>Ŷ = ${n(f.a)} + ${n(f.b)}X. Cada m² adicional está associado a ${n(f.b)} mil reais no ajuste. O intercepto em zero m² fica fora do mercado observado.</p>
 <p>Primeira venda · 50 m². Previsão ${n(d.fitted)}. Resíduo = 291 − ${n(d.fitted)} = ${n(d.e)}. O quadrado desse erro contribui com ${n(d.e*d.e)} para a soma residual. Sem área, a previsão seria ${n(f.m)}, com contribuição de ${n((291-f.m)**2)} para a soma total.</p>
 <p>Some as 12 linhas sem arredondar. Ambas as somas estão em (R$ mil)². R² = 1 − Σ(Y−Ŷ)² / Σ(Y−média Y)² = 1 − ${n(f.rss)} / ${n(f.ss)} = ${n(f.r2)}.</p>
 <p>Para 85 m² o ajuste retorna ${n(f.value)} mil. Isso ainda não sustenta um laudo. Investigue qualidade das vendas, comparabilidade e incerteza da previsão.</p>
 <p>Com n vendas e k regressores além da constante, R² ajustado = 1 − (1−R²)(n−1)/(n−k−1). Aqui o fator é 11/10 e o resultado é ${n(f.adj)}. Rode os experimentos 9, 19 e 20 antes de escolher um modelo.</p>
 <h4>Faça comigo · outra amostra simulada</h4>
 <p>Com intercepto, SQ total de 100.000.000 R$² e SQ residual de 15.000.000 R$², que percentual da variação foi explicado?</p>
 <label>Resposta em % <input inputmode="decimal" class="pct"></label>
 <button type="button" class="check">Verificar resposta</button> <button type="button" class="hint">Dica</button><p class="why" role="status"></p>
 <details><summary>Excel e ObraMatch · reproduzir os 12 registros</summary>
 <a download="vendas-simuladas.csv" href="data:text/csv;charset=utf-8,%EF%BB%BF${encodeURIComponent(csv)}">Baixar CSV simulado</a>
 <p>Importe com separador ponto e vírgula. A contém área, B contém preço. Deixe Z de fora. Em D2 use =RQUAD(B2:B13;A2:A13). Confira com =CORREL(B2:B13;A2:A13)^2 na regressão simples com constante. Insira dispersão XY e tendência linear sem fixar intercepto.</p>
 <button type="button" class="open">Abrir laboratório da ObraMatch</button><div class="live"></div></details>
 <details><summary>Resolver sozinho · 12 desafios e revisão</summary><p>Autoavaliação sem nota. Compare seu raciocínio com a solução e refaça sem consulta.</p>
 ${practice.map(([t,s],i)=>`<p>${i+1}. ${t}</p><details><summary>Conferir raciocínio</summary>${s}</details>`).join('')}</details>
 <h4>Laboratório · dados simulados</h4><div class="lab7"></div>
 <p>Para o laudo · “Na amostra simulada de 12 vendas, a área explica ${n(100*f.r2)}% da variação observada no preço total. A análise fica restrita ao segmento estudado e requer exame dos resíduos e da capacidade preditiva.”</p>
 <a href="https://online.stat.psu.edu/stat501/Lesson01" target="_blank" rel="noopener">Penn State · regressão simples</a> · <a href="https://itl.nist.gov/div898/handbook/pmd/section4/pmd44.htm" target="_blank" rel="noopener">NIST · diagnóstico</a></details>`;
 const extra=window.ProfessorRoteiros?.[id]||[];
 const steps=!l?[]:[['Demanda',l.context,l.aim],['Intuição',l.simple,extra[0],...l.theory],['Cálculo',l.formula,l.example],['Faça comigo',l.guided,l.excel,l.app],['Revisão técnica',l.pitfall,l.remedy,l.report,extra[1]],['Síntese',l.summary,l.source]];
 let at=mem.at||0;
 function paint(){
 const el=q('.step');el.replaceChildren();
 steps[at].filter(Boolean).forEach((v,i)=>{const p=document.createElement(i?'p':'h3');p.textContent=i?v:(at+1)+' de 6 · '+v;el.append(p)});
 if(at===4&&extra[2]){
 const d=document.createElement('details'),s=document.createElement('summary'),p=document.createElement('p');
 s.textContent='Compare sua decisão com a do professor';p.textContent=extra[2];d.append(s,p);el.append(d);
 }
 q('.back').disabled=!at;q('.next').textContent=at===5?'Praticar na aula':'Continuar';
 }
 q('.focus').ontoggle=()=>{if(q('.focus').open)paint()};
 async function move(delta){
 if(at===5&&delta===1){q('.focus').open=false;article.nextElementSibling?.scrollIntoView();return}
 if(await write({at:at+delta})){at+=delta;paint();q('.step').focus()}
 }
 q('.back').onclick=()=>move(-1);q('.next').onclick=()=>move(1);
 const tips=['Compare o erro que sobrou com o erro inicial.','Divida a soma residual pela total.','R² = 1 − SQ residual / SQ total.','Comece com 1 − 15.000.000 / 100.000.000.','1 − 0,15 = 0,85 ou 85%. Agora resolva o desafio 5 sem ajuda.'];
 let h=0;
 q('.hint').onclick=()=>{q('.why').textContent=tips[Math.min(h++,4)]};
 q('.check').onclick=()=>{
 const v=q('.pct').value.trim(),x=/^\d+([,.]\d+)?\s*%?$/.test(v)?Number(v.replace('%','').replace(',','.')):NaN;
 q('.why').textContent=!Number.isFinite(x)?'Digite o percentual, por exemplo 42,5%.':v+' · '+(x===85?'Isso. 1 − 15/100 = 0,85. São 85% da variação na amostra. Não expressa precisão, probabilidade de acerto, erro de 15%, conformidade normativa ou validade fora da amostra.':x===15?'Essa é a fração residual. Subtraia de 100%.':x===.85?'A proporção está certa. Multiplique por 100 para informar em %.':'Divida o que sobrou pelo total e calcule o complemento. Use Dica para avançar.');
 };
 q('.open').onclick=()=>{
 const frame=document.createElement('iframe');frame.title='Laboratório de regressão isolado';frame.src='/static/lab-professor.html';
 const b=q('.open');q('.live').replaceChildren(frame);b.textContent='Voltar ao Professor';b.onclick=()=>{frame.hidden=!frame.hidden;b.textContent=frame.hidden?'Retomar laboratório':'Voltar ao Professor';b.focus()};
 };
 q('.r2').ontoggle=()=>{if(q('.r2').open&&!q('.lab7').children.length)O.run(q('.lab7'),mem.lab||{},lab=>write({lab}))};
 article.querySelector('h2').after(root);
 if(!l){
   q('.focus').remove();
   q('.r2').open=true;
 }else{
   const nav=document.createElement('nav');
   nav.className='atalhos-professor';
   nav.innerHTML='<strong>Professor ObraMatch</strong><button type="button">Estudar por etapas</button><button type="button">Regressão e R² · '+(window.OFICINA_V7_N?window.OFICINA_V7_N+' experimentos':'experimentos')+'</button>';
   nav.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{
     const panel=q(i?'.r2':'.focus');
     panel.open=true;
     panel.querySelector('summary').focus({preventScroll:true});
     panel.scrollIntoView({block:'start'});
   });
   const tema=({m01:'vistoria',m02:'norma',m03:'amostra',m04:'vistoria',m05:'amostra',m06:'inferencia',m07:'regressao',m08:'diagnostico',m09:'fatores',m10:'custos',m11:'renda',m12:'vistoria',m13:'custos',m14:'custos',m15:'intervalos',m16:'defesa'})[id.slice(0,3)]||'amostra';
   const practiceLink=document.createElement('a');practiceLink.href='/static/competencias.html?tema='+(id==='m08b'?'validacao':tema);practiceLink.textContent='Prática de competências e defesa técnica';nav.append(practiceLink);
   article.closest('.omprof')?.querySelector('.journey')?.prepend(nav);
 }
};
})();
