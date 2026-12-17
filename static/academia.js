// Complementos independentes da trilha normativa e do histórico de projetos.
(()=>{
const topics=[
 ["Estatística descritiva","Compare média e mediana antes de adotar um preço típico. Uma única cobertura pode deslocar a média de apartamentos padrão.","Preços em milhares de reais de 300, 320 e 880. A mediana é 320 e a média é (300 + 320 + 880) ÷ 3 = 500.","MED ou MÉDIA","Qual medida permanece igual se 880 subir para 980?","Média","Mediana","A soma aumenta em 100. O valor central da lista ordenada continua em 320."],
 ["Correlação","Pearson mede associação linear. Um valor próximo de zero admite padrões curvos. Inspecione a dispersão e as unidades.","Áreas de 50, 60 e 70 m² e preços de 300, 360 e 420 mil. Os desvios de preço são seis vezes os de área. A correlação é +1.","CORREL","Isso comprova que reformar para ampliar a área produz o mesmo ganho?","Não","Sim","Os três dados mostram associação. Localização e padrão também podem variar."],
 ["Regressão simples","Uma reta estima uma resposta condicional. A inclinação indica a mudança por unidade e o intercepto pode ficar fora da faixa observada.","Preço em milhares = 50 + 5 × área. Para 70 m², 50 + 350 = 400. Para 80 m², o ajuste é 450.","INCLINAÇÃO e INTERCEPÇÃO","Qual o incremento ajustado de 70 para 80 m²?","R$ 5 mil","R$ 50 mil","A variação é 10 × R$ 5 mil. O intercepto cancela na diferença."],
 ["Regressão múltipla","Leia cada coeficiente mantendo as demais variáveis constantes. Confira se a comparação tem suporte no mercado.","Preço em milhares = 40 + 5 × área + 30 × vagas. Em 70 m² e uma vaga, 40 + 350 + 30 = 420.","PROJ.LIN","Com duas vagas e a mesma área, qual o ajuste?","R$ 450 mil","R$ 840 mil","Somamos uma vez o coeficiente de vagas. Dobrar o número de vagas não duplica o preço."],
 ["ANOVA","Com intercepto, a soma de quadrados total se divide em parcela explicada e residual. Todas devem usar a mesma escala.","SQ total = 100 e SQ residual = 20. SQ da regressão = 80. R² = 1 − 20/100 = 0,80.","PROJ.LIN com estatísticas","Qual parte da variação amostral ficou sem explicação?","80%","20%","A parcela residual é 20/100. Esse percentual não é o erro de previsão de cada apartamento."],
 ["Testes t e F","O teste t bilateral examina um coeficiente contra zero. O F global clássico testa em conjunto as inclinações. Verifique as hipóteses do ajuste.","Coeficiente 30 e erro padrão 10 dão t = 3. Com SQreg = 80, k = 2, SQres = 20 e 10 graus residuais, F = (80/2)/(20/10) = 20.","PROJ.LIN com estatísticas","Um F global significativo garante todos os coeficientes significativos?","Não","Sim","Rejeitar a nulidade conjunta não identifica quais coeficientes diferem de zero."],
 ["Multicolinearidade","Se área e dormitórios variam juntos, o efeito isolado de cada atributo pode ficar impreciso. Examine o ajuste auxiliar de cada regressor contra os demais.","R² auxiliar = 0,90. VIF = 1/(1 − 0,90) = 10. A inflação do erro padrão é √10, mantidas as demais condições.","1/(1−R² auxiliar)","Um VIF de 10 obriga a retirar a variável?","Sim","Não","É uma pista. Investigue a codificação, a amostra e a justificativa econômica antes de decidir."],
 ["Influência","Alavancagem mede a posição no espaço dos regressores. Cook considera também o resíduo e resume o efeito da retirada sobre o ajuste.","Com n = 40, a referência exploratória 4/n é 0,10. Cook = 0,16 merece revisão. Confira primeiro a fonte.","4/CONT.NÚM(intervalo)","Qual a primeira medida?","Simular e conferir a ficha","Excluir automaticamente","A influência pode refletir uma observação válida em uma região pouco representada."],
 ["Transformações","Em um modelo de ln(preço), a inversa do ajuste não é automaticamente a média aritmética. O logaritmo exige valores positivos.","Uma diferença de 0,10 no logaritmo corresponde a (exp(0,10) − 1) × 100 ≈ 10,52% na escala retransformada.","EXP e LN","Pode-se aplicar ln diretamente ao número de vagas quando há zeros?","Sim","Não","ln(0) não está definido. Avalie outra especificação coerente com a variável."],
 ["Intervalos","Um intervalo de confiança para a média expressa incerteza da resposta média. A predição individual inclui ainda a variação de uma observação nova.","Se s = 20 mil e h = 0,04, o erro padrão da média é 20 × √0,04 = 4 mil. Para uma unidade, 20 × √1,04 ≈ 20,40 mil.","RAIZ","No mesmo perfil e nível, qual intervalo clássico é mais amplo quando s > 0?","Predição individual","Confiança da média","O termo adicional 1 representa a variabilidade individual. Nenhum dos intervalos determina o valor adotado."]
];
const area=document.querySelector("#statsLab"),choose=area.querySelector("select"),body=area.querySelector("section");
const key="obramatch.academia.estatistica.v1";
let state={i:0,answers:{}};
try{const old=JSON.parse(localStorage.getItem(key));if(topics[old?.i]&&old.answers)state=old}catch{}
function save(){try{localStorage.setItem(key,JSON.stringify(state))}catch{area.querySelector("small").textContent="Sem gravação local."}}
function lesson(){
 const i=state.i,[name,concept,calc,excel,question,a,b,reason]=topics[i];
 choose.value=i;
 body.innerHTML='<h3>'+name+'</h3><p>'+concept+'</p><div class="case">'+calc+'</div><p><b>Excel</b> · '+excel+'</p><h3>'+question+'</h3><div class="alternativas"></div><p role="status"></p>';
 state.drafts ||= {};
 state.attempts ||= [];
 const mark=document.createElement("button"),next=document.createElement("button");
 mark.textContent="Corrigir e ver minha nota";
 next.textContent=i+1<topics.length?"Continuar para a próxima aula":"Praticar com resíduos";
 body.append(mark,next);
 mark.onclick=()=>{
   const j=state.drafts[i];
   if(j==null)return;
   state.answers[i]=j;
   window.OMVideos?.outcome("s"+i,j===1-i%2);
   state.attempts.push({i,j,at:Date.now(),grade:j===1-i%2?10:0});
   delete state.drafts[i];save();feedback();
 };
 next.onclick=()=>{
   if(i+1===topics.length){location.hash="reading";return}
   state.i++;save();lesson();area.scrollIntoView();
 };
 [a,b].forEach((label,j)=>{
  const btn=document.createElement("button");btn.textContent=label;
  btn.onclick=()=>{state.drafts[i]=j;save();feedback()};
  body.querySelector(".alternativas").append(btn);
 });
 function feedback(){
  const draft=i in state.drafts,ans=state.drafts[i]??state.answers[i];
  mark.disabled=!draft;next.disabled=draft||ans!==1-i%2;
  const n=topics.filter((_,k)=>state.answers[k]===1-k%2).length;
  document.querySelector("#statsCount").textContent=n+" de 10";
  body.querySelectorAll(".alternativas button").forEach((btn,j)=>btn.setAttribute("aria-pressed",j===ans));
  body.querySelector("p[role]").textContent=draft?"Clique em Corrigir.":ans==null?"1 questão · aprovação acima de 7.":(ans===1-i%2?"Você foi aprovado nesta etapa. Nota 10/10. ":"Nota 0/10. Revise e refaça. ")+reason;
 }
 window.OMVideos?.mount(body,"s"+i);
 feedback();
}
topics.forEach(([n],i)=>choose.add(new Option((i+1)+" · "+n,i)));
choose.onchange=()=>{state.i=choose.selectedIndex;save();lesson()};lesson();
const chart=document.querySelector("#reading"),range=chart.querySelector("input");
function plot(){
 const a=Number(range.value);
 const points=Array.from({length:8},(_,i)=>[-1,1].map(sign=>{
  const x=200+50*i,y=sign*(6+(i%3)*2+i*a);
  return '<circle cx="'+(40+31*i)+'" cy="'+(80-y)+'" r="4" fill="#0a3d91"><title>Ajustado '+x+' mil, resíduo '+y+' mil</title></circle>';
 }).join("")).join("");
 chart.querySelector("svg g").innerHTML=points;
 chart.querySelector("output").textContent="Em R$ 200 mil, resíduos de ±6 mil. Em R$ 550 mil, ±"+(8+7*a)+" mil.";
 chart.querySelector("p[role]").textContent="";
}
range.oninput=plot;plot();
chart.querySelectorAll("button").forEach((b,i)=>b.onclick=()=>{
 chart.querySelector("p[role]").textContent=i===0?"Revise. O zero central indica equilíbrio de sinais, mas não garante variância constante.":i===1?(+range.value?"Correto. A abertura aumenta. Investigue a variância e a especificação com dados reais.":"Correto. A abertura agora é parecida nos extremos. Isso ainda não comprova homocedasticidade."):"Revise. Excluir apartamentos caros altera a cobertura da amostra e requer justificativa independente.";
});
})();
