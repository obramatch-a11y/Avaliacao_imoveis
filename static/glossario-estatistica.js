/* Dicionário de estatística com exemplo resolvido (Academia).
   Um único exemplo fictício atravessa todos os termos, para o aluno ver os números se ligando.
   Todos os números foram conferidos com scipy/statsmodels (tests/test_glossario_estatistica.py).
   Fontes externas: só páginas consultadas em 17/12/2026. Texto próprio; não reproduz as fontes. */
(()=>{
"use strict";
const AMOSTRA="Seis ofertas fictícias de apartamentos no mesmo bairro, em preço unitário (R$/m²): 5.200 · 5.600 · 5.800 · 6.000 · 6.300 · 6.900.";
const REG="Seis apartamentos fictícios, área (m²) → preço (R$ mil): 50 → 300 · 60 → 345 · 65 → 370 · 70 → 390 · 80 → 445 · 95 → 520.";
const F={
  ufrgs:["Livro aberto de Probabilidade e Estatística da UFRGS · cap. 5, Inferência para dados numéricos","https://www.ufrgs.br/probabilidade-estatistica/livro/livro_completo/ch5-inf-num.html"],
  uspT:["USP, Faculdade de Saúde Pública · Distribuição t de Student (apostila de Bioestatística)","https://edisciplinas.usp.br/mod/resource/view.php?id=4680038"],
  uspEP:["USP · Erro-padrão da média e da proporção (material didático)","https://midia.atp.usp.br/plc/plc0503/impressos/plc0503_04.pdf"],
  msInvt:["Microsoft · Função INVT (valor t bicaudal, com exemplo)","https://support.microsoft.com/pt-br/Excel/functions/tinv-function"],
  msRef:["Microsoft · Funções estatísticas do Excel (referência)","https://support.microsoft.com/pt-br/Excel/statistical-functions-reference"],
  msF:["Microsoft · Função DIST.F.CD","https://support.microsoft.com/pt-br/Excel/functions/f-dist-rt-function"],
  omniP:["Omni Calculator · Valor-p (unicaudal e bicaudal)","https://www.omnicalculator.com/pt/estatistica/valor-p"],
  fm2sH:["FM2S · Teste de hipótese, unicaudal e bicaudal","https://fm2s.com.br/blog/teste-de-hipotese"],
  fm2sG:["FM2S · Graus de liberdade","https://www.fm2s.com.br/blog/graus-de-liberdade/amp"]
};
const T=[
{id:"media",termo:"Média e mediana",
 simples:"Média é a soma de todos os valores dividida pela quantidade. Mediana é o valor do meio depois de colocar tudo em ordem.",
 analogia:"Média é dividir a conta do restaurante igualmente entre todos. Mediana é a pessoa do meio quando a turma se enfileira por altura: se entrar um jogador de basquete, a média de altura sobe, a pessoa do meio quase não muda.",
 importa:"É o ponto de partida do preço típico da região. Uma cobertura muito cara puxa a média para cima, mas mexe pouco na mediana. Se as duas ficam muito distantes, investigue a amostra antes de seguir.",
 exemplo:AMOSTRA,
 passos:["Some: 5.200 + 5.600 + 5.800 + 6.000 + 6.300 + 6.900 = 35.800.","Divida pela quantidade: 35.800 ÷ 6 = 5.966,67 R$/m². Essa é a média.","Para a mediana, ordene (já está) e pegue o meio. Com 6 valores há dois no meio: (5.800 + 6.000) ÷ 2 = 5.900 R$/m²."],
 excel:{plan:"amostra",passos:[{"onde": "C2", "f": "=MÉDIA(A2:A7)", "en": "=AVERAGE(A2:A7)", "res": "5.966,67", "v": 5966.6667},{"onde": "C3", "f": "=MED(A2:A7)", "en": "=MEDIAN(A2:A7)", "res": "5.900", "v": 5900}]},
 erro:"Adotar a média sem olhar os valores: uma única oferta errada (um zero a mais no preço) muda tudo.",
 fontes:["ufrgs"],rel:["desvio"]},
{id:"desvio",termo:"Desvio-padrão (s)",
 simples:"Mede o quanto, em geral, cada valor se afasta da média. Desvio-padrão pequeno: ofertas parecidas. Grande: ofertas espalhadas.",
 analogia:"Dois bairros com a mesma média de R$ 6.000/m²: num, todos os prédios custam perto disso; no outro, há de R$ 3.000 a R$ 9.000. A média é igual, o desvio-padrão não.",
 importa:"É a matéria-prima do erro padrão e dos intervalos. Mercado muito espalhado gera valor menos preciso.",
 exemplo:AMOSTRA,
 passos:["Tire a média (5.966,67) de cada valor: −766,67 · −366,67 · −166,67 · +33,33 · +333,33 · +933,33. Repare que somam zero.","Eleve ao quadrado (para os negativos não cancelarem os positivos) e some: 1.733.333,33.","Divida por n − 1 = 5 (veja graus de liberdade): 346.666,67. Isso é a variância.","Tire a raiz: s = 588,78 R$/m².","Em relação à média: 588,78 ÷ 5.966,67 ≈ 9,9% (coeficiente de variação)."],
 excel:{plan:"amostra",passos:[{"onde": "C2", "f": "=DESVPAD.A(A2:A7)", "en": "=STDEV.S(A2:A7)", "res": "588,78", "v": 588.784, "nota": "Esta é a função certa para amostra: divide por n − 1."},{"onde": "C3", "f": "=C2/MÉDIA(A2:A7)", "en": "=C2/AVERAGE(A2:A7)", "res": "0,0987 (formate a célula como porcentagem: 9,9%)", "v": 0.09868, "nota": "É o coeficiente de variação."},{"onde": "C4", "f": "=DESVPAD.P(A2:A7)", "en": "=STDEV.P(A2:A7)", "res": "537,50", "v": 537.4838, "nota": "Só para comparar: DESVPAD.P divide por n e dá um valor menor. Não use com amostra de mercado."}]},
 erro:"Confundir desvio-padrão com erro padrão. O desvio-padrão fala das ofertas; o erro padrão fala da média.",
 fontes:["ufrgs"],rel:["media","erroPadrao","gl"]},
{id:"erroPadrao",termo:"Erro padrão da média",
 simples:"Diz o quanto a média que você calculou poderia mudar se você coletasse outras 6 ofertas do mesmo mercado. É a incerteza da média, não das ofertas.",
 analogia:"Pese um saco de cimento: ele pode vir com 49 ou 51 kg. Pese 6 e tire a média: ela varia bem menos que um saco sozinho. Com 24 sacos, menos ainda. O erro padrão mede essa variação da média.",
 importa:"É dele que saem o intervalo de confiança e a precisão do valor no laudo. Ele cai quando a amostra cresce.",
 exemplo:AMOSTRA,
 formula:"EP = s ÷ √n",
 passos:["Desvio-padrão: s = 588,78 (veja o termo anterior).","Raiz do tamanho da amostra: √6 = 2,449.","Divida: 588,78 ÷ 2,449 = 240,37 R$/m².","Leitura: a média de 5.966,67 tem incerteza da ordem de 240 R$/m². Para virar um intervalo, multiplica-se por um valor da distribuição t.","Efeito da amostra: com 24 ofertas e o mesmo s, EP = 588,78 ÷ √24 = 120,19. Quatro vezes mais dados cortam o erro pela metade."],
 excel:{plan:"amostra",passos:[{"onde": "C2", "f": "=DESVPAD.A(A2:A7)", "en": "=STDEV.S(A2:A7)", "res": "588,78", "v": 588.784},{"onde": "C3", "f": "=RAIZ(CONT.NÚM(A2:A7))", "en": "=SQRT(COUNT(A2:A7))", "res": "2,449", "v": 2.44949, "nota": "CONT.NÚM conta as células com número: 6."},{"onde": "C4", "f": "=C2/C3", "en": "=C2/C3", "res": "240,37", "v": 240.371, "nota": "Esse é o erro padrão da média."}]},
 erro:"Dizer que as ofertas estão a ±240 da média. Quem descreve as ofertas é o desvio-padrão (±589).",
 fontes:["uspEP","ufrgs"],rel:["desvio","ic","epCoef"]},
{id:"gl",termo:"Graus de liberdade (gl)",
 simples:"Quantos dados continuam \"livres\" depois que você usou os próprios dados para calcular alguma coisa.",
 analogia:"Se eu disser que 6 números têm média 5.966,67, você pode escolher 5 deles como quiser. O sexto fica obrigado a fechar a conta. Sobram 5 graus de liberdade.",
 importa:"Escolhem qual curva t usar. Poucos graus de liberdade deixam a curva mais aberta e o intervalo mais largo. Na regressão, cada variável a mais consome um grau.",
 exemplo:"Média de 6 ofertas; regressão com 6 dados e 1 variável.",
 passos:["Média de uma amostra: gl = n − 1 = 6 − 1 = 5.","Regressão: gl = n − k − 1, onde k é o número de variáveis e o 1 é o intercepto.","Com 6 dados e só a área: 6 − 1 − 1 = 4.","Com 6 dados e 3 variáveis: 6 − 3 − 1 = 2. Quase nada sobra para estimar o erro: por isso a norma e o app cobram amostra mínima em relação ao número de variáveis."],
 excel:{plan:"reg",passos:[{"onde": "D2", "f": "=CONT.NÚM(B2:B7)-1-1", "en": "=COUNT(B2:B7)-1-1", "res": "4", "v": 4, "nota": "Regressão com 6 dados e 1 variável: n − k − 1 = 6 − 1 − 1."},{"onde": "D3", "f": "=CONT.NÚM(B2:B7)-1", "en": "=COUNT(B2:B7)-1", "res": "5", "v": 5, "nota": "Para a média de uma amostra de 6 dados: n − 1."}]},
 erro:"Acrescentar variáveis até o R² subir, sem ver que os graus de liberdade acabaram.",
 fontes:["fm2sG"],rel:["distT","desvio"]},
{id:"distT",termo:"Distribuição t de Student",
 simples:"Uma curva em forma de sino, parecida com a normal, mas com as pontas (caudas) mais altas. Ela é usada quando a amostra é pequena e o desvio-padrão verdadeiro do mercado é desconhecido, que é o caso de quase toda avaliação.",
 analogia:"A normal é uma régua para quem conhece o mercado inteiro. A t é a mesma régua com uma folga de segurança, porque você estimou o desvio-padrão com poucos dados. Quanto mais dados, menor a folga.",
 importa:"Dá o multiplicador (valor crítico) do intervalo de confiança e o p-valor dos coeficientes. Usar a normal no lugar dela, com amostra pequena, estreita o intervalo além do que os dados permitem.",
 historia:"Foi publicada em 1908 por W. S. Gosset, que assinava como \"Student\".",
 grafico:true,
 exemplo:"Valor crítico para 80% de confiança, bicaudal (10% em cada ponta).",
 passos:["gl = 4 → t = 1,533","gl = 5 → t = 1,476","gl = 10 → t = 1,372","gl = 30 → t = 1,310","Normal (infinitos gl) → 1,282","Repare: quanto menos dados, maior o multiplicador e mais largo o intervalo. Acima de uns 30 gl a diferença para a normal fica pequena."],
 excel:{plan:null,passos:[{"onde": "C2", "f": "=INV.T.BC(0,2;5)", "en": "=T.INV.2T(0.2,5)", "res": "1,476", "v": 1.47588, "nota": "O 0,2 é a soma das duas pontas (10% + 10%): 80% de confiança. O 5 são os graus de liberdade."},{"onde": "C3", "f": "=INV.T.BC(0,2;10)", "en": "=T.INV.2T(0.2,10)", "res": "1,372", "v": 1.37218, "nota": "Com mais graus de liberdade, o valor cai."},{"onde": "C4", "f": "=INV.T.BC(0,2;1000)", "en": "=T.INV.2T(0.2,1000)", "res": "1,282", "v": 1.28232, "nota": "Com muitos graus de liberdade, chega perto da normal (1,282)."}]},
 erro:"Pôr 0,1 em INV.T.BC achando que é 10% de cada lado. A função já é bicaudal: 0,1 significa 5% de cada lado (90% de confiança).",
 fontes:["uspT","ufrgs","msInvt"],rel:["gl","bicaudal","ic"]},
{id:"confianca",termo:"Nível de confiança e significância (α)",
 simples:"Confiança é quanto você quer acertar; significância (α) é o risco de erro que você aceita. Somam 100%: 80% de confiança ↔ α = 20%.",
 analogia:"É como a margem de segurança num projeto estrutural: você escolhe antes quanto risco aceita, e o cálculo se ajusta a isso.",
 importa:"O app calcula o intervalo de confiança da avaliação em 80% e confere a significância dos regressores com limites de 10%, 20% e 30% (graus III, II e I), conforme a matriz da NBR 14653-2 usada no produto. Confira na sua cópia da norma.",
 exemplo:"Mesma amostra das seis ofertas.",
 passos:["80% de confiança → α = 0,20 → 10% em cada ponta da curva t.","95% de confiança → α = 0,05 → 2,5% em cada ponta.","Mais confiança = multiplicador maior = intervalo mais largo. Não existe almoço grátis: para ter certeza maior, você aceita um intervalo menos preciso."],
 excel:{plan:null,passos:[{"onde": "C2", "f": "=INV.T.BC(0,2;5)", "en": "=T.INV.2T(0.2,5)", "res": "1,476", "v": 1.47588, "nota": "Confiança de 80%: α = 0,2."},{"onde": "C3", "f": "=INV.T.BC(0,05;5)", "en": "=T.INV.2T(0.05,5)", "res": "2,571", "v": 2.57058, "nota": "Confiança de 95%: α = 0,05."}]},
 erro:"Achar que 95% é \"melhor\" sempre. O nível é uma escolha; no laudo, siga o que a norma e o trabalho pedem.",
 fontes:["fm2sH"],rel:["ic","pvalor","bicaudal"]},
{id:"bicaudal",termo:"Teste bicaudal e unicaudal",
 simples:"Bicaudal pergunta \"é diferente?\", para mais ou para menos, e divide o risco α entre as duas pontas da curva. Unicaudal pergunta só um lado (\"é maior?\" ou \"é menor?\") e põe todo o α numa ponta.",
 analogia:"Um fiscal que confere se o saco tem 50 kg reclama se vier mais leve ou mais pesado: bicaudal. Um cliente só reclama se vier mais leve: unicaudal.",
 importa:"Nos coeficientes da regressão o teste é bicaudal, porque o efeito pode ser positivo ou negativo. O mesmo dado pode passar num teste e não no outro, por isso o tipo é escolhido antes de olhar o resultado.",
 grafico:true,
 exemplo:AMOSTRA+" Pergunta: a média é diferente de R$ 5.500/m² (valor de uma pesquisa antiga)?",
 passos:["Estatística t = (média − valor de referência) ÷ erro padrão = (5.966,67 − 5.500) ÷ 240,37 = 1,94.","gl = 5.","Bicaudal (\"é diferente?\"): p = 0,110. É a área das duas pontas além de −1,94 e +1,94.","Unicaudal (\"é maior?\"): p = 0,055. Só a ponta da direita, metade do anterior.","Com α = 10%: bicaudal não rejeita (0,110 > 0,10); unicaudal rejeitaria (0,055 < 0,10). Mesmos números, conclusões diferentes."],
 excel:{plan:"amostra",passos:[{"onde": "C2", "f": "=(MÉDIA(A2:A7)-5500)/(DESVPAD.A(A2:A7)/RAIZ(CONT.NÚM(A2:A7)))", "en": "=(AVERAGE(A2:A7)-5500)/(STDEV.S(A2:A7)/SQRT(COUNT(A2:A7)))", "res": "1,94", "v": 1.9419, "nota": "É a estatística t: (média − 5.500) ÷ erro padrão."},{"onde": "C3", "f": "=DIST.T.BC(C2;5)", "en": "=T.DIST.2T(C2,5)", "res": "0,110", "v": 0.10987, "nota": "p bicaudal (as duas pontas)."},{"onde": "C4", "f": "=DIST.T.CD(C2;5)", "en": "=T.DIST.RT(C2,5)", "res": "0,055", "v": 0.05493, "nota": "p unicaudal (só a ponta da direita)."}]},
 erro:"Trocar para unicaudal depois de ver que o bicaudal não passou. Isso é ajustar o teste ao resultado.",
 fontes:["fm2sH","omniP","msRef"],rel:["pvalor","distT","tCoef"]},
{id:"pvalor",termo:"p-valor",
 simples:"Suponha que não exista efeito nenhum (a hipótese nula). O p-valor é a chance de, mesmo assim, aparecer um resultado tão afastado quanto o seu, ou mais. p pequeno: difícil explicar só pelo acaso.",
 analogia:"Você joga uma moeda 10 vezes e dá 9 caras. Se a moeda fosse honesta, isso seria raro: p baixo, você desconfia da moeda.",
 importa:"Na regressão, o p-valor de cada variável mostra se ela contribui além do acaso. O app compara o maior p-valor dos regressores com os limites de 10%, 20% e 30%.",
 exemplo:"Teste da média contra R$ 5.500/m² (termo anterior) e coeficiente da área na regressão.",
 passos:["Média contra 5.500: p bicaudal = 0,110. Em 11% das amostras de um mercado com média 5.500 apareceria diferença assim. Não é raro o bastante para α = 10%.","Área na regressão: p ≈ 0,0000007. Quase impossível ver uma inclinação assim se a área não influenciasse o preço.","Regra: p menor que α → rejeita a hipótese nula (há efeito). p maior → os dados não bastam para afirmar."],
 excel:{plan:"reg",passos:[{"onde": "D2", "f": "=INCLINAÇÃO(B2:B7;A2:A7)", "en": "=SLOPE(B2:B7,A2:A7)", "res": "4,92", "v": 4.92, "nota": "O coeficiente da área."},{"onde": "D3", "f": "=EPADYX(B2:B7;A2:A7)/RAIZ(DESVQ(A2:A7))", "en": "=STEYX(B2:B7,A2:A7)/SQRT(DEVSQ(A2:A7))", "res": "0,0917", "v": 0.09166, "nota": "O erro padrão do coeficiente."},{"onde": "D4", "f": "=D2/D3", "en": "=D2/D3", "res": "53,7", "v": 53.676, "nota": "A estatística t."},{"onde": "D5", "f": "=DIST.T.BC(ABS(D4);4)", "en": "=T.DIST.2T(ABS(D4),4)", "res": "0,0000007 (o Excel pode mostrar 7,0E-07)", "v": 7e-07, "nota": "O p-valor bicaudal, com gl = 4."}]},
 erro:"Ler p = 0,11 como \"11% de chance de a hipótese ser verdadeira\". Não é isso: é a chance do dado, supondo a hipótese.",
 fontes:["omniP","fm2sH"],rel:["bicaudal","tCoef","confianca"]},
{id:"ic",termo:"Intervalo de confiança",
 simples:"Uma faixa em volta da estimativa que leva em conta a incerteza: estimativa ± multiplicador t × erro padrão.",
 analogia:"Em vez de dizer \"o terreno tem 300 m²\", o topógrafo diz \"300 m², com tolerância de ±2 m²\". O intervalo é a tolerância da sua média.",
 importa:"O app usa a amplitude do intervalo de 80% em relação ao valor central para enquadrar a precisão da avaliação.",
 exemplo:AMOSTRA,
 formula:"IC = média ± t × EP",
 passos:["Média 5.966,67; erro padrão 240,37; gl 5.","80%: t = 1,476. Margem = 1,476 × 240,37 = 354,76.","Intervalo de 80%: 5.966,67 − 354,76 = 5.611,91 até 5.966,67 + 354,76 = 6.321,43 R$/m².","Amplitude relativa: (6.321,43 − 5.611,91) ÷ 5.966,67 = 11,9%.","Em 95%: t = 2,571, margem 617,89, intervalo de 5.348,78 a 6.584,56. Mais confiança, faixa mais larga.","Se você usasse a normal (1,282) com 6 dados, a margem cairia para 308: um intervalo otimista demais."],
 excel:{plan:"amostra",passos:[{"onde": "C2", "f": "=INT.CONFIANÇA.T(0,2;DESVPAD.A(A2:A7);6)", "en": "=CONFIDENCE.T(0.2,STDEV.S(A2:A7),6)", "res": "354,76", "v": 354.76, "nota": "É a margem (t × erro padrão). O 0,2 é o α do nível de 80%; o 6 é o número de dados."},{"onde": "C3", "f": "=MÉDIA(A2:A7)-C2", "en": "=AVERAGE(A2:A7)-C2", "res": "5.611,91", "v": 5611.91, "nota": "Limite inferior."},{"onde": "C4", "f": "=MÉDIA(A2:A7)+C2", "en": "=AVERAGE(A2:A7)+C2", "res": "6.321,43", "v": 6321.43, "nota": "Limite superior."}]},
 erro:"Dizer que \"há 80% de chance de o valor real estar no intervalo\". O correto: o método, repetido muitas vezes, acerta em 80% das vezes.",
 fontes:["ufrgs","uspEP","msRef"],rel:["erroPadrao","distT","confianca"]},
{id:"coef",termo:"Coeficiente da regressão",
 simples:"É o número que diz quanto o preço muda quando a variável aumenta uma unidade, mantidas as outras iguais.",
 analogia:"É o \"preço do m² a mais\" que o mercado está pagando nessa amostra.",
 importa:"É o que transforma as características do avaliando em valor. Confira se o sinal faz sentido (área maior, preço maior).",
 exemplo:REG,
 passos:["Médias: área 70 m²; preço 395 mil.","Inclinação b1 = Σ(área − 70)(preço − 395) ÷ Σ(área − 70)² = 6.150 ÷ 1.250 = 4,92.","Intercepto b0 = 395 − 4,92 × 70 = 50,6.","Equação: preço = 50,6 + 4,92 × área (R$ mil). Cada m² a mais soma R$ 4,92 mil.","Para 75 m²: 50,6 + 4,92 × 75 = 419,6 mil.","O intercepto (área zero) não tem significado físico: está fora da faixa observada."],
 excel:{plan:"reg",passos:[{"onde": "D2", "f": "=INCLINAÇÃO(B2:B7;A2:A7)", "en": "=SLOPE(B2:B7,A2:A7)", "res": "4,92", "v": 4.92, "nota": "Quanto o preço sobe (R$ mil) por m² a mais."},{"onde": "D3", "f": "=INTERCEPÇÃO(B2:B7;A2:A7)", "en": "=INTERCEPT(B2:B7,A2:A7)", "res": "50,6", "v": 50.6, "nota": "O intercepto."},{"onde": "D4", "f": "=D3+D2*75", "en": "=D3+D2*75", "res": "419,6", "v": 419.6, "nota": "Preço ajustado de um apartamento de 75 m² (R$ mil)."}]},
 erro:"Usar a equação para áreas muito fora da amostra (extrapolação).",
 fontes:["ufrgs"],rel:["epCoef","residuo"]},
{id:"residuo",termo:"Resíduo",
 simples:"É o que o modelo errou em cada dado: valor observado menos valor ajustado pela equação.",
 analogia:"É a diferença entre a medida real da parede e a que estava no projeto.",
 importa:"Os resíduos mostram onde o modelo falha. Deles saem o erro padrão da regressão, os testes de normalidade e a distância de Cook.",
 exemplo:REG,
 passos:["50 m²: ajustado 50,6 + 4,92 × 50 = 296,6; observado 300; resíduo +3,4.","70 m²: ajustado 395,0; observado 390; resíduo −5,0.","Os seis resíduos: +3,4 · −0,8 · −0,4 · −5,0 · +0,8 · +2,0 (somam zero).","Soma dos quadrados dos resíduos (SQres) = 42.","Erro padrão da regressão = √(SQres ÷ gl) = √(42 ÷ 4) = 3,24 mil."],
 excel:{plan:"reg",passos:[{"onde": "C2", "f": "=INTERCEPÇÃO($B$2:$B$7;$A$2:$A$7)+INCLINAÇÃO($B$2:$B$7;$A$2:$A$7)*A2", "en": "=INTERCEPT($B$2:$B$7,$A$2:$A$7)+SLOPE($B$2:$B$7,$A$2:$A$7)*A2", "res": "296,6", "v": 296.6, "nota": "Preço ajustado do 1º apartamento. Depois clique no canto inferior direito da célula e arraste até C7 para copiar a fórmula. Os $ travam a tabela de dados.", "ate": "C7"},{"onde": "D2", "f": "=B2-C2", "en": "=B2-C2", "res": "3,4", "v": 3.4, "nota": "Resíduo = observado − ajustado. Arraste até D7: aparecem +3,4 · −0,8 · −0,4 · −5,0 · +0,8 · +2,0.", "ate": "D7"},{"onde": "F2", "f": "=SOMAQUAD(D2:D7)", "en": "=SUMSQ(D2:D7)", "res": "42", "v": 42, "nota": "Soma dos quadrados dos resíduos."},{"onde": "F3", "f": "=RAIZ(F2/4)", "en": "=SQRT(F2/4)", "res": "3,24", "v": 3.2404, "nota": "Erro padrão da regressão: o 4 são os graus de liberdade (6 − 1 − 1)."}]},
 erro:"Excluir o dado de maior resíduo sem checar a fonte. Resíduo grande é motivo para investigar, não para apagar.",
 fontes:["ufrgs"],rel:["coef","epCoef","r2"]},
{id:"epCoef",termo:"Erro padrão do coeficiente",
 simples:"É a incerteza do coeficiente. O 4,92 da área foi estimado com 6 dados; com outros 6 apartamentos sairia um número um pouco diferente. O erro padrão diz quanto.",
 analogia:"Mesma ideia do erro padrão da média, agora aplicada à inclinação da reta.",
 importa:"Entra no teste t e no intervalo do coeficiente. Áreas muito parecidas entre si, ou variáveis que andam juntas (multicolinearidade), aumentam esse erro.",
 exemplo:REG,
 formula:"EP(b1) = erro padrão da regressão ÷ √Σ(área − média)²",
 passos:["Erro padrão da regressão = 3,2404 (do resíduo).","Σ(área − 70)² = 1.250; √1.250 = 35,36.","EP(b1) = 3,2404 ÷ 35,36 = 0,0917.","Intervalo de 80% do coeficiente: 4,92 ± 1,533 × 0,0917 → 4,78 a 5,06 (gl = 4)."],
 excel:{plan:"reg",passos:[{"onde": "D2", "f": "=EPADYX(B2:B7;A2:A7)", "en": "=STEYX(B2:B7,A2:A7)", "res": "3,2404", "v": 3.24037, "nota": "Erro padrão da regressão (a função faz toda a conta dos resíduos)."},{"onde": "D3", "f": "=DESVQ(A2:A7)", "en": "=DEVSQ(A2:A7)", "res": "1.250", "v": 1250, "nota": "Soma dos quadrados dos desvios da área em relação à média."},{"onde": "D4", "f": "=D2/RAIZ(D3)", "en": "=D2/SQRT(D3)", "res": "0,0917", "v": 0.09166, "nota": "Erro padrão do coeficiente da área."}]},
 erro:"Achar que coeficiente grande é sempre importante. Importa o tamanho dele em relação ao seu erro padrão.",
 fontes:["ufrgs"],rel:["tCoef","erroPadrao"]},
{id:"tCoef",termo:"Teste t do coeficiente",
 simples:"Pergunta: esta variável influencia mesmo o preço, ou o coeficiente poderia ser zero por acaso? Compara o coeficiente com o próprio erro padrão.",
 analogia:"Se o sinal é muito maior que o ruído, você confia no sinal.",
 importa:"É o teste usado no enquadramento da significância dos regressores. É bicaudal.",
 exemplo:REG,
 formula:"t = coeficiente ÷ erro padrão do coeficiente",
 passos:["t = 4,92 ÷ 0,0917 = 53,7 com gl = 4.","p bicaudal = 0,0000007: a área claramente influencia (dados fictícios muito bem comportados).","Contraste: se o erro padrão fosse 3,5, t = 4,92 ÷ 3,5 = 1,41 e p bicaudal = 0,233. Acima de 20% e abaixo de 30%: o regressor só atenderia o limite mais folgado."],
 excel:{plan:"reg",passos:[{"onde": "D2", "f": "=INCLINAÇÃO(B2:B7;A2:A7)", "en": "=SLOPE(B2:B7,A2:A7)", "res": "4,92", "v": 4.92, "nota": "Coeficiente."},{"onde": "D3", "f": "=EPADYX(B2:B7;A2:A7)/RAIZ(DESVQ(A2:A7))", "en": "=STEYX(B2:B7,A2:A7)/SQRT(DEVSQ(A2:A7))", "res": "0,0917", "v": 0.09166, "nota": "Erro padrão do coeficiente."},{"onde": "D4", "f": "=D2/D3", "en": "=D2/D3", "res": "53,7", "v": 53.676, "nota": "Estatística t = coeficiente ÷ erro padrão."},{"onde": "D5", "f": "=DIST.T.BC(ABS(D4);4)", "en": "=T.DIST.2T(ABS(D4),4)", "res": "0,0000007 (o Excel pode mostrar 7,0E-07)", "v": 7e-07, "nota": "p bicaudal com gl = 4. Use DIST.T.BC, nunca DIST.T.CD, para coeficiente."}]},
 erro:"Usar DIST.T.CD (uma cauda) para o coeficiente: dá metade do p-valor correto.",
 fontes:["ufrgs","msRef"],rel:["epCoef","pvalor","bicaudal","anova"]},
{id:"r2",termo:"R² e R² ajustado",
 simples:"R² é a fração da variação dos preços que o modelo explica. Vai de 0 a 1. O ajustado desconta as variáveis colocadas a mais.",
 analogia:"De toda a diferença de preço entre os apartamentos, quanto a área \"explica\"?",
 importa:"Ajuda a comparar modelos com a mesma resposta. R² alto, sozinho, não prova que o modelo serve para avaliar.",
 exemplo:REG,
 passos:["Variação total (SQtot) = Σ(preço − 395)² = 30.300.","Variação que sobrou (SQres) = 42.","R² = 1 − 42 ÷ 30.300 = 0,9986.","R² ajustado = 1 − (1 − R²) × (n − 1) ÷ (n − k − 1) = 1 − 0,0014 × 5 ÷ 4 = 0,9983.","Atenção: dados reais de mercado raramente ficam tão bem alinhados. Este exemplo é para enxergar a conta."],
 excel:{plan:"reg",passos:[{"onde": "D2", "f": "=RQUAD(B2:B7;A2:A7)", "en": "=RSQ(B2:B7,A2:A7)", "res": "0,9986", "v": 0.99861, "nota": "R²."},{"onde": "D3", "f": "=DESVQ(B2:B7)", "en": "=DEVSQ(B2:B7)", "res": "30.300", "v": 30300, "nota": "Variação total dos preços (SQtot)."},{"onde": "D4", "f": "=EPADYX(B2:B7;A2:A7)^2*4", "en": "=STEYX(B2:B7,A2:A7)^2*4", "res": "42", "v": 42, "nota": "Variação que sobrou (SQres) = erro padrão ao quadrado × graus de liberdade (4)."},{"onde": "D5", "f": "=1-(1-D2)*5/4", "en": "=1-(1-D2)*5/4", "res": "0,9983", "v": 0.99827, "nota": "R² ajustado: 5 = n − 1; 4 = n − k − 1."}]},
 erro:"Escolher o modelo só pelo maior R².",
 fontes:["ufrgs"],rel:["anova","residuo"]},
{id:"anova",termo:"ANOVA e teste F",
 simples:"Divide a variação dos preços em parte explicada pelo modelo e parte não explicada. O F compara as duas: o modelo, no conjunto, explica mais que o acaso?",
 analogia:"É o teste t do modelo inteiro, em vez de uma variável por vez.",
 importa:"Mostra se o conjunto de variáveis tem significância. Não garante que cada variável, sozinha, seja significativa.",
 exemplo:REG,
 formula:"F = (SQreg ÷ k) ÷ (SQres ÷ gl)",
 passos:["SQreg = SQtot − SQres = 30.300 − 42 = 30.258; k = 1.","SQres ÷ gl = 42 ÷ 4 = 10,5.","F = 30.258 ÷ 10,5 = 2.881,7.","Curiosidade que ajuda a fixar: com uma só variável, F = t². 53,68² = 2.881,7.","p-valor do F ≈ 0,0000007."],
 excel:{plan:"reg",passos:[{"onde": "D2", "f": "=DESVQ(B2:B7)", "en": "=DEVSQ(B2:B7)", "res": "30.300", "v": 30300, "nota": "Variação total (SQtot)."},{"onde": "D3", "f": "=EPADYX(B2:B7;A2:A7)^2*4", "en": "=STEYX(B2:B7,A2:A7)^2*4", "res": "42", "v": 42, "nota": "Variação não explicada (SQres)."},{"onde": "D4", "f": "=(D2-D3)/(D3/4)", "en": "=(D2-D3)/(D3/4)", "res": "2.881,7", "v": 2881.7, "nota": "F = (SQreg ÷ 1) ÷ (SQres ÷ 4)."},{"onde": "D5", "f": "=DIST.F.CD(D4;1;4)", "en": "=F.DIST.RT(D4,1,4)", "res": "0,0000007 (o Excel pode mostrar 7,0E-07)", "v": 7e-07, "nota": "p-valor do teste F."}]},
 erro:"Concluir que todas as variáveis servem porque o F passou.",
 fontes:["msF","ufrgs"],rel:["r2","tCoef"]}
];
const porId=Object.fromEntries(T.map(t=>[t.id,t]));
/* termos sugeridos para cada uma das 10 aulas de estatística (ordem de static/academia.js) */
const AULAS=[["media","desvio"],["desvio","coef"],["coef","residuo"],["coef","epCoef"],["anova","r2","residuo"],
  ["erroPadrao","epCoef","gl","distT","bicaudal","pvalor","tCoef","anova"],["epCoef","tCoef"],["residuo"],["coef"],["erroPadrao","gl","distT","confianca","ic"]];
const api={T,AULAS,F,porId};
if(typeof module!=="undefined"){module.exports=api;return}
const el=(t,x,c)=>{const e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e};
/* curva t (gl = 5) e normal, com as duas pontas de 10% pintadas */
function grafico(){
  const ns="http://www.w3.org/2000/svg",W=320,H=130,x0=-4,x1=4,nu=5,tc=1.476;
  const fx=x=>(x-x0)/(x1-x0)*W, t=x=>0.3796*Math.pow(1+x*x/nu,-(nu+1)/2), n=x=>0.3989*Math.exp(-x*x/2), fy=y=>H-18-y/0.42*(H-30);
  const path=(f,a,b)=>{let d="";for(let x=a;x<=b+1e-9;x+=0.05)d+=(d?"L":"M")+fx(x).toFixed(1)+" "+fy(f(x)).toFixed(1);return d};
  const svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.setAttribute("role","img");
  svg.setAttribute("aria-label","Curva t com 5 graus de liberdade sobre a curva normal; as duas pontas além de 1,476 somam 20%");
  const add=(tag,at)=>{const e=document.createElementNS(ns,tag);for(const k in at)e.setAttribute(k,at[k]);svg.append(e);return e};
  for(const [a,b] of [[x0,-tc],[tc,x1]])add("path",{d:path(t,a,b)+"L"+fx(b)+" "+fy(0)+"L"+fx(a)+" "+fy(0)+"Z",fill:"#FF6F00",opacity:".35"});
  add("path",{d:path(n,x0,x1),fill:"none",stroke:"#7a8699","stroke-dasharray":"4 3","stroke-width":"1.5"});
  add("path",{d:path(t,x0,x1),fill:"none",stroke:"#0A3D91","stroke-width":"2.5"});
  add("line",{x1:0,x2:W,y1:fy(0),y2:fy(0),stroke:"#333"});
  for(const [x,txt] of [[-tc,"−1,476"],[0,"0"],[tc,"+1,476"]]){const e=add("text",{x:fx(x),y:H-3,"text-anchor":"middle","font-size":"11"});e.textContent=txt}
  const f=el("figure");f.className="gl-fig";f.append(svg,el("figcaption","Azul: t com 5 gl. Tracejada: normal. Laranja: 10% em cada ponta (80% de confiança, bicaudal). A t tem pontas mais altas, por isso o corte fica mais longe do centro (1,476 contra 1,282)."));
  return f}
function cartao(t,abrir,ancora){
  const d=el("details",null,"gl-termo");if(ancora)d.id="gl-"+t.id;d.dataset.termo=t.id;d.open=!!abrir;
  d.append(el("summary",t.termo));
  const p=(tit,txt)=>{if(!txt)return;const b=el("p");b.append(el("b",tit+" "),txt);d.append(b)};
  p("Em uma frase:",t.simples);p("Para visualizar:",t.analogia);if(t.historia)p("Origem:",t.historia);p("Por que importa na avaliação:",t.importa);
  if(t.grafico)d.append(grafico());
  const ex=el("div",null,"gl-exemplo");ex.append(el("b","Exemplo resolvido"),el("p",t.exemplo));
  if(t.formula)ex.append(el("p","Fórmula: "+t.formula,"gl-formula"));
  const ol=el("ol");t.passos.forEach(s=>ol.append(el("li",s)));ex.append(ol);d.append(ex);
  d.append(window.ExcelPassos.bloco(t.excel));
  p("Erro comum:",t.erro);
  if(t.rel?.length){const r=el("p",null,"gl-rel");r.append(el("b","Veja também: "));t.rel.forEach((id,i)=>{if(i)r.append(" · ");const a=el("a",porId[id].termo);a.href="#gl-"+id;a.onclick=e=>{e.preventDefault();abrir_(id)};r.append(a)});d.append(r)}
  const fo=el("p",null,"gl-fontes");fo.append(el("b","Para aprofundar: "));t.fontes.forEach((k,i)=>{if(i)fo.append(" · ");const a=el("a",F[k][0]);a.href=F[k][1];a.target="_blank";a.rel="noopener";fo.append(a)});d.append(fo);
  return d}
function abrir_(id){const alvo=document.getElementById("gl-"+id);if(!alvo)return;window.Academia?.ir?.("statsLab");alvo.open=true;alvo.scrollIntoView({block:"start"})}
/* Dicionário completo, dentro do segmento Estatística */
const lab=document.querySelector("#statsLab");
if(lab){
  const box=el("section",null,"gl-box");box.id="glossario";
  box.append(el("h3","Dicionário com exemplo resolvido"),el("p","Cada termo explica o que é, mostra uma conta completa com imóveis fictícios e como repetir no Excel. Os números se ligam: o desvio-padrão vira erro padrão, que vira intervalo."));
  const busca=el("input");busca.type="search";busca.placeholder="Procurar termo (ex.: erro padrão, bicaudal)";busca.setAttribute("aria-label","Procurar termo");
  const lista=el("div");T.forEach(t=>lista.append(cartao(t,false,true)));
  const norm=s=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  busca.oninput=()=>{const q=norm(busca.value);[...lista.children].forEach(d=>{d.hidden=!!q&&!norm(d.textContent).includes(q)})};
  box.append(busca,lista,el("small","Exemplos com dados fictícios, conferidos com Statsmodels/SciPy. Não substituem a norma nem a revisão do responsável técnico."));
  lab.append(box);
  /* "Antes de começar": termos da aula aberta */
  const choose=lab.querySelector("select"),body=lab.querySelector("section");
  const injetar=()=>{
    if(!body||body.querySelector(".gl-aula"))return;
    const ids=AULAS[+choose?.value]||[];if(!ids.length)return;
    const d=el("details",null,"gl-aula");d.append(el("summary","Antes de começar: entenda os termos desta aula ("+ids.length+")"));
    ids.forEach(id=>d.append(cartao(porId[id])));
    const h=body.querySelector("h3");h?h.after(d):body.prepend(d)};
  if(body){new MutationObserver(injetar).observe(body,{childList:true});injetar()}
}
window.Glossario={abrir:abrir_,cartao,T,porId};
})();
