/* Passo a passo de Excel das 16 lições do Professor (m01 a m16): tabela de dados, célula, fórmula e resultado esperado.
   As 16 aplicações (m01b a m16b) geram o próprio passo a passo em licoes-v5/aplicacoes.mjs.
   Fórmulas conferidas no LibreOffice por tests/test_excel_professor.py. */
(()=>{
"use strict";
const EXCEL={
"m01": {
"plan": {
"cab": [
"Valor (R$)",
"Índice inicial",
"Índice final"
],
"lin": [
[
400000,
1000,
1050
]
]
},
"passos": [
{
"onde": "D2",
"f": "=A2*C2/B2",
"en": "=A2*C2/B2",
"res": "420.000",
"v": 420000,
"nota": "Valor atualizado pela variação do índice."
},
{
"onde": "D3",
"f": "=C2/B2-1",
"en": "=C2/B2-1",
"res": "0,05 (formate como porcentagem: 5%)",
"v": 0.05,
"nota": "Variação do índice no período."
}
]
},
"m02": {
"plan": {
"cab": [
"k (regressores)"
],
"lin": [
[
4
]
]
},
"passos": [
{
"onde": "C2",
"f": "=6*(A2+1)",
"en": "=6*(A2+1)",
"res": "30",
"v": 30,
"nota": "Mínimo de dados efetivos para o patamar III."
},
{
"onde": "C3",
"f": "=4*(A2+1)",
"en": "=4*(A2+1)",
"res": "20",
"v": 20,
"nota": "Patamar II."
},
{
"onde": "C4",
"f": "=3*(A2+1)",
"en": "=3*(A2+1)",
"res": "15",
"v": 15,
"nota": "Patamar I. Compare com =CONT.NÚM() da coluna dos dados realmente usados."
}
]
},
"m03": {
"plan": {
"cab": [
"Preço (R$)",
"Área (m²)",
"Unitário (R$/m²)",
"Duplicata?"
],
"lin": [
[
500000,
100,
"",
"não"
],
[
468000,
104,
"",
"não"
],
[
500000,
100,
"",
"sim"
]
]
},
"passos": [
{
"onde": "C2",
"f": "=A2/B2",
"en": "=A2/B2",
"res": "5.000",
"v": 5000,
"nota": "Preço unitário. Depois arraste a fórmula até C4.",
"ate": "C4"
},
{
"onde": "F2",
"f": "=MÉDIA(C2:C4)",
"en": "=AVERAGE(C2:C4)",
"res": "4.833,33",
"v": 4833.3333,
"nota": "Média contando a duplicata (errado: pesa duas vezes)."
},
{
"onde": "F3",
"f": "=MÉDIASE(D2:D4;\"não\";C2:C4)",
"en": "=AVERAGEIF(D2:D4,\"não\",C2:C4)",
"res": "4.750",
"v": 4750,
"nota": "Média só das linhas marcadas “não” em duplicata."
}
]
},
"m04": {
"plan": {
"cab": [
"Base maior (m)",
"Base menor (m)",
"Altura (m)",
"Lado 1 (m)",
"Lado 2 (m)"
],
"lin": [
[
4,
3,
5,
3,
2
]
]
},
"passos": [
{
"onde": "F2",
"f": "=(A2+B2)/2*C2+D2*E2",
"en": "=(A2+B2)/2*C2+D2*E2",
"res": "23,5",
"v": 23.5,
"nota": "Trapézio (17,5) + retângulo (6,0)."
}
]
},
"m05": {
"plan": {
"cab": [
"Preço unitário (R$/m²)"
],
"lin": [
[
4200
],
[
4500
],
[
4600
],
[
4800
],
[
5000
],
[
5100
],
[
5300
],
[
7900
]
]
},
"passos": [
{
"onde": "C2",
"f": "=QUARTIL.INC(A2:A9;1)",
"en": "=QUARTILE.INC(A2:A9,1)",
"res": "4.575",
"v": 4575,
"nota": "Primeiro quartil (Q1)."
},
{
"onde": "C3",
"f": "=QUARTIL.INC(A2:A9;3)",
"en": "=QUARTILE.INC(A2:A9,3)",
"res": "5.150",
"v": 5150,
"nota": "Terceiro quartil (Q3)."
},
{
"onde": "C4",
"f": "=C3-C2",
"en": "=C3-C2",
"res": "575",
"v": 575,
"nota": "Amplitude interquartil (AIQ = Q3 − Q1)."
},
{
"onde": "C5",
"f": "=C3+1,5*C4",
"en": "=C3+1.5*C4",
"res": "6.012,5",
"v": 6012.5,
"nota": "Limite superior da triagem. O 7.900 passa dele: confira a fonte antes de excluir."
}
]
},
"m06": {
"plan": {
"cab": [
"Média (R$/m²)",
"Desvio-padrão s",
"n"
],
"lin": [
[
5000,
400,
16
]
]
},
"passos": [
{
"onde": "D2",
"f": "=B2/RAIZ(C2)",
"en": "=B2/SQRT(C2)",
"res": "100",
"v": 100,
"nota": "Erro padrão da média."
},
{
"onde": "E2",
"f": "=INV.T.BC(0,05;C2-1)*D2",
"en": "=T.INV.2T(0.05,C2-1)*D2",
"res": "213,14",
"v": 213.145,
"nota": "Margem do intervalo de 95%: t com n − 1 graus de liberdade × erro padrão. Para 80%, troque 0,05 por 0,2."
},
{
"onde": "F2",
"f": "=A2-E2",
"en": "=A2-E2",
"res": "4.786,86",
"v": 4786.855,
"nota": "Limite inferior."
},
{
"onde": "G2",
"f": "=A2+E2",
"en": "=A2+E2",
"res": "5.213,14",
"v": 5213.145,
"nota": "Limite superior."
}
]
},
"m07": {
"plan": {
"cab": [
"b (expoente)",
"Área inicial (m²)",
"Área final (m²)",
"VU inicial (R$/m²)"
],
"lin": [
[
-0.25,
80,
100,
6000
]
]
},
"passos": [
{
"onde": "E2",
"f": "=D2*(C2/B2)^A2",
"en": "=D2*(C2/B2)^A2",
"res": "5.674,45",
"v": 5674.4497,
"nota": "Valor unitário na nova área."
},
{
"onde": "E3",
"f": "=(C2/B2)^A2-1",
"en": "=(C2/B2)^A2-1",
"res": "−0,0543 (formate como porcentagem: −5,43%)",
"v": -0.054258,
"nota": "Variação do valor unitário ao passar de 80 para 100 m²."
}
]
},
"m08": {
"plan": {
"cab": [
"r (resíduo padronizado)",
"p (parâmetros)",
"h (alavancagem)"
],
"lin": [
[
2.5,
3,
0.3
]
]
},
"passos": [
{
"onde": "D2",
"f": "=A2^2/B2*C2/(1-C2)",
"en": "=A2^2/B2*C2/(1-C2)",
"res": "0,8929",
"v": 0.892857,
"nota": "Distância de Cook = (r² ÷ p) × h ÷ (1 − h)."
}
]
},
"m09": {
"plan": {
"cab": [
"Unitário (R$/m²)",
"Fator localização",
"Fator padrão"
],
"lin": [
[
5000,
1.1,
0.95
]
]
},
"passos": [
{
"onde": "D2",
"f": "=A2*B2*C2",
"en": "=A2*B2*C2",
"res": "5.225",
"v": 5225,
"nota": "Os fatores multiplicam em sequência; não se somam."
}
]
},
"m10": {
"plan": {
"cab": [
"Terreno (R$)",
"Reprodução (R$)",
"Residual",
"Depreciação",
"FC"
],
"lin": [
[
200000,
300000,
0.1,
0.25,
1.04
]
]
},
"passos": [
{
"onde": "F2",
"f": "=B2*(1-(1-C2)*D2)",
"en": "=B2*(1-(1-C2)*D2)",
"res": "232.500",
"v": 232500,
"nota": "Reedição depreciada. Digite os percentuais como decimais (0,10 e 0,25)."
},
{
"onde": "G2",
"f": "=(A2+F2)*E2",
"en": "=(A2+F2)*E2",
"res": "449.800",
"v": 449800,
"nota": "Valor final: (terreno + reedição) × fator de comercialização."
}
]
},
"m11": {
"plan": {
"cab": [
"Aluguel mensal (R$)",
"Vacância",
"Despesas anuais (R$)",
"Taxa"
],
"lin": [
[
4000,
0.08,
6000,
0.08
]
]
},
"passos": [
{
"onde": "E2",
"f": "=(A2*12*(1-B2)-C2)/D2",
"en": "=(A2*12*(1-B2)-C2)/D2",
"res": "477.000",
"v": 477000,
"nota": "Renda líquida anual ÷ taxa. Vacância e taxa como decimais (0,08)."
}
]
},
"m12": {
"plan": {
"cab": [
"G",
"U",
"T"
],
"lin": [
[
5,
4,
3
],
[
3,
5,
5
]
]
},
"passos": [
{
"onde": "D2",
"f": "=A2*B2*C2",
"en": "=A2*B2*C2",
"res": "60",
"v": 60,
"nota": "GUT da anomalia A. Arraste até D3 para a anomalia B (75).",
"ate": "D3"
}
]
},
"m13": {
"plan": {
"cab": [
"Área afetada (m²)",
"Custo unitário (R$/m²)",
"BDI"
],
"lin": [
[
35,
180,
0.25
]
]
},
"passos": [
{
"onde": "D2",
"f": "=A2*B2*(1+C2)",
"en": "=A2*B2*(1+C2)",
"res": "7.875",
"v": 7875,
"nota": "Custo direto (6.300) acrescido do BDI."
}
]
},
"m14": {
"plan": {
"cab": [
"Insumo",
"Coeficiente por m²",
"Preço",
"Custo por m²",
"Área (m²)"
],
"lin": [
[
"Argamassa (m³)",
0.02,
500,
"",
80
],
[
"Mão de obra (h)",
0.6,
30,
"",
""
]
]
},
"passos": [
{
"onde": "D2",
"f": "=B2*C2",
"en": "=B2*C2",
"res": "10",
"v": 10,
"nota": "Custo por m² da argamassa."
},
{
"onde": "D3",
"f": "=B3*C3",
"en": "=B3*C3",
"res": "18",
"v": 18,
"nota": "Custo por m² da mão de obra."
},
{
"onde": "F2",
"f": "=SOMA(D2:D3)*E2",
"en": "=SUM(D2:D3)*E2",
"res": "2.240",
"v": 2240,
"nota": "Custo direto: (10 + 18) × 80 m²."
}
]
},
"m15": {
"plan": {
"cab": [
"Limite inferior (R$)",
"Limite superior (R$)",
"Estimativa (R$)"
],
"lin": [
[
480000,
560000,
520000
]
]
},
"passos": [
{
"onde": "D2",
"f": "=(B2-A2)/C2",
"en": "=(B2-A2)/C2",
"res": "0,1538 (formate como porcentagem: 15,38%)",
"v": 0.153846,
"nota": "Amplitude relativa do intervalo (largura total ÷ estimativa)."
}
]
},
"m16": {
"plan": {
"cab": [
"VT (R$)",
"CB depreciada (R$)",
"FC",
"Reparo R (R$)"
],
"lin": [
[
150000,
280000,
1,
20000
]
]
},
"passos": [
{
"onde": "E2",
"f": "=(A2+B2)*C2-D2",
"en": "=(A2+B2)*C2-D2",
"res": "410.000",
"v": 410000,
"nota": "(Terreno + benfeitorias) × FC − reparo não considerado."
}
]
}
};
if(typeof module!=="undefined"){module.exports={EXCEL};return}
window.ExcelProfessor=EXCEL;
})();
