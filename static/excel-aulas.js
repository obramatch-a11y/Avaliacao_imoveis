/* Passo a passo de Excel das 10 aulas de estatística, cada um com a tabela de dados da própria aula.
   Fórmulas conferidas no LibreOffice por tests/test_excel_aulas.py. */
(()=>{
"use strict";
const EXCEL=[
{
"plan": {
"cab": [
"Preço (R$ mil)"
],
"lin": [
[
300
],
[
320
],
[
880
]
]
},
"passos": [
{
"onde": "C2",
"f": "=MED(A2:A4)",
"en": "=MEDIAN(A2:A4)",
"res": "320",
"v": 320,
"nota": "A mediana é o valor do meio."
},
{
"onde": "C3",
"f": "=MÉDIA(A2:A4)",
"en": "=AVERAGE(A2:A4)",
"res": "500",
"v": 500,
"nota": "Agora troque o 880 por 980 na célula A4: a mediana continua 320 e a média sobe para 533,33."
}
]
},
{
"plan": {
"cab": [
"Área (m²)",
"Preço (R$ mil)"
],
"lin": [
[
50,
300
],
[
60,
360
],
[
70,
420
]
]
},
"passos": [
{
"onde": "D2",
"f": "=CORREL(A2:A4;B2:B4)",
"en": "=CORREL(A2:A4,B2:B4)",
"res": "1",
"v": 1,
"nota": "1 = linha reta perfeita. Troque o 420 por 400 e veja r cair um pouco."
}
]
},
{
"plan": {
"cab": [
"Área (m²)",
"Preço (R$ mil)"
],
"lin": [
[
50,
300
],
[
60,
350
],
[
70,
400
]
]
},
"passos": [
{
"onde": "D2",
"f": "=INCLINAÇÃO(B2:B4;A2:A4)",
"en": "=SLOPE(B2:B4,A2:A4)",
"res": "5",
"v": 5,
"nota": "Preço sobe R$ 5 mil por m² a mais."
},
{
"onde": "D3",
"f": "=INTERCEPÇÃO(B2:B4;A2:A4)",
"en": "=INTERCEPT(B2:B4,A2:A4)",
"res": "50",
"v": 50,
"nota": "Intercepto da reta."
},
{
"onde": "D4",
"f": "=D3+D2*80",
"en": "=D3+D2*80",
"res": "450",
"v": 450,
"nota": "Preço ajustado para 80 m². A diferença para 70 m² (400) é 50 = 10 × 5."
}
]
},
{
"plan": {
"cab": [
"Área (m²)",
"Vagas",
"Preço (R$ mil)"
],
"lin": [
[
50,
1,
320
],
[
60,
1,
370
],
[
60,
2,
400
],
[
70,
1,
420
],
[
70,
2,
450
],
[
80,
2,
500
]
]
},
"passos": [
{
"onde": "E2",
"f": "=ÍNDICE(PROJ.LIN(C2:C7;A2:B7);1;1)",
"en": "=INDEX(LINEST(C2:C7,A2:B7),1,1)",
"res": "30",
"v": 30,
"nota": "PROJ.LIN (regressão múltipla) devolve os coeficientes na ordem INVERSA das colunas: primeiro vagas. O ÍNDICE pega um número por vez."
},
{
"onde": "E3",
"f": "=ÍNDICE(PROJ.LIN(C2:C7;A2:B7);1;2)",
"en": "=INDEX(LINEST(C2:C7,A2:B7),1,2)",
"res": "5",
"v": 5,
"nota": "Coeficiente da área."
},
{
"onde": "E4",
"f": "=ÍNDICE(PROJ.LIN(C2:C7;A2:B7);1;3)",
"en": "=INDEX(LINEST(C2:C7,A2:B7),1,3)",
"res": "40",
"v": 40,
"nota": "Intercepto."
},
{
"onde": "E5",
"f": "=E4+E3*70+E2*2",
"en": "=E4+E3*70+E2*2",
"res": "450",
"v": 450,
"nota": "Preço ajustado para 70 m² e 2 vagas."
}
]
},
{
"plan": {
"cab": [
"SQ total",
"SQ residual"
],
"lin": [
[
100,
20
]
]
},
"passos": [
{
"onde": "C2",
"f": "=A2-B2",
"en": "=A2-B2",
"res": "80",
"v": 80,
"nota": "SQ da regressão (parte explicada)."
},
{
"onde": "C3",
"f": "=1-B2/A2",
"en": "=1-B2/A2",
"res": "0,8",
"v": 0.8,
"nota": "R²."
},
{
"onde": "C4",
"f": "=B2/A2",
"en": "=B2/A2",
"res": "0,2",
"v": 0.2,
"nota": "Parte da variação que ficou sem explicação (20%)."
}
]
},
{
"plan": {
"cab": [
"Coeficiente",
"Erro padrão",
"SQ regressão",
"SQ residual"
],
"lin": [
[
30,
10,
80,
20
]
]
},
"passos": [
{
"onde": "F2",
"f": "=A2/B2",
"en": "=A2/B2",
"res": "3",
"v": 3,
"nota": "Estatística t."
},
{
"onde": "F3",
"f": "=DIST.T.BC(F2;10)",
"en": "=T.DIST.2T(F2,10)",
"res": "0,0133",
"v": 0.01334,
"nota": "p-valor bicaudal com 10 graus de liberdade."
},
{
"onde": "F4",
"f": "=(C2/2)/(D2/10)",
"en": "=(C2/2)/(D2/10)",
"res": "20",
"v": 20,
"nota": "F = (SQreg ÷ k) ÷ (SQres ÷ gl), com k = 2 e gl = 10."
},
{
"onde": "F5",
"f": "=DIST.F.CD(F4;2;10)",
"en": "=F.DIST.RT(F4,2,10)",
"res": "0,0003",
"v": 0.00032,
"nota": "p-valor do F global."
}
]
},
{
"plan": {
"cab": [
"R² auxiliar"
],
"lin": [
[
0.9
]
]
},
"passos": [
{
"onde": "C2",
"f": "=1/(1-A2)",
"en": "=1/(1-A2)",
"res": "10",
"v": 10,
"nota": "VIF."
},
{
"onde": "C3",
"f": "=RAIZ(C2)",
"en": "=SQRT(C2)",
"res": "3,16",
"v": 3.1623,
"nota": "O erro padrão do coeficiente fica cerca de 3,16 vezes maior por causa da colinearidade."
}
]
},
{
"plan": {
"cab": [
"n",
"Cook"
],
"lin": [
[
40,
0.16
]
]
},
"passos": [
{
"onde": "D2",
"f": "=4/A2",
"en": "=4/A2",
"res": "0,1",
"v": 0.1,
"nota": "Referência exploratória 4/n."
},
{
"onde": "D3",
"f": "=B2/D2",
"en": "=B2/D2",
"res": "1,6",
"v": 1.6,
"nota": "Cook = 1,6 vez a referência: merece conferir a fonte do dado."
}
]
},
{
"plan": {
"cab": [
"Diferença no log"
],
"lin": [
[
0.1
]
]
},
"passos": [
{
"onde": "C2",
"f": "=EXP(A2)-1",
"en": "=EXP(A2)-1",
"res": "0,1052 (formate como porcentagem: 10,52%)",
"v": 0.10517,
"nota": "Variação percentual na escala original do preço."
}
]
},
{
"plan": {
"cab": [
"s (mil)",
"h"
],
"lin": [
[
20,
0.04
]
]
},
"passos": [
{
"onde": "C2",
"f": "=A2*RAIZ(B2)",
"en": "=A2*SQRT(B2)",
"res": "4",
"v": 4,
"nota": "Erro padrão da média, em R$ mil."
},
{
"onde": "C3",
"f": "=A2*RAIZ(1+B2)",
"en": "=A2*SQRT(1+B2)",
"res": "20,40",
"v": 20.396,
"nota": "Erro padrão da predição de um imóvel: maior, porque soma a variação individual."
}
]
}
];
if(typeof module!=="undefined"){module.exports={EXCEL};return}
window.ExcelAulas=EXCEL;
})();
