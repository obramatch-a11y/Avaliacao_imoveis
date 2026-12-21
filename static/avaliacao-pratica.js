/* Avaliações práticas das 10 aulas de estatística (Academia).
   Por aula: 2 cálculos com números novos a cada tentativa, 2 múltipla escolha e 2 verdadeiro ou falso,
   sempre em situação do dia a dia do engenheiro avaliador. A correção explica cada alternativa.
   Treino: o gabarito fica no navegador de propósito (como nas aulas de normas). Nota acima de 7 libera a aula seguinte.
   Os cálculos são conferidos em tests/avaliacao_pratica.cjs e tests/test_avaliacao_pratica.py. */
(()=>{
"use strict";
// INV.T.BC(0,2; gl): valor t bicaudal de 80% (scipy.stats.t.ppf(0.9, gl)), gl de 1 a 60
const T80=[null,3.0777,1.8856,1.6377,1.5332,1.4759,1.4398,1.4149,1.3968,1.383,1.3722,1.3634,1.3562,1.3502,1.345,1.3406,1.3368,1.3334,1.3304,1.3277,1.3253,1.3232,1.3212,1.3195,1.3178,1.3163,1.315,1.3137,1.3125,1.3114,1.3104,1.3095,1.3086,1.3077,1.307,1.3062,1.3055,1.3049,1.3042,1.3036,1.3031,1.3025,1.302,1.3016,1.3011,1.3006,1.3002,1.2998,1.2994,1.2991,1.2987,1.2984,1.298,1.2977,1.2974,1.2971,1.2969,1.2966,1.2963,1.2961,1.2958];
const rng=seed=>{let a=(seed>>>0)||1;return()=>{a=(a+0x6D2B79F5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}};
const br=(x,d=2)=>Number(x).toLocaleString("pt-BR",{minimumFractionDigits:d,maximumFractionDigits:d});
const int=(r,a,b)=>a+Math.floor(r()*(b-a+1));
const pick=(r,l)=>l[Math.floor(r()*l.length)];
const soma=v=>v.reduce((a,b)=>a+b,0),media=v=>soma(v)/v.length;
const dp=v=>{const m=media(v);return Math.sqrt(soma(v.map(x=>(x-m)**2))/(v.length-1))};
const parse=t=>{t=String(t??"").trim().replace(/\s|%|R\$/g,"");if(!t)return null;
  if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t))t=t.replaceAll(".","").replace(",",".");else t=t.replace(",",".");const x=Number(t);return Number.isFinite(x)?x:null};
const mostra=q=>br(q.resposta,q.dec??(Math.abs(q.resposta)<1?4:2));
const confere=(q,v)=>{const x=parse(v);if(x===null)return false;const tol=q.tolAbs??Math.abs(q.resposta)*(q.tol??0.01);return Math.abs(x-q.resposta)<=tol+1e-12};
/* ---------- banco ---------- */
const C=(enunciado,pede,resposta,passos,o={})=>({tipo:"calc",enunciado,pede,resposta,passos,...o});
const M=(enunciado,opcoes,o={})=>({tipo:"mc",enunciado,opcoes,...o}); // opcoes: [texto, certa?, explicação]
const V=(afirmacao,certo,porque,o={})=>({tipo:"vf",afirmacao,certo,porque,...o});
const AULAS=[
/* 0 · Estatística descritiva */
r=>{const base=int(r,52,60)*100,v=Array.from({length:7},()=>base+int(r,-8,10)*100),m=media(v),s=dp(v),cv=s/m*100;return[
 C("Você está avaliando um apartamento de padrão médio e a imobiliária enviou 7 ofertas de unidades semelhantes no mesmo bairro, em preço unitário (R$/m²): "+v.map(x=>br(x,0)).join(" · ")+".","Qual é a média do preço unitário, em R$/m²?",m,
  ["Some as 7 ofertas: "+br(soma(v),0)+".","Divida por 7: "+br(soma(v),0)+" ÷ 7 = "+br(m)+" R$/m².","No Excel: =MÉDIA(A2:A8)."],{termo:"media",formula:"média = soma ÷ quantidade"}),
 C("Com as mesmas 7 ofertas ("+v.map(x=>br(x,0)).join(" · ")+"), o revisor do banco pede a dispersão relativa da amostra.","Qual é o coeficiente de variação, em %? (desvio-padrão amostral ÷ média × 100)",cv,
  ["Média = "+br(m)+".","Desvio-padrão amostral (divide por n − 1 = 6): s = "+br(s)+". No Excel: =DESVPAD.A(A2:A8).","CV = "+br(s)+" ÷ "+br(m)+" × 100 = "+br(cv)+"%.","Leitura: as ofertas se afastam da média, tipicamente, cerca de "+br(cv,1)+"% do preço."],{termo:"desvio",tol:0.02,formula:"CV = s ÷ média × 100"}),
 M("Entre 8 ofertas de apartamentos padrão (R$ 5.000 a 6.500/m²) aparece uma cobertura a R$ 14.000/m². Antes de calcular, o que você faz?",[
  ["Abro a ficha do anúncio, verifico se a cobertura é comparável ao avaliando e, se não for, excluo registrando o motivo no laudo.",true,"É o procedimento defensável: a decisão vem da conferência da fonte e da semelhança com o avaliando, e fica rastreável."],
  ["Excluo sem registrar, porque ela puxa a média para cima.",false,"Excluir sem justificativa deixa o laudo sem rastreabilidade. O motivo da exclusão precisa aparecer."],
  ["Mantenho e uso a média, porque toda oferta é mercado.",false,"Uma unidade de outro padrão não representa o mercado do avaliando. Ela distorce a média."],
  ["Troco o valor dela pela média das outras sete.",false,"Inventar um valor para um dado real é manipular a amostra."]],{termo:"media"}),
 M("Seu estagiário calculou o desvio-padrão de 8 ofertas com =DESVPAD.P. O que acontece?",[
  ["A dispersão fica um pouco subestimada, porque a função divide por n em vez de n − 1. Para amostra, use DESVPAD.A.",true,"Com amostra, usa-se n − 1 (graus de liberdade). DESVPAD.P é para a população inteira."],
  ["Nada: as duas funções dão sempre o mesmo resultado.",false,"Dão resultados diferentes; a diferença diminui com amostras grandes, mas existe."],
  ["A dispersão fica superestimada.",false,"Dividir por n (maior que n − 1) dá um valor menor, não maior."],
  ["O resultado passa a ser o erro padrão da média.",false,"Erro padrão é s ÷ √n; não tem relação com trocar a função."]],{termo:"desvio"}),
 V("Se a média e a mediana das ofertas ficam muito diferentes, isso é um sinal para investigar valores extremos ou mistura de padrões na amostra.",true,"Média sensível a extremos e mediana estável: a distância entre elas denuncia assimetria ou dados atípicos.",{termo:"media"}),
 V("Um coeficiente de variação de 30% significa que 30% das ofertas estão erradas.",false,"O CV mede dispersão relativa (s ÷ média), não a proporção de dados errados. Mas CV alto pede investigar a homogeneidade da amostra.",{termo:"desvio"})]},
/* 1 · Correlação */
r=>{const a=[45,55,65,75,85].map(x=>x+int(r,-3,3)),k=int(r,48,60)/10,p=a.map(x=>Math.round(40+k*x+int(r,-25,25)));
 const ma=media(a),mp=media(p),sxy=soma(a.map((x,i)=>(x-ma)*(p[i]-mp))),sxx=soma(a.map(x=>(x-ma)**2)),syy=soma(p.map(y=>(y-mp)**2)),rr=sxy/Math.sqrt(sxx*syy),rc=int(r,70,92)/100;return[
 C("Para decidir se a área entra no modelo, você separou 5 vendas recentes do condomínio. Área (m²) → preço (R$ mil): "+a.map((x,i)=>x+" → "+p[i]).join(" · ")+".","Qual é o coeficiente de correlação de Pearson (r) entre área e preço? Use 3 casas decimais.",rr,
  ["Médias: área "+br(ma)+"; preço "+br(mp)+".","Σ(área − média)(preço − média) = "+br(sxy)+".","Σ(área − média)² = "+br(sxx)+"; Σ(preço − média)² = "+br(syy)+".","r = "+br(sxy)+" ÷ √("+br(sxx)+" × "+br(syy)+") = "+br(rr,3)+".","No Excel: =CORREL(A2:A6;B2:B6)."],{termo:"coef",tolAbs:0.005,dec:3,formula:"r = Σ(x−x̄)(y−ȳ) ÷ √[Σ(x−x̄)² · Σ(y−ȳ)²]"}),
 C("A correlação entre área e preço numa amostra de casas é r = "+br(rc)+".","Numa regressão simples só com a área, que porcentagem da variação dos preços a área explicaria (R², em %)?",rc*rc*100,
  ["Na regressão simples, R² = r².","R² = "+br(rc)+"² = "+br(rc*rc,4)+" → "+br(rc*rc*100)+"%."],{termo:"r2",tol:0.01}),
 M("Você calculou correlação de −0,75 entre distância à praia (km) e preço unitário. Como interpretar?",[
  ["Em geral, quanto mais longe da praia, menor o preço unitário: associação linear negativa e forte, que ainda precisa de explicação de mercado.",true,"O sinal negativo indica sentidos opostos; 0,75 em módulo é forte. Correlação sozinha não prova causa."],
  ["A distância não influencia, porque a correlação é negativa.",false,"Negativa não é fraca: indica relação em sentido contrário."],
  ["Prova que afastar 1 km reduz o preço em 75%.",false,"Correlação não é efeito em unidades; para isso é preciso a regressão."],
  ["75% das ofertas estão longe da praia.",false,"r não conta ofertas; mede associação linear."]],{termo:"coef"}),
 M("Na planilha, área privativa e área total têm correlação de 0,97. O que fazer ao montar o modelo?",[
  ["Evitar usar as duas juntas sem análise: elas quase repetem a mesma informação e geram multicolinearidade.",true,"Variáveis quase iguais tornam os coeficientes instáveis (VIF alto). Escolha a mais adequada e justifique."],
  ["Usar as duas, porque duas variáveis de área explicam mais.",false,"O ganho é ilusório; os coeficientes ficam imprecisos e podem trocar de sinal."],
  ["Excluir as duas, porque estão correlacionadas.",false,"Área costuma ser essencial; o problema é usar as duas juntas."],
  ["Nada: correlação entre regressoras não afeta a regressão.",false,"Afeta a precisão e a interpretação dos coeficientes."]],{termo:"epCoef"}),
 V("Correlação próxima de zero prova que a variável não tem relação nenhuma com o preço.",false,"Pearson mede só relação linear. Uma relação curva (por exemplo, andar intermediário mais valorizado) pode ter r perto de zero. Olhe o gráfico.",{termo:"coef"}),
 V("A correlação entre área e preço não muda se você converter o preço de reais para milhares de reais.",true,"Mudar a unidade (multiplicar por constante positiva) não altera r.",{termo:"coef"})]},
/* 2 · Regressão simples */
r=>{const b0=int(r,30,90),b1=int(r,40,60)/10,ar=int(r,60,85),x=[50,60,70,80,90].map(v=>v+int(r,-2,2)),y=x.map(v=>Math.round(b0+b1*v+int(r,-12,12)));
 const mx=media(x),my=media(y),sxy=soma(x.map((v,i)=>(v-mx)*(y[i]-my))),sxx=soma(x.map(v=>(v-mx)**2)),inc=sxy/sxx;return[
 C("O modelo do seu laudo ficou: preço (R$ mil) = "+br(b0,0)+" + "+br(b1,1)+" × área. A amostra tem áreas de 50 a 90 m². O avaliando tem "+ar+" m².","Qual o preço ajustado pelo modelo, em R$ mil?",b0+b1*ar,
  ["Substitua a área: "+br(b0,0)+" + "+br(b1,1)+" × "+ar+".",br(b1,1)+" × "+ar+" = "+br(b1*ar,1)+".","Total: "+br(b0+b1*ar,1)+" mil. A área está dentro da faixa da amostra, então a estimativa é interpolação."],{termo:"coef",tol:0.005}),
 C("Cinco vendas no condomínio. Área (m²) → preço (R$ mil): "+x.map((v,i)=>v+" → "+y[i]).join(" · ")+".","Qual a inclinação da reta (quanto o preço sobe por m², em R$ mil)?",inc,
  ["Médias: área "+br(mx)+"; preço "+br(my)+".","Σ(área − média)(preço − média) = "+br(sxy)+".","Σ(área − média)² = "+br(sxx)+".","Inclinação = "+br(sxy)+" ÷ "+br(sxx)+" = "+br(inc,3)+" mil por m².","No Excel: =INCLINAÇÃO(B2:B6;A2:A6)."],{termo:"coef",tol:0.01,formula:"b1 = Σ(x−x̄)(y−ȳ) ÷ Σ(x−x̄)²"}),
 M("Modelo: preço = 80 + 4,5 × área, ajustado com áreas de 45 a 90 m². O cliente pede o valor de um apartamento de 220 m². O que você responde?",[
  ["Que 220 m² está muito fora da faixa da amostra: aplicar o modelo seria extrapolação. Busco amostra de imóveis grandes ou justifico outro tratamento.",true,"Fora da faixa observada, nada garante que a reta continue valendo. O modelo só é defensável dentro dela."],
  ["80 + 4,5 × 220 = 1.070 mil, e entrego.",false,"A conta está certa, mas usar o modelo tão longe da amostra é extrapolação sem suporte."],
  ["Uso o modelo, porque o R² é alto.",false,"R² alto dentro da amostra não diz nada sobre o comportamento fora dela."],
  ["Multiplico o valor de 90 m² por 220 ÷ 90.",false,"Proporcionalidade simples ignora que preço por m² muda com a área."]],{termo:"coef"}),
 M("O intercepto do seu modelo de preço por área saiu −30 mil. O que isso significa?",[
  ["Nada isoladamente: é onde a reta cruza área zero, fora da faixa observada. O que importa é o modelo dentro da faixa.",true,"Área zero não existe na amostra; o intercepto é só um parâmetro de posicionamento da reta."],
  ["Que imóveis pequenos têm preço negativo.",false,"Não há imóveis com área perto de zero na amostra; a reta não vale lá."],
  ["Que o modelo está errado e deve ser descartado.",false,"Intercepto negativo não invalida o modelo por si só."],
  ["Que é preciso somar 30 mil a todos os preços.",false,"Não há correção a fazer nos dados por causa do intercepto."]],{termo:"coef"}),
 V("No modelo preço = 50 + 4,9 × área (R$ mil), cada m² a mais aumenta o preço, em média, em R$ 4,9 mil nessa amostra.",true,"É exatamente a leitura da inclinação.",{termo:"coef"}),
 V("Se o R² do modelo é alto, posso aplicá-lo a qualquer imóvel da cidade.",false,"O modelo representa o mercado e a faixa da amostra. Outro bairro, padrão ou tamanho exige outra amostra.",{termo:"r2"})]},
/* 3 · Regressão múltipla */
r=>{const b0=int(r,20,60),ba=int(r,42,55)/10,bv=int(r,25,45),bi=int(r,15,30)/10,ar=int(r,60,90),vg=int(r,1,2),id=int(r,3,20),d=int(r,3,8);return[
 C("Modelo do laudo (R$ mil): preço = "+b0+" + "+br(ba,1)+" × área + "+bv+" × vagas − "+br(bi,1)+" × idade (anos). Avaliando: "+ar+" m², "+vg+" vaga(s), "+id+" anos.","Qual o valor ajustado, em R$ mil?",b0+ba*ar+bv*vg-bi*id,
  ["Área: "+br(ba,1)+" × "+ar+" = "+br(ba*ar,1)+".","Vagas: "+bv+" × "+vg+" = "+bv*vg+".","Idade: "+br(bi,1)+" × "+id+" = "+br(bi*id,1)+" (subtrai).","Total: "+b0+" + "+br(ba*ar,1)+" + "+bv*vg+" − "+br(bi*id,1)+" = "+br(b0+ba*ar+bv*vg-bi*id,1)+" mil."],{termo:"coef",tol:0.005}),
 C("Com o mesmo modelo (vaga: +"+bv+" mil; idade: −"+br(bi,1)+" mil por ano), compare dois apartamentos de mesma área: o A tem 1 vaga a mais e é "+d+" anos mais velho que o B.","Quanto o A vale a mais que o B, em R$ mil? (use sinal negativo se valer menos)",bv-bi*d,
  ["Efeito da vaga a mais: +"+bv+".","Efeito de "+d+" anos a mais: −"+br(bi,1)+" × "+d+" = −"+br(bi*d,1)+".","Diferença: "+bv+" − "+br(bi*d,1)+" = "+br(bv-bi*d,1)+" mil. A área igual não entra: \"mantidas as demais constantes\"."],{termo:"coef",tolAbs:0.06}),
 M("No seu modelo, o coeficiente de vagas saiu negativo: −25 mil por vaga. O que fazer?",[
  ["Investigar antes de usar: sinal contrário ao mercado costuma indicar colinearidade com a área, erro de dado ou amostra inadequada.",true,"Coeficiente com sinal incoerente não se defende no laudo. A causa precisa ser encontrada e tratada."],
  ["Usar normalmente: a estatística mostrou que vaga desvaloriza.",false,"Sem explicação de mercado, o sinal é um alerta, não uma descoberta."],
  ["Trocar o sinal manualmente para +25 mil.",false,"Editar coeficiente à mão invalida o modelo."],
  ["Aumentar o nível de confiança para 95%.",false,"O nível de confiança não corrige o sinal do coeficiente."]],{termo:"coef"}),
 M("O que quer dizer \"mantidas as demais variáveis constantes\" ao ler o coeficiente de vagas?",[
  ["Que ele mede a diferença de preço por vaga entre imóveis com a mesma área e a mesma idade.",true,"Cada coeficiente isola o efeito da sua variável, com as outras fixas."],
  ["Que as outras variáveis não importam.",false,"Elas importam; só ficam fixas na comparação."],
  ["Que o valor da vaga é igual em qualquer bairro.",false,"Vale para o mercado representado pela amostra."],
  ["Que basta multiplicar o preço por número de vagas.",false,"O efeito é aditivo por vaga, não multiplicativo sobre o preço."]],{termo:"coef"}),
 V("Ao incluir a variável vagas, o coeficiente da área pode mudar.",true,"Se área e vagas andam juntas, parte do efeito que estava na área passa para vagas. Por isso cada modelo tem sua leitura.",{termo:"coef"}),
 V("Quanto mais variáveis, melhor o modelo para o laudo.",false,"Cada variável consome um grau de liberdade e pode trazer colinearidade. Só entra o que tem sentido de mercado e significância.",{termo:"gl"})]},
/* 4 · ANOVA */
r=>{const st=int(r,180,320)*100,sr=Math.round(st*int(r,8,30)/100),n=int(r,18,40),k=int(r,2,4),sg=st-sr,F=(sg/k)/(sr/(n-k-1));return[
 C("A saída da regressão do seu laudo mostra: SQ total = "+br(st,0)+" e SQ dos resíduos = "+br(sr,0)+".","Qual o R²? Use 4 casas decimais.",1-sr/st,
  ["R² = 1 − SQres ÷ SQtot.","= 1 − "+br(sr,0)+" ÷ "+br(st,0)+" = "+br(1-sr/st,4)+".","Leitura: o modelo explica "+br((1-sr/st)*100,1)+"% da variação dos preços da amostra."],{termo:"r2",tolAbs:0.0005}),
 C("Mesma regressão: n = "+n+" dados, k = "+k+" variáveis, SQ regressão = "+br(sg,0)+", SQ resíduos = "+br(sr,0)+".","Qual o valor de F?",F,
  ["Graus de liberdade dos resíduos: n − k − 1 = "+(n-k-1)+".","Quadrado médio da regressão: "+br(sg,0)+" ÷ "+k+" = "+br(sg/k)+".","Quadrado médio dos resíduos: "+br(sr,0)+" ÷ "+(n-k-1)+" = "+br(sr/(n-k-1))+".","F = "+br(sg/k)+" ÷ "+br(sr/(n-k-1))+" = "+br(F)+".","p-valor no Excel: =DIST.F.CD(F;"+k+";"+(n-k-1)+")."],{termo:"anova",tol:0.01,formula:"F = (SQreg ÷ k) ÷ (SQres ÷ (n − k − 1))"}),
 M("O teste F do modelo deu p = 0,0001, mas a variável \"vista para o mar\" tem p = 0,45. Como interpretar?",[
  ["O modelo, no conjunto, é significativo, mas essa variável sozinha não: avalio retirá-la ou justificá-la tecnicamente.",true,"F testa o conjunto; o teste t testa cada variável. Um não substitui o outro."],
  ["Todas as variáveis são significativas, porque o F passou.",false,"F significativo não garante que cada variável seja."],
  ["O modelo inteiro deve ser descartado.",false,"Uma variável fraca não invalida o conjunto; ela é que precisa ser revista."],
  ["45% das ofertas têm vista para o mar.",false,"p-valor não é proporção de dados."]],{termo:"anova"}),
 M("Na ANOVA, o que representa a SQ dos resíduos?",[
  ["A parte da variação dos preços que o modelo não conseguiu explicar.",true,"São os quadrados das diferenças entre preço observado e ajustado, somados."],
  ["A variação explicada pelo modelo.",false,"Essa é a SQ da regressão."],
  ["O número de dados excluídos.",false,"Nada a ver com exclusões."],
  ["A soma dos preços da amostra.",false,"É soma de quadrados de resíduos, não de preços."]],{termo:"residuo"}),
 V("Num modelo com intercepto, SQ total = SQ regressão + SQ resíduos.",true,"É a decomposição da ANOVA: o total se divide em explicado e não explicado.",{termo:"anova"}),
 V("R² de 0,90 significa que 90% dos valores previstos acertam exatamente o preço.",false,"R² é a fração da variação explicada, não taxa de acerto de previsões.",{termo:"r2"})]},
/* 5 · Testes t e F */
r=>{const b=int(r,15,60),ep=int(r,6,25),gl=int(r,8,40),t=b/ep;return[
 C("Na saída do seu modelo, o coeficiente de vagas é "+b+" (R$ mil por vaga) com erro padrão "+ep+".","Qual a estatística t desse coeficiente?",t,
  ["t = coeficiente ÷ erro padrão.","= "+b+" ÷ "+ep+" = "+br(t,3)+".","Quanto maior |t|, mais o efeito se destaca do ruído."],{termo:"tCoef",tol:0.01,formula:"t = coeficiente ÷ erro padrão"}),
 C("O modelo tem "+gl+" graus de liberdade nos resíduos. Você vai comparar o t dos coeficientes com o valor crítico bicaudal de 20% (80% de confiança).","Qual é esse valor crítico (3 casas decimais)? Use =INV.T.BC(0,2;"+gl+") ou a tabela t.",T80[gl],
  ["Bicaudal de 20%: 10% em cada ponta da curva t.","Com "+gl+" gl: =INV.T.BC(0,2;"+gl+") = "+br(T80[gl],4)+".","Regra: se |t| for maior que "+br(T80[gl],3)+", o p-valor bicaudal é menor que 20%."],{termo:"distT",tolAbs:0.003,dec:3}),
 M("Pelo critério de significância dos regressores usado no app (maior p-valor: até 10% grau III, até 20% grau II, até 30% grau I), um modelo cujo pior regressor tem p = 0,18 se enquadra como?",[
  ["Grau II nesse item: 0,18 passa o limite de 20%, mas não o de 10%.",true,"Compara-se o maior p-valor com os limites. 0,18 ≤ 0,20 e > 0,10. Confira na sua cópia da NBR 14653-2."],
  ["Grau III, porque 0,18 é pequeno.",false,"Para III o limite é 10%; 0,18 passa dele."],
  ["Grau I, porque passou de 10%.",false,"I é o limite mais folgado (30%); como passou em 20%, chega a II."],
  ["Não se enquadra, porque precisa ser menor que 5%.",false,"5% não é o limite desse item na matriz usada pelo app."]],{termo:"pvalor"}),
 M("Na planilha de conferência, alguém calculou o p-valor de um coeficiente com =DIST.T.CD(t;gl). O que está errado?",[
  ["DIST.T.CD dá só uma cauda: o p-valor do coeficiente é bicaudal (DIST.T.BC), o dobro desse número.",true,"O coeficiente pode ser positivo ou negativo, então o teste é bicaudal. Usar uma cauda deixa o p-valor pela metade e parece melhor do que é."],
  ["Nada, as duas funções são equivalentes.",false,"Uma é unicaudal, a outra bicaudal."],
  ["Deveria usar DIST.NORM.N.",false,"Com amostra pequena e desvio estimado, usa-se a t."],
  ["Deveria dividir o resultado por 2.",false,"É o contrário: o bicaudal é o dobro do unicaudal."]],{termo:"bicaudal"}),
 V("Para testar os coeficientes da regressão no laudo, usa-se teste bicaudal.",true,"O efeito pode ser para mais ou para menos; por isso as duas caudas.",{termo:"bicaudal"}),
 V("Um p-valor de 0,03 significa 3% de chance de a variável não influenciar o preço.",false,"É a chance de ver um coeficiente tão afastado de zero se a variável não influenciasse. Não é a probabilidade da hipótese.",{termo:"pvalor"})]},
/* 6 · Multicolinearidade */
r=>{const r2=pick(r,[0.6,0.7,0.75,0.8,0.85,0.9,0.92,0.95]),vif=1/(1-r2);return[
 C("Você regrediu \"quartos\" contra as demais variáveis do modelo e obteve R² auxiliar = "+br(r2)+".","Qual é o VIF de quartos?",vif,
  ["VIF = 1 ÷ (1 − R² auxiliar).","= 1 ÷ (1 − "+br(r2)+") = 1 ÷ "+br(1-r2)+" = "+br(vif)+"."],{termo:"epCoef",tol:0.01,formula:"VIF = 1 ÷ (1 − R²aux)"}),
 C("Com esse VIF de "+br(vif)+", mantidas as demais condições, quantas vezes maior fica o erro padrão do coeficiente de quartos do que se não houvesse colinearidade?","Fator de inflação do erro padrão (√VIF):",Math.sqrt(vif),
  ["O VIF infla a variância do coeficiente; o erro padrão é a raiz da variância.","√"+br(vif)+" = "+br(Math.sqrt(vif))+".","Erro padrão maior → t menor → p-valor maior."],{termo:"epCoef",tol:0.01}),
 M("Área privativa e número de quartos têm VIF 12 no seu modelo. O que você faz?",[
  ["Investigo: coeficientes imprecisos ou com sinal estranho? Considero manter só a mais representativa e justifico a escolha.",true,"VIF alto é um alerta sobre a precisão. A decisão é técnica e precisa constar no laudo."],
  ["Excluo as duas automaticamente.",false,"Não há exclusão automática; área quase sempre é essencial."],
  ["Ignoro, porque VIF não afeta nada.",false,"Afeta a precisão e a estabilidade dos coeficientes."],
  ["Aumento a amostra copiando dados.",false,"Duplicar dados é fraude estatística."]],{termo:"epCoef"}),
 M("Multicolinearidade forte prejudica principalmente:",[
  ["A precisão (erro padrão) e a estabilidade dos coeficientes individuais.",true,"Os coeficientes ficam incertos e podem trocar de sinal com pequenas mudanças na amostra."],
  ["O cálculo da média dos preços.",false,"A média não depende das regressoras."],
  ["A digitação dos dados.",false,"Não tem relação."],
  ["O número de ofertas coletadas.",false,"Não altera o tamanho da amostra."]],{termo:"epCoef"}),
 V("VIF igual a 1 indica que a variável não tem relação linear com as demais regressoras.",true,"R² auxiliar zero → VIF = 1: nenhuma inflação.",{termo:"epCoef"}),
 V("VIF alto obriga, pela estatística, a excluir a variável do modelo.",false,"É indicação para investigar, não regra de exclusão. A decisão considera o sentido de mercado.",{termo:"epCoef"})]},
/* 7 · Influência */
r=>{const n=int(r,20,60),k=int(r,2,5),n2=int(r,20,50);return[
 C("Seu modelo tem n = "+n+" dados. Você vai usar a referência exploratória 4/n para a distância de Cook.","Qual é o valor de referência?",4/n,
  ["Referência = 4 ÷ n = 4 ÷ "+n+" = "+br(4/n,4)+".","Dados acima disso merecem conferência da fonte, não exclusão automática."],{termo:"residuo",tolAbs:0.0006}),
 C("Um modelo com k = "+k+" variáveis (mais o intercepto) e n = "+n2+" dados.","Qual é a alavancagem média, (k + 1) ÷ n?",(k+1)/n2,
  ["Parâmetros: k + 1 = "+(k+1)+".","Alavancagem média = "+(k+1)+" ÷ "+n2+" = "+br((k+1)/n2,4)+".","Dados com alavancagem bem acima disso (2 ou 3 vezes) têm características atípicas: confira."],{termo:"residuo",tolAbs:0.0006}),
 M("Um dado tem Cook = 0,9. Na conferência, o preço digitado foi R$ 3.500.000, mas o anúncio diz R$ 350.000. O que fazer?",[
  ["Corrigir o valor conforme a fonte, registrar a correção e rodar o modelo de novo.",true,"Erro de digitação comprovado se corrige com base na fonte. Fica rastreável."],
  ["Excluir o dado sem registro.",false,"Havia um dado válido; bastava corrigir, e com registro."],
  ["Manter, porque Cook alto é normal.",false,"Cook alto acompanhado de erro comprovado exige correção."],
  ["Excluir todos os dados com Cook acima de 0,1.",false,"Exclusão em massa sem conferência descaracteriza a amostra."]],{termo:"residuo"}),
 M("Outro dado com Cook alto foi conferido: está correto, é um apartamento com vista única. O que fazer?",[
  ["Avaliar se ele é comparável ao avaliando; testar o modelo com e sem ele e justificar a decisão no laudo.",true,"Dado verdadeiro e influente exige julgamento técnico e transparência sobre o efeito."],
  ["Excluir sempre, porque influencia o modelo.",false,"Excluir dado verdadeiro só porque incomoda é escolher o resultado."],
  ["Duplicar o dado para equilibrar.",false,"Duplicar dados é manipulação."],
  ["Trocar o preço dele pela média.",false,"Alterar dado real é manipulação."]],{termo:"residuo"}),
 V("Alavancagem alta significa, necessariamente, que o dado está errado.",false,"Significa característica afastada das demais (por exemplo, área muito maior). Pode ser dado correto.",{termo:"residuo"}),
 V("A distância de Cook combina o tamanho do resíduo e a alavancagem do dado.",true,"Por isso mede o efeito de retirar o dado sobre o ajuste inteiro.",{termo:"residuo"})]},
/* 8 · Transformações */
r=>{const b=int(r,6,15)/1000,l=int(r,1290,1340)/100;return[
 C("Seu modelo usa ln(preço). O coeficiente da área é "+br(b,3)+".","Em quanto, em %, o preço muda a cada m² a mais? Use 2 casas decimais.",(Math.exp(b)-1)*100,
  ["Em ln(preço), o efeito percentual é (e^coeficiente − 1) × 100.","e^"+br(b,3)+" = "+br(Math.exp(b),5)+".","(" +br(Math.exp(b),5)+" − 1) × 100 = "+br((Math.exp(b)-1)*100)+"% por m².","Para coeficientes pequenos, fica perto do próprio coeficiente × 100."],{termo:"coef",tolAbs:0.01,formula:"% = (e^b − 1) × 100"}),
 C("Para o avaliando, o modelo em ln(preço) deu ln(preço) = "+br(l,2)+".","Qual o preço em reais na escala original (mediana estimada)? Use =EXP("+br(l,2)+").",Math.exp(l),
  ["Volte da escala log com a exponencial: e^"+br(l,2)+".","= R$ "+br(Math.exp(l),0)+".","Atenção: retransformar o ln dá a mediana estimada, não automaticamente a média."],{termo:"coef",tol:0.005}),
 M("A variável vagas tem imóveis com zero vaga e você quer usar ln(vagas). O que fazer?",[
  ["Não aplicar ln diretamente: ln(0) não existe. Use a variável sem transformação, uma dicotômica ou outra forma justificada.",true,"A transformação precisa ser definida para todos os dados e ter sentido técnico."],
  ["Aplicar ln e apagar os imóveis sem vaga.",false,"Apagar dados para caber na transformação distorce a amostra."],
  ["Trocar zero por 0,0001.",false,"Gera valores enormes e negativos de ln, sem sentido de mercado."],
  ["O Excel resolve sozinho.",false,"LN(0) retorna erro no Excel."]],{termo:"coef"}),
 M("Por que transformar o preço em ln(preço)?",[
  ["Quando a dispersão cresce com o valor ou a relação é proporcional: o ln tende a estabilizar a variância e linearizar.",true,"É o motivo mais comum: imóveis caros variam mais em reais que os baratos."],
  ["Para deixar o R² sempre mais alto.",false,"Não há garantia, e R² entre escalas diferentes não se compara direto."],
  ["Porque a norma obriga.",false,"A transformação é escolha técnica justificada, não obrigação."],
  ["Para esconder dados atípicos.",false,"Transformação não é para esconder problema."]],{termo:"residuo"}),
 V("Em ln(preço), um coeficiente de 0,01 para a área equivale a cerca de +1% no preço por m².",true,"(e^0,01 − 1) × 100 ≈ 1,005%.",{termo:"coef"}),
 V("Pode-se aplicar ln a valores negativos se forem poucos.",false,"O logaritmo só existe para valores positivos.",{termo:"coef"})]},
/* 9 · Intervalos */
r=>{const n=int(r,8,25),s=int(r,40,90)*10,m=int(r,48,70)*100,ep=s/Math.sqrt(n),t=T80[n-1];return[
 C("Você homogeneizou "+n+" dados e obteve média "+br(m,0)+" R$/m² e desvio-padrão "+br(s,0)+" R$/m².","Qual o erro padrão da média, em R$/m²?",ep,
  ["EP = s ÷ √n.","√"+n+" = "+br(Math.sqrt(n),4)+".","EP = "+br(s,0)+" ÷ "+br(Math.sqrt(n),4)+" = "+br(ep)+" R$/m²."],{termo:"erroPadrao",tol:0.01,formula:"EP = s ÷ √n"}),
 C("Mesmos dados (n = "+n+", EP = "+br(ep)+"). O laudo pede o intervalo de confiança de 80% para a média.","Qual a margem (t × EP), em R$/m²? Use =INV.T.BC(0,2;"+(n-1)+") para o t.",t*ep,
  ["gl = n − 1 = "+(n-1)+".","t = INV.T.BC(0,2;"+(n-1)+") = "+br(t,4)+".","Margem = "+br(t,4)+" × "+br(ep)+" = "+br(t*ep)+".","Intervalo: "+br(m-t*ep)+" a "+br(m+t*ep)+" R$/m².","No Excel, direto: =INT.CONFIANÇA.T(0,2;"+s+";"+n+")."],{termo:"ic",tol:0.01,formula:"margem = t × EP"}),
 M("O intervalo de 80% da média ficou de 4.800 a 5.400 R$/m². Qual frase vai para o laudo?",[
  ["Estimativa central de 5.100 R$/m², com intervalo de confiança de 80% de 4.800 a 5.400 R$/m², obtido por método que acerta a média em 80% das aplicações.",true,"Interpretação correta: a confiança é do método. A estimativa central é o meio do intervalo."],
  ["Há 80% de chance de o valor real estar entre 4.800 e 5.400.",false,"Frase comum, mas imprecisa: a probabilidade se refere ao método, não a este intervalo específico."],
  ["80% das ofertas estão entre 4.800 e 5.400.",false,"Isso descreveria as ofertas, não a incerteza da média."],
  ["O valor de mercado é 5.400, o limite superior.",false,"O limite superior não é o valor; a estimativa central é."]],{termo:"ic"}),
 M("Para estreitar o intervalo sem baixar o nível de confiança, o que mais ajuda?",[
  ["Aumentar a amostra de dados realmente comparáveis e melhorar a homogeneidade.",true,"Mais dados diminuem o EP (÷ √n); dados mais parecidos diminuem s."],
  ["Trocar a t pela normal.",false,"Isso estreita o intervalo de forma indevida com amostra pequena."],
  ["Excluir os dados que alargam o intervalo.",false,"Excluir para melhorar o resultado é manipulação."],
  ["Arredondar o desvio-padrão para baixo.",false,"Alterar números calculados é manipulação."]],{termo:"erroPadrao"}),
 V("O intervalo de predição para um imóvel isolado é mais largo que o intervalo de confiança da média.",true,"A predição soma a incerteza da média e a variação de cada imóvel.",{termo:"ic"}),
 V("Usar 1,28 (normal) em vez da t com 6 dados deixa o intervalo mais largo do que o correto.",false,"Deixa mais estreito: a t com poucos gl tem valor crítico maior que 1,28.",{termo:"distT"})]}
];
function embaralhar(r,l){const a=l.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const bancos={estatistica:AULAS};
function prova(i,seed,banco,legado=false){const B=bancos[banco||"estatistica"],r=rng(seed*1009+i*7919+1);r.legado=legado;const qs=B[i](r);
  return qs.map(q=>q.tipo==="mc"?{...q,opcoes:embaralhar(r,q.opcoes)}:q)}
function corrigir(qs,resp){const res=qs.map((q,k)=>{const a=resp[k];
    if(q.tipo==="calc")return confere(q,a);
    if(q.tipo==="mc")return a!=null&&q.opcoes[a]?.[1]===true;
    return a===(q.certo?"V":"F")});
  const ac=res.filter(Boolean).length;return{res,acertos:ac,nota:Math.round(ac/qs.length*100)/10,aprovado:ac/qs.length*10>7}}
const api={AULAS,T80,prova,corrigir,parse,confere,rng,br,mostra,bancos,H:{C,M,V,int,pick,soma,media,dp,br,rng}};
if(typeof module!=="undefined"){module.exports=api;return}
/* ---------- tela ---------- */
const h=(tag,cls,txt)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e};
let instance=0;
function montar(alvo,i,est,salvar,aoAprovar,banco,opc){opc=opc||{};
  const prefix="ap-"+(++instance)+"-";
  est.pratica||={};if(!est.pratica[i]){est.pratica[i]={seed:1,resp:{},edicao:2};salvar()}const P=est.pratica[i];
  // Não reinterpretar respostas de uma tentativa iniciada com o banco anterior.
  if(!P.corrigido&&!Object.keys(P.resp||{}).length)P.edicao=2;
  const qs=prova(i,P.seed,banco,P.edicao!==2),box=h("section","ap-box");
  const NQ=qs.length,nc=qs.filter(q=>q.tipo==="calc").length,nm=qs.filter(q=>q.tipo==="mc").length,nv=NQ-nc-nm,min=Math.floor(NQ*0.7)+1;
  box.append(h("h3",null,opc.titulo||"Avaliação prática · "+NQ+" questões"),h("p","ap-intro",opc.intro||"Situações do dia a dia do avaliador. "+nc+" cálculos (os números mudam a cada tentativa), "+nm+" de múltipla escolha e "+nv+" de verdadeiro ou falso. Aprovação: "+min+" de "+NQ+" (nota acima de 7). A correção explica cada resposta."));
  const termo=id=>{const t=window.Glossario?.porId?.[id];if(!t)return null;const a=h("button","ap-termo","Revisar no dicionário: "+t.termo);a.type="button";a.onclick=()=>{const c=window.Glossario.cartao(t,true);a.replaceWith(c)};return a};
  const fb=[];
  qs.forEach((q,k)=>{const f=h("fieldset","ap-q");f.append(h("legend",null,(k+1)+" · "+(q.tipo==="calc"?"Cálculo":q.tipo==="mc"?"Múltipla escolha":"Verdadeiro ou falso")));
    if(q.tipo==="calc"){f.append(h("p",null,q.enunciado),h("p","ap-pede",q.pede));const l=h("label",null,"Sua resposta ");const inp=h("input");inp.inputMode="decimal";inp.value=P.resp[k]??"";inp.name="q"+k;
      inp.oninput=()=>{P.resp[k]=inp.value;salvar()};l.append(inp);f.append(l);
      if(q.formula){const b=h("button","ap-dica","Mostrar a fórmula");b.type="button";b.onclick=()=>b.replaceWith(h("p","ap-formula","Fórmula: "+q.formula));f.append(b)}}
    else if(q.tipo==="mc"){f.append(h("p",null,q.enunciado));q.opcoes.forEach((o,j)=>{const l=h("label","ap-op");const inp=h("input");inp.type="radio";inp.name=prefix+"q"+k;inp.value=j;inp.checked=P.resp[k]===j;inp.onchange=()=>{P.resp[k]=j;salvar()};l.append(inp," "+o[0]);f.append(l)})}
    else{f.append(h("p",null,"“"+q.afirmacao+"”"));for(const v of ["V","F"]){const l=h("label","ap-op");const inp=h("input");inp.type="radio";inp.name=prefix+"q"+k;inp.value=v;inp.checked=P.resp[k]===v;inp.onchange=()=>{P.resp[k]=v;salvar()};l.append(inp," "+(v==="V"?"Verdadeiro":"Falso"));f.append(l)}}
    const o=h("div","ap-fb");o.hidden=true;fb.push(o);f.append(o);box.append(f)});
  const go=h("button","ap-corrigir","Corrigir e ver minha nota");go.type="button";
  const out=h("p","ap-nota");out.setAttribute("role","status");
  const nova=h("button","ap-nova","Refazer com outros números");nova.type="button";nova.hidden=true;
  nova.onclick=()=>{est.pratica[i]={edicao:2,seed:(P.seed||1)+1,resp:{},hist:P.hist||[],aprovado:P.aprovado};salvar();const n=montar(alvo,i,est,salvar,aoAprovar,banco,opc);box.replaceWith(n);n.querySelector("h3").scrollIntoView({block:"start"})};
  const mostrar=c=>{go.disabled=true;box.querySelectorAll("input").forEach(inp=>inp.disabled=true);qs.forEach((q,k)=>{const o=fb[k];o.replaceChildren();o.hidden=false;const ok=c.res[k];o.className="ap-fb "+(ok?"ok":"erro");
      o.append(h("b",null,ok?"Correto.":"Ainda não."));
      if(q.tipo==="calc"){o.append(h("p",null,"Resposta: "+mostra(q)+(P.resp[k]?" · você respondeu "+P.resp[k]:"")));const ol=h("ol");q.passos.forEach(p=>ol.append(h("li",null,p)));o.append(h("p",null,"Como resolver:"),ol)}
      else if(q.parecer){
        const correta=q.opcoes.find(op=>op[1]);
        if(!ok)o.append(h("p",null,"Confira a alternativa “"+correta[0]+"”"));
        o.append(h("p",null,q.parecer));
      }
      else if(q.tipo==="mc"){q.opcoes.forEach((op,j)=>{const p=h("p","ap-exp"+(op[1]?" certa":"")+(P.resp[k]===j?" marcada":""));p.append(h("b",null,(op[1]?"✔ ":"✘ ")+(P.resp[k]===j?"(sua escolha) ":"")),op[0]+" — "+op[2]);o.append(p)})}
      else o.append(h("p",null,"A afirmação é "+(q.certo?"VERDADEIRA":"FALSA")+". "+q.porque));
      const t=termo(q.termo);if(t&&!ok)o.append(t)});
    out.textContent="Nota "+br(c.nota,1).replace(",0","")+"/10 · "+c.acertos+" de "+NQ+". "+(c.aprovado?"Aprovado nesta aula.":"Revise as explicações e refaça com outros números.");
    nova.hidden=false;nova.textContent=c.aprovado?"Treinar de novo com outros números":"Refazer com outros números"};
  go.onclick=()=>{const falta=qs.findIndex((_,k)=>P.resp[k]==null||P.resp[k]==="");if(falta>=0){out.textContent="Responda a questão "+(falta+1)+" antes de corrigir.";fb[falta].parentElement.scrollIntoView({block:"center"});return}
    const c=corrigir(qs,P.resp);P.nota=c.nota;P.aprovado=c.aprovado||P.aprovado;P.corrigido=true;(P.hist||=[]).push({nota:c.nota,at:Date.now(),seed:P.seed});salvar();mostrar(c);if(c.aprovado)aoAprovar?.(c)};
  box.append(go,out,nova);
  if(P.corrigido)mostrar(corrigir(qs,P.resp));
  return box}
window.AvaliacaoPratica={montar,prova,corrigir,bancos,H:api.H};
})();
