/* Avaliações práticas das 10 aulas do caso guiado (apartamento de 82 m², 1 vaga, 8 anos, ofertas fictícias de Jaboatão).
   Mesmo formato da estatística: 2 cálculos (números novos a cada tentativa), 2 múltipla escolha e 2 verdadeiro ou falso.
   Critérios normativos seguem o que as aulas do próprio caso já apresentam (patamares 3, 4 e 6 × (k + 1); significância individual
   10%, 20% e 30%; F 1%, 2% e 5%; precisão 30%, 40% e 50%; pontuação 6, 10 e 16; arbítrio ±15%; arredondamento 1%).
   Confira o texto da norma na sua cópia: o app é material de estudo e não substitui a NBR 14653.
   Treino: o gabarito fica no navegador. Os cálculos são recalculados em tests/avaliacao_guiada.cjs e tests/test_avaliacao_guiada.py. */
(()=>{
"use strict";
const AP=typeof module!=="undefined"?require("./avaliacao-pratica.js"):window.AvaliacaoPratica;
const {C,M,V,int,pick,soma,media,br}=AP.H;
const R=(x,d=0)=>br(x,d);
const AULAS=[
/* 0 · Definir o trabalho */
r=>{const A=int(r,60,110),P=int(r,38,62)*10000,d=pick(r,[8,10,12,15]),u=P/A,fech=P*(1-d/100);return[
 C("Um proprietário quer vender um apartamento de "+A+" m² privativos. O anúncio da vizinhança pede R$ "+R(P)+" por uma unidade equivalente.","Qual é o preço unitário anunciado, em R$/m²?",u,
  ["Preço unitário = preço total ÷ área.",R(P)+" ÷ "+A+" = "+R(u,2)+" R$/m².","Isso é preço de OFERTA, ainda não é valor de mercado."],{termo:"media",tol:0.005,formula:"R$/m² = preço total ÷ área privativa"}),
 C("O corretor informa que, nessa região, as ofertas fecham com cerca de "+d+"% de desconto sobre o anúncio. A oferta equivalente é de R$ "+R(P)+".","Qual o valor esperado de fechamento dessa oferta, em R$?",fech,
  ["Fator = 1 − "+d+"% = "+R(1-d/100,2)+".","R$ "+R(P)+" × "+R(1-d/100,2)+" = R$ "+R(fech)+".","No laudo, esse desconto precisa de fonte (pesquisa, corretores, histórico), não de palpite."],{tol:0.005,dec:0,formula:"valor esperado = oferta × (1 − desconto)"}),
 M("O proprietário liga e pede: “só confirma que vale R$ 620 mil, que eu já combinei com o comprador”. Qual é o primeiro passo?",[
  ["Explico que o valor sairá da análise dos dados de mercado e peço objetivo, finalidade, data de referência e documentação do imóvel antes de calcular.",true,"Define o escopo antes do número. O resultado vem da evidência, não do valor combinado."],
  ["Confirmo, porque o cliente conhece o imóvel.",false,"Confirmar valor pedido é concluir antes de analisar. Compromete a independência do laudo."],
  ["Começo pela planilha e deixo a documentação para o fim.",false,"Sem objetivo, finalidade e data de referência você não sabe qual valor e para quando está estimando."],
  ["Uso o preço do anúncio mais barato do bairro.",false,"Anúncio é oferta, não valor de mercado, e um só não forma amostra."]]),
 M("Qual conjunto de informações NÃO pode faltar para começar um trabalho de avaliação de apartamento?",[
  ["Objetivo, finalidade, data de referência, identificação e documentação do imóvel e vistoria.",true,"É o escopo mínimo: sem ele os dados não podem ser escolhidos nem o resultado defendido."],
  ["Apenas o endereço e o preço pedido pelo dono.",false,"Faltam objetivo, finalidade, data e documentação. O preço pedido nem deveria orientar."],
  ["Só o número de quartos e a metragem.",false,"Atributos ajudam, mas não definem o trabalho."],
  ["A opinião do comprador sobre o valor.",false,"Opinião de parte interessada não é critério técnico."]]),
 V("A data de referência importa porque o mercado muda ao longo do tempo e o valor é válido para aquele momento.",true,"O valor estimado vale para a data de referência. Dados e conclusão precisam ser coerentes com ela."),
 V("Se o cliente já tem um valor em mente, o avaliador pode começar a análise tentando chegar a ele.",false,"A análise parte dos dados e do método. Buscar um valor combinado compromete a independência.",{})]},
/* 1 · Conferir ofertas */
r=>{const a=int(r,2,6),b=int(r,1,3),n=48,dist=n-a-2*b;
 const unit=Array.from({length:6},()=>int(r,50,66)*100),rep=int(r,0,5),com=[...unit,unit[rep]],m6=media(unit),m7=media(com);return[
 C("Você coletou "+n+" anúncios. Depois da conferência, "+a+" imóveis aparecem em 2 anúncios cada e "+b+" imóveis aparecem em 3 anúncios cada.","Quantos imóveis distintos existem na amostra?",dist,
  ["Anúncios repetidos além do primeiro: "+a+" × 1 + "+b+" × 2 = "+(a+2*b)+".","Imóveis distintos = "+n+" − "+(a+2*b)+" = "+dist+".","Contar o mesmo imóvel várias vezes dá a ele um peso que o mercado não tem."],{tolAbs:0.001,dec:0,formula:"distintos = anúncios − repetições"}),
 C("Entre as ofertas conferidas (R$/m²) apareceram: "+com.map(x=>R(x)).join(" · ")+". A oferta de "+R(unit[rep])+" é a mesma unidade anunciada duas vezes.","Qual a média de R$/m² contando cada imóvel UMA vez?",m6,
  ["Retire a repetição: "+unit.map(x=>R(x)).join(" · ")+".","Soma = "+R(soma(unit))+"; ÷ 6 = "+R(m6,2)+" R$/m².","Com a repetição a média seria "+R(m7,2)+": a duplicata empurra a média para o lado dela."],{tol:0.005,formula:"média = soma ÷ imóveis distintos"}),
 M("As linhas 5 e 48 têm mesma área, mesmo andar, mesmo preço e mesma foto de fachada, mas os anúncios vêm de imobiliárias diferentes. O que você faz?",[
  ["Trato como provável duplicata, mantenho os dois registros de origem para rastrear e conto o imóvel uma vez, registrando o critério.",true,"Preserva a rastreabilidade e evita peso duplo. O critério de identificação fica documentado."],
  ["Mantenho as duas linhas, porque imobiliárias diferentes significam imóveis diferentes.",false,"O mesmo imóvel costuma ser anunciado por mais de uma imobiliária."],
  ["Apago a linha 48 e não registro nada.",false,"Apagar sem registro quebra a rastreabilidade do laudo."],
  ["Troco o preço de uma delas pela média da amostra.",false,"Inventar valor para dado real é manipular a amostra."]]),
 M("Um anúncio traz preço, bairro e fotos, mas não informa a área. Como tratar?",[
  ["Tento obter a área na fonte (anunciante, matrícula, outro anúncio). Se não conseguir, não uso o dado e registro o motivo.",true,"Sem área, o preço unitário e o modelo ficam sem base. Não se completa dado por palpite."],
  ["Estimo pela foto e uso normalmente.",false,"Área estimada por foto é palpite e entra no modelo como se fosse medida."],
  ["Coloco a área média da amostra.",false,"Imputar a média esconde a ausência e distorce o modelo."],
  ["Coloco zero para o modelo ignorar.",false,"Zero é um valor: a regressão vai usá-lo como se o imóvel não tivesse área."]]),
 V("Dois anúncios do mesmo imóvel em imobiliárias diferentes contam como dois dados de mercado independentes.",false,"É o mesmo imóvel e o mesmo preço. Contar duas vezes distorce a amostra."),
 V("Guardar a origem de cada anúncio (link, data de coleta, anunciante) ajuda a defender e reproduzir o laudo.",true,"Quem revisa precisa refazer o caminho do dado. A origem preservada permite isso.")]},
/* 2 · Escolher variáveis */
r=>{const b0=int(r,20,60)*1000,bA=int(r,30,60)*100,bV=int(r,15,35)*1000,bI=int(r,10,30)*100,A=82,Vg=1,I=8,est=b0+A*bA+Vg*bV-I*bI,
 N=int(r,3,8),Mi=int(r,2,6),dif=N*bA-Mi*bI;return[
 C("O modelo do caso ficou: preço = "+R(b0)+" + "+R(bA)+" × área + "+R(bV)+" × vagas − "+R(bI)+" × idade (anos). O avaliando tem 82 m², 1 vaga e 8 anos.","Qual o preço estimado pelo modelo, em R$?",est,
  ["Área: "+R(bA)+" × 82 = "+R(bA*A)+".","Vaga: "+R(bV)+" × 1 = "+R(bV)+".","Idade: − "+R(bI)+" × 8 = − "+R(bI*I)+".","Soma: "+R(b0)+" + "+R(bA*A)+" + "+R(bV)+" − "+R(bI*I)+" = "+R(est)+"."],{termo:"coef",tol:0.005,dec:0,formula:"preço = β₀ + β₁·área + β₂·vagas + β₃·idade"}),
 C("Com o mesmo modelo (área: "+R(bA)+" por m²; idade: − "+R(bI)+" por ano), compare dois apartamentos iguais, exceto que o A tem "+N+" m² a mais e "+Mi+" anos a mais de idade que o B.","Quanto o modelo diz que A vale a mais (ou a menos) que B, em R$? Use sinal negativo se valer menos.",dif,
  ["Efeito da área: "+N+" × "+R(bA)+" = "+R(N*bA)+".","Efeito da idade: "+Mi+" × (− "+R(bI)+") = − "+R(Mi*bI)+".","Diferença = "+R(N*bA)+" − "+R(Mi*bI)+" = "+R(dif)+".","Cada coeficiente vale com os OUTROS atributos mantidos iguais."],{termo:"coef",tolAbs:1,dec:0}),
 M("Você quer prever o preço total de apartamentos. Qual variável explicativa causaria vazamento de informação?",[
  ["O preço por m² do próprio imóvel.",true,"Preço por m² × área é o próprio preço total: a resposta entra escondida na pergunta."],
  ["A área privativa.",false,"É característica do imóvel, conhecida antes do preço."],
  ["A idade do imóvel.",false,"Também é característica conhecida antes do preço."],
  ["O número de vagas.",false,"Característica física, sem relação com o preço obtido."]]),
 M("No modelo, o coeficiente de vagas saiu NEGATIVO, quando o mercado local valoriza vaga. O que fazer?",[
  ["Investigar: conferir os dados de vagas, a correlação com área e andar e a especificação, antes de aceitar ou descartar o modelo.",true,"Sinal contrário ao esperado costuma indicar erro de dado, colinearidade ou variável omitida."],
  ["Aceitar: o modelo é estatístico e não precisa de sentido econômico.",false,"Sentido econômico é critério de avaliação do modelo."],
  ["Trocar o sinal na planilha.",false,"Alterar resultado calculado é manipulação."],
  ["Excluir a variável vagas sem olhar nada.",false,"Excluir sem investigar esconde o problema e pode piorar o modelo."]],{termo:"epCoef"}),
 V("Uma variável precisa fazer sentido para o mercado, além de aparecer como significativa na estatística.",true,"Significância sem sentido econômico pode ser coincidência ou erro de dados."),
 V("Incluir o preço por m² como variável explicativa de um modelo de preço total é uma boa prática.",false,"É vazamento: a variável contém a resposta. O modelo parece ótimo na amostra e não serve para prever.")]},
/* 3 · Avaliar a amostra */
r=>{const k=int(r,3,7),n=int(r,40,120),min=Math.ceil(n*0.1);return[
 C("Seu modelo tem k = "+k+" variáveis explicativas (já contando cada coluna indicadora).","Qual o número mínimo de dados efetivos para o patamar III do item quantidade? (6 × (k + 1))",6*(k+1),
  ["k + 1 = "+(k+1)+" (o +1 é o intercepto).","Patamar I: 3 × "+(k+1)+" = "+3*(k+1)+"; II: 4 × "+(k+1)+" = "+4*(k+1)+"; III: 6 × "+(k+1)+" = "+6*(k+1)+".","Para III é preciso ter pelo menos "+6*(k+1)+" dados efetivamente usados."],{tolAbs:0.001,dec:0,formula:"mínimo III = 6 × (k + 1)"}),
 C("A amostra efetiva tem n = "+n+" dados e o modelo inclui uma variável dicotômica (ex.: tem elevador, sim ou não). A aula do caso pede, no mínimo, 10% de n em cada grupo, em registros inteiros.","Qual o mínimo de registros em cada grupo?",min,
  ["10% de "+n+" = "+R(n*0.1,1)+".","Registros são inteiros: arredonde para cima → "+min+".","Se um dos grupos tiver menos que "+min+", a variável fica fraca para estimar o efeito."],{tolAbs:0.001,dec:0,formula:"mínimo por grupo = ⌈10% × n⌉"}),
 M("Restaram 15 dados válidos e o modelo tem 3 regressores (k = 3). Considerando apenas o item quantidade (3, 4 e 6 × (k + 1)), qual o maior patamar atendido?",[
  ["I, porque 15 ≥ 12 mas 15 < 16.",true,"Patamares com k = 3: I = 12, II = 16, III = 24. Com 15 só o I é atendido."],
  ["II, porque 15 ≥ 12.",false,"15 não alcança 16, que é o mínimo do II."],
  ["III, porque 15 é maior que k.",false,"III exigiria 24 dados."],
  ["Nenhum: abaixo de 20 não se faz modelo.",false,"12 já atende o patamar I."]]),
 M("O modelo usa área, idade e BAIRRO, que tem 5 categorias (bairro de referência + 4 indicadoras). Quantos regressores (k) conta para o item quantidade?",[
  ["k = 6: área (1) + idade (1) + 4 colunas do bairro.",true,"Cada coluna indicadora conta como regressor. Cinco categorias geram 4 colunas."],
  ["k = 3: área, idade e bairro.",false,"Bairro vira 4 colunas indicadoras, cada uma conta."],
  ["k = 7: área, idade e as 5 categorias.",false,"Uma categoria fica como referência e não vira coluna."],
  ["k = 5: só as categorias do bairro.",false,"Esquece área e idade."]]),
 V("O “+1” em (k + 1) corresponde ao intercepto do modelo.",true,"O intercepto também é um parâmetro estimado. Por isso soma-se 1 ao número de regressores."),
 V("Linhas com dados ausentes continuam contando no n efetivo da regressão.",false,"O n efetivo é o número de linhas realmente usadas, depois de tratar ausências.")]},
/* 4 · Ler a regressão */
r=>{const n=int(r,30,60),k=int(r,3,6),r2=int(r,80,95)/100,adj=1-(1-r2)*(n-1)/(n-k-1),b=int(r,30,70)*100,ep=int(r,8,30)*100,t=b/ep;return[
 C("Num modelo com n = "+n+" dados e k = "+k+" regressores, o R² saiu "+R(r2,2)+".","Qual é o R² ajustado? Use 1 − (1 − R²) × (n − 1) ÷ (n − k − 1). Responda com 4 casas.",adj,
  ["n − 1 = "+(n-1)+"; n − k − 1 = "+(n-k-1)+".","1 − R² = "+R(1-r2,2)+".","Fator = "+(n-1)+" ÷ "+(n-k-1)+" = "+R((n-1)/(n-k-1),4)+".","R² ajustado = 1 − "+R(1-r2,2)+" × "+R((n-1)/(n-k-1),4)+" = "+R(adj,4)+".","O ajustado desconta o fato de ter muitas variáveis para poucos dados."],{termo:"r2",tolAbs:0.002,dec:4,formula:"R²aj = 1 − (1 − R²)(n − 1)/(n − k − 1)"}),
 C("O coeficiente da área saiu "+R(b)+" R$/m², com erro padrão de "+R(ep)+" R$/m².","Qual a estatística t do coeficiente? (coeficiente ÷ erro padrão)",t,
  ["t = "+R(b)+" ÷ "+R(ep)+" = "+R(t,2)+".","Quanto maior |t|, menor o valor-p do teste individual.","O valor-p vem da distribuição t com gl = n − k − 1; no Excel: =DIST.T.BC(|t|;gl)."],{termo:"tCoef",tol:0.01,formula:"t = coeficiente ÷ erro padrão"}),
 M("O maior valor-p entre os regressores é 0,18. Pelos limites de significância individual do caso (10%, 20% e 30% para III, II e I), qual o maior grau possível no item de significância individual?",[
  ["II: 0,18 ≤ 0,20, mas 0,18 > 0,10.",true,"Para III o limite é 10%. 0,18 passa em 20% (II) e em 30% (I)."],
  ["III: 0,18 é menor que 0,20.",false,"20% é o limite do II. O do III é 10%."],
  ["I: 0,18 é menor que 0,30.",false,"Passa em I, mas também passa em II (20%), que é maior."],
  ["Nenhum: p acima de 0,05 reprova.",false,"Os limites desses itens são 10%, 20% e 30%, não 5%."]],{termo:"pvalor"}),
 M("O modelo tem R² = 0,95, mas o teste F global deu p = 0,03. Pelos limites do caso para o teste F (1%, 2% e 5% para III, II e I), o que se conclui?",[
  ["R² alto não basta: com p = 0,03 o modelo só atende o patamar I do teste F (0,03 ≤ 0,05).",true,"São critérios distintos: ajuste na amostra (R²) e significância global (F)."],
  ["Atende o III, porque R² é 0,95.",false,"O limite do III no teste F é 1%. R² não substitui esse critério."],
  ["Atende o II, porque 0,03 é próximo de 0,02.",false,"Passou de 0,02. Proximidade não vale."],
  ["Reprovado em tudo, porque p > 0,01.",false,"0,01 é só o limite do III. O I aceita até 5%."]],{termo:"anova"}),
 V("R² alto garante que o modelo é bom para prever o preço de imóveis novos.",false,"R² mede o ajuste na amostra. Não garante previsão fora dela, nem coerência dos coeficientes."),
 V("O teste t avalia cada coeficiente individualmente e o teste F avalia o conjunto do modelo.",true,"São testes diferentes, com limites diferentes na tabela do caso.")]},
/* 5 · Investigar resíduos */
r=>{const obs=int(r,48,70)*10000,sg=r()<0.5?-1:1,res=sg*int(r,2,9)*5000,aj=obs-res,s=int(r,15,35)*1000,rs=int(r,40,90)*1000*(r()<0.5?-1:1),pad=rs/s;return[
 C("O apartamento 10 foi vendido por R$ "+R(obs)+", e o modelo ajustou R$ "+R(aj)+".","Qual o resíduo (observado − ajustado), em R$? Use sinal negativo se for negativo.",res,
  ["Resíduo = observado − ajustado.",R(obs)+" − "+R(aj)+" = "+R(res)+".",res>0?"Positivo: o preço real ficou ACIMA do que o modelo previu.":"Negativo: o preço real ficou ABAIXO do que o modelo previu."],{termo:"residuo",tolAbs:1,dec:0,formula:"resíduo = observado − ajustado"}),
 C("Um imóvel tem resíduo de R$ "+R(rs)+". O desvio-padrão dos resíduos do modelo é R$ "+R(s)+".","Qual o resíduo padronizado (resíduo ÷ desvio-padrão dos resíduos)? Triagem comum: acima de 2 em módulo merece olhar.",pad,
  ["Resíduo padronizado = "+R(rs)+" ÷ "+R(s)+" = "+R(pad,2)+".","|"+R(pad,2)+"| "+(Math.abs(pad)>2?"passa de 2: merece conferir fonte, área e atributos.":"não passa de 2: não chama atenção só por isso.")+" É uma heurística de triagem, não regra de exclusão."],{termo:"residuo",tolAbs:0.02,formula:"padronizado = resíduo ÷ desvio-padrão dos resíduos"}),
 M("A oferta 10 tem Cook alto. Ao conferir o anúncio, você vê que a área foi digitada 820 m² em vez de 82 m². Qual a decisão defensável?",[
  ["Corrigir a área com base na fonte, documentar a correção e refazer o modelo.",true,"Erro de digitação comprovado se corrige com evidência. A ação fica registrada."],
  ["Excluir a oferta sem registrar, para o Cook baixar.",false,"Excluir pelo resultado e sem registro é seleção de dados em função da resposta."],
  ["Manter 820 m², porque está no anúncio.",false,"O dado está evidentemente errado e distorce o modelo."],
  ["Apagar a linha da base original.",false,"O registro original precisa ficar preservado para reprodução."]]),
 M("O gráfico de resíduos forma um funil: erros pequenos nos imóveis baratos e grandes nos caros. O que isso sugere?",[
  ["A variância dos erros muda com o preço. Investigar a especificação, por exemplo transformação do preço (logaritmo), antes de confiar nos testes.",true,"É sinal de variância não constante. Transformar a variável resposta costuma ajudar."],
  ["Que o modelo está perfeito, porque os resíduos são simétricos.",false,"Simetria em torno de zero não garante variância constante."],
  ["Que basta excluir os imóveis caros.",false,"Excluir segmento inteiro muda o escopo do modelo sem justificativa."],
  ["Que o R² deve ser aumentado.",false,"R² não corrige variância desigual."]],{termo:"residuo"}),
 V("Resíduo positivo significa que o preço observado ficou acima do preço ajustado pelo modelo.",true,"Resíduo = observado − ajustado: positivo quando o observado é maior."),
 V("Apagar o registro da oferta atípica da base original não prejudica a reprodutibilidade do laudo.",false,"Prejudica. O registro original precisa ficar guardado, com a decisão de excluir documentada.")]},
/* 6 · Testar extrapolação */
r=>{const amax=int(r,105,125),Ax=amax+int(r,8,25),pct=(Ax-amax)/amax*100,b=int(r,40,70)*100,ar=int(r,60,100),pr=int(r,35,60)*10000,el=b*ar/pr;return[
 C("As áreas da amostra vão de 48 m² a "+amax+" m². O cliente quer avaliar um apartamento de "+Ax+" m².","Em quantos por cento a área do avaliando ultrapassa a área máxima da amostra?",pct,
  ["Excesso: "+Ax+" − "+amax+" = "+(Ax-amax)+" m².","Em %: "+(Ax-amax)+" ÷ "+amax+" × 100 = "+R(pct,2)+"%.","Está fora da faixa observada: o modelo seria usado em região onde não há dados."],{tol:0.01,formula:"excesso % = (área − máxima) ÷ máxima × 100"}),
 C("Num apartamento de "+ar+" m² avaliado em R$ "+R(pr)+", o coeficiente da área é R$ "+R(b)+" por m².","Qual a elasticidade preço-área, aproximadamente? (coeficiente × área ÷ preço)",el,
  ["Elasticidade ≈ "+R(b)+" × "+ar+" ÷ "+R(pr)+" = "+R(b*ar)+" ÷ "+R(pr)+" = "+R(el,2)+".","Leitura: +1% de área tende a mudar o preço em cerca de "+R(el,2)+"% (efeito local, com os demais atributos fixos)."],{tol:0.01,formula:"elasticidade ≈ coeficiente × área ÷ preço"}),
 M("A amostra vai de 48 a 118 m². O cliente pede o valor de um apartamento de 135 m² e diz que o modelo tem R² alto. Qual a resposta correta?",[
  ["Explico que 135 m² está fora da faixa da amostra. Busco comparáveis maiores, confiro a estimativa na fronteira e, se mantiver, documento a extrapolação e suas limitações.",true,"R² descreve o ajuste dentro da amostra. Fora dela, nada garante que a relação continue."],
  ["Entrego o valor do modelo, porque R² é alto.",false,"R² alto não dá suporte fora da faixa observada."],
  ["Troco a área do avaliando por 118 m² para ficar dentro da faixa.",false,"Alterar o dado do avaliando muda o imóvel avaliado."],
  ["Multiplico o valor de 118 m² por 135 ÷ 118.",false,"Proporcionalidade simples ignora que o preço por m² muda com a área."]],{termo:"r2"}),
 M("Você pretende fundamentar o laudo em grau III e o avaliando está fora da faixa da amostra. O que a regra do caso diz?",[
  ["Para o grau III do item 4, a extrapolação não é admitida: é preciso ampliar a amostra ou aceitar grau menor, com as condições adicionais documentadas.",true,"A aula do caso estabelece que a extrapolação não é admitida para III."],
  ["É admitida, desde que o intervalo de confiança seja estreito.",false,"Intervalo estreito não prova suporte da amostra na região extrapolada."],
  ["É admitida, desde que o cliente concorde.",false,"A concordância do cliente não altera o critério técnico."],
  ["É admitida até 50% além do máximo.",false,"Não existe essa folga na regra do caso."]]),
 V("Um intervalo de confiança estreito prova que o modelo tem suporte para extrapolar.",false,"O intervalo vem do modelo, que assume a relação válida. Estreito não diz nada sobre falta de dados."),
 V("Estar dentro da faixa de cada variável não garante que a combinação de atributos do avaliando seja típica da amostra.",true,"Uma combinação rara (área grande e imóvel muito novo, por exemplo) pode não ter dado nenhum por perto.")]},
/* 7 · Calcular precisão */
r=>{const E=int(r,40,90)*10000,p=int(r,18,52),w=E*p/100,inf=E-w/2,sup=E+w/2,pm=pick(r,[27,30,36,40,44,52]),Em=int(r,40,90)*10000;
 const cls=pm<=30?0:pm<=40?1:pm<=50?2:3,nomes=["Grau III: amplitude até 30%.","Grau II: amplitude acima de 30% e até 40%.","Grau I: amplitude acima de 40% e até 50%.","Sem classificação: acima de 50%, é preciso justificar com o diagnóstico do mercado."],
 expl=["Está dentro de 30%.","Passou de 30%, mas não de 40%.","Passou de 40%, mas não de 50%.","Passou de 50%."];
 const ordem=[0,1,2,3];return[
 C("A estimativa de valor é R$ "+R(E)+" e o intervalo de confiança de 80% vai de R$ "+R(inf)+" a R$ "+R(sup)+".","Qual a amplitude relativa do intervalo, em %? ((limite superior − inferior) ÷ estimativa)",p,
  ["Largura = "+R(sup)+" − "+R(inf)+" = "+R(w)+".","Amplitude = "+R(w)+" ÷ "+R(E)+" × 100 = "+R(p,2)+"%.","Atenção: é a LARGURA TOTAL, não a semiamplitude (metade)."],{tol:0.005,formula:"amplitude % = (superior − inferior) ÷ estimativa × 100"}),
 C("Você quer que o laudo atinja grau III de precisão (amplitude até 30%). A estimativa é R$ "+R(E)+".","Qual a maior largura total do intervalo de 80% que ainda atende o grau III, em R$?",0.3*E,
  ["Largura máxima = 30% × "+R(E)+" = R$ "+R(0.3*E)+".","Se o seu intervalo for mais largo que isso, o grau cai para II, I ou sem classificação."],{tol:0.005,dec:0,formula:"largura máxima III = 30% × estimativa"}),
 M("A estimativa é R$ "+R(Em)+" e a amplitude relativa do intervalo de 80% é "+pm+"%. Qual a classificação de precisão (III até 30%, II até 40%, I até 50%)?",
  ordem.map(j=>[nomes[j],j===cls,j===cls?"Correto: "+pm+"% — "+expl[j]:"Com "+pm+"% não é este grau. "+expl[cls]]),{termo:"ic"}),
 M("O cliente pergunta: “por quanto ESTE apartamento específico pode ser vendido, no mínimo e no máximo?”. Qual intervalo responde melhor?",[
  ["O intervalo de predição, mais largo, porque inclui a variação entre imóveis individuais.",true,"O de confiança trata da média; o de predição trata de um imóvel isolado."],
  ["O intervalo de confiança da média, porque é mais estreito e passa mais segurança.",false,"Mais estreito não é melhor aqui: ele subestima a variação de um imóvel isolado."],
  ["O intervalo entre a menor e a maior oferta.",false,"Não corrige pelas características do avaliando."],
  ["Mais ou menos 15% sempre.",false,"A faixa de ±15% é arbítrio condicionado, não um intervalo estatístico."]],{termo:"ic"}),
 V("O intervalo de predição de um imóvel isolado costuma ser mais largo que o intervalo de confiança da média.",true,"A predição soma a incerteza da média e a variação própria de cada imóvel."),
 V("Para calcular a amplitude relativa do critério de precisão, usa-se apenas a metade da largura do intervalo.",false,"Usa-se a largura total (superior − inferior) dividida pela estimativa.")]},
/* 8 · Pontuar fundamentação */
r=>{let pts,s;do{pts=Array.from({length:6},()=>int(r,1,3));s=soma(pts)}while(s<9||s>15);
 const nomes=["caracterização do avaliando","quantidade de dados","identificação dos dados","extrapolação","testes individuais","teste global"];return[
 C("Num exercício, os seis itens de fundamentação receberam: "+pts.map((x,k)=>"item "+(k+1)+" = "+x).join(" · ")+".","Qual a soma de pontos?",s,
  ["Some: "+pts.join(" + ")+" = "+s+".","Itens (nesta ordem): "+nomes.join(", ")+".","A soma é só uma das condições: os itens obrigatórios também contam."],{tolAbs:0.001,dec:0,formula:"soma = item 1 + … + item 6"}),
 C("Para o grau III a soma mínima é 16. Com a pontuação acima ("+pts.join(", ")+").","Quantos pontos ainda faltam para chegar a 16? Se a soma já alcança 16, responda 0.",Math.max(0,16-s),
  ["Soma atual = "+s+".","Faltam 16 − "+s+" = "+(16-s)+" pontos.","Mesmo ao chegar a 16, o grau III exige que os itens 2, 4, 5 e 6 tenham pontuação de III e os demais, no mínimo II."],{tolAbs:0.001,dec:0}),
 M("Pontuação: 3, 3, 3, 2, 2, 3 (itens 1 a 6). A soma é 16. Qual o maior grau de fundamentação?",[
  ["II: os itens 4 e 5 não chegaram a III, então o III não é alcançado apesar da soma 16.",true,"Para III, os itens 2, 4, 5 e 6 precisam ter III. Aqui 4 e 5 ficaram em 2. Para II, os quatro itens estão em II ou mais e a soma passa de 10."],
  ["III, porque a soma alcançou 16.",false,"A soma sozinha não satisfaz as condições obrigatórias por item."],
  ["I, porque há itens abaixo de III.",false,"Os itens atendem o mínimo exigido para II."],
  ["Sem grau: a soma deveria ser 18.",false,"A soma máxima é 18, mas não é exigida."]]),
 M("Pontuação: 2, 1, 3, 2, 2, 2 (soma 12). O item 2 (quantidade) tem 1 ponto. Qual o maior grau possível?",[
  ["I: a soma passa de 6, mas o item 2 não chegou a II, que é exigido para o grau II.",true,"Para II, os itens 2, 4, 5 e 6 precisam atingir pelo menos II. O item 2 tem 1 ponto."],
  ["II, porque a soma 12 passa de 10.",false,"A soma passa de 10, mas o item 2 reprova o II."],
  ["III, porque o item 3 tem 3 pontos.",false,"Um item bom não compensa os obrigatórios."],
  ["Sem grau: um item com 1 ponto reprova tudo.",false,"Um item com 1 ponto ainda permite o grau I se a soma passar de 6."]]),
 V("Somar 16 pontos ou mais é suficiente, por si só, para atingir o grau III de fundamentação.",false,"É preciso também que os itens obrigatórios cheguem a III e que o laudo cumpra as demais exigências."),
 V("O grau III também exige laudo completo, endereços e fontes completos e adoção da tendência central.",true,"Estão no texto da aula como exigências além da pontuação.")]},
/* 9 · Justificar o resultado */
r=>{const E=int(r,40,80)*10000,q=int(r,3,12),Y=E*(1+q/100);return[
 C("A estimativa calculada do caso é R$ "+R(E)+". O arbítrio, se houvesse fundamento, iria até 15% para cima ou para baixo.","Qual seria o limite superior dessa faixa de ±15%, em R$?",E*1.15,
  ["15% de "+R(E)+" = "+R(E*0.15)+".","Limite superior = "+R(E)+" + "+R(E*0.15)+" = R$ "+R(E*1.15)+".","Atenção: a faixa NÃO é permissão. O ajuste exige influência relevante omitida, condições de aplicação e justificativa."],{tol:0.005,dec:0,formula:"limite = estimativa × 1,15"}),
 C("A estimativa calculada é R$ "+R(E)+". O cliente pede que o laudo conclua R$ "+R(Y)+".","De quantos por cento é a diferença entre o valor pedido e a estimativa? Compare com 1% (arredondamento) e 15% (arbítrio).",q,
  ["Diferença = "+R(Y)+" − "+R(E)+" = "+R(Y-E)+".","Em %: "+R(Y-E)+" ÷ "+R(E)+" × 100 = "+R(q,2)+"%.","Passa de 1%: não é arredondamento. Para ficar dentro do arbítrio, é preciso evidência de influência omitida, não preferência do cliente."],{tol:0.005,formula:"diferença % = (pedido − estimativa) ÷ estimativa × 100"}),
 M("O cliente quer aumentar o resultado em 8% “porque o imóvel é especial”, sem trazer nenhuma evidência. O que fazer?",[
  ["Manter o resultado da análise técnica e registrar que não há fundamento para o ajuste. Se o cliente apresentar evidência de influência relevante omitida, reavalio.",true,"O ajuste depende de evidências e do efeito omitido, não da preferência do solicitante."],
  ["Aceitar: 8% está dentro dos 15%.",false,"Estar dentro da faixa não basta para justificar."],
  ["Registrar como arredondamento.",false,"8% passa muito de 1%. Chamar de arredondamento esconde o ajuste."],
  ["Aplicar metade (4%) para agradar.",false,"Fazer meio ajuste continua sem evidência."]]),
 M("Qual conjunto o laudo precisa mostrar na conclusão para defender o valor adotado?",[
  ["Data de referência, origem dos dados, método, limitações e a diferença entre a estimativa calculada e o valor adotado, com memória reproduzível.",true,"Permite que outro profissional refaça o caminho e entenda cada decisão."],
  ["Só o valor final e a assinatura.",false,"Sem rastreio, o valor não pode ser conferido."],
  ["O valor e a opinião do cliente sobre ele.",false,"A opinião de parte interessada não substitui a fundamentação."],
  ["Apenas o R² do modelo.",false,"R² é um indicador do ajuste e não justifica sozinho o valor adotado."]]),
 V("O arbítrio de até ±15% pode ser usado sempre que o cliente preferir um valor diferente.",false,"Exige influência relevante omitida, condições de aplicação e justificativa. Preferência do cliente não conta."),
 V("O arredondamento de até 1% é uma operação distinta do arbítrio de até ±15%.",true,"Arredondamento é só apresentação do número. Arbítrio muda o valor e exige fundamento.")]}
];
AP.bancos.guiado=AULAS;
const api={AULAS};
if(typeof module!=="undefined"){module.exports=api;return}
})();
