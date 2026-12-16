# Orça • memória analítica, ABC e BDI

Incremento V5 de 15/12/2026. O cálculo usa serviços confirmados da versão aberta. Itens pendentes e rejeitados permanecem fora. Os cenários acompanham a versão e são recalculados quando as confirmações mudam. Os resultados não substituem a referência do método evolutivo.

## Procedimento para ensaio

1. Abra o orçamento e confirme os códigos e o escopo. Confira a quantidade de serviços confirmados e o subtotal. Nos cortes ABC, 80% e 95% são escolhas iniciais editáveis. O item que ultrapassa um corte permanece na classe vigente no início de sua participação. O gráfico mostra os primeiros 15 itens e pode ser expandido. A exportação abrange todas as linhas.
2. Em Composições e insumos, copie os cabeçalhos abaixo. Use ponto e vírgula ou tabulação, preserve códigos como texto e use vírgula decimal. Cada linha define o consumo unitário no pai.
3. Declare tipo, origem, versão e justificativa da composição. A opção de transcrição não autentica sua origem. Confira unidades, encargos, produtividade, perdas e regime no documento de origem. Coeficientes de auxiliares multiplicam os coeficientes de seus filhos. Apenas as folhas integram o total de insumos. Confira a diferença de cada serviço em relação ao preço adotado e o alerta de cobertura parcial. A tabela de serviços continua usando o custo confirmado.
4. Em BDI analítico, informe cada percentual, incluindo zeros intencionais. Documente a incidência dos tributos, a data, o regime e as rubricas já embutidas. O cenário geral aplica o fator aos confirmados. O diferenciado aplica somente à linha selecionada e conserva as demais pelo custo direto. Cenários não se acumulam com a taxa simples.
5. Exporte os CSV de serviços, insumos, memória e cenários. Os subtotais auxiliares têm coluna própria para evitar somas duplicadas.

~~~text
Pai;Tipo;Código;Descrição;Unidade;Coeficiente;Preço
~~~

Tipos aceitos incluem material, mão de obra, equipamento, encargo, auxiliar e outro. Preço obrigatório e positivo nas folhas, vazio em auxiliares. A transcrição está limitada a 5.000 vínculos, 1,5 milhão de caracteres, 40 níveis e 12.000 ocorrências expandidas. Códigos duplicados por pai, dados conflitantes, ciclos e preços ausentes interrompem o processamento. Não há conversão dimensional implícita. O cálculo usa números de ponto flutuante sem arredondamento intermediário. A saída monetária na tela tem duas casas e a memória CSV preserva precisão adicional. Falta homologar regras contábeis de arredondamento por contrato.

## Evidência

Execute `node --test tests/analitico.test.cjs`. Passaram 17 testes de cálculo e tratamento de erros, incluindo referência circular, insumo compartilhado, limites das classes, coeficientes, inconsistência entre custo sintético e analítico, taxa por serviço, zero explícito e tributos inválidos.

Em Chromium isolado com o CSS do Orça, um ensaio sintético de duas unidades a 50 gerou subtotal 100. Com duas auxiliares por unidade, 2,5 unidades de material por auxiliar e preço 10, a decomposição também totalizou 100. Com lucro hipotético de 10% e as demais parcelas explicitamente zeradas, o cenário exibiu 110. O teste verificou dois salvamentos, a exportação do CSV e ausência de estouro global nas 12 larguras de 320 a 1.920 px. Esse ensaio não comprova cobertura SINAPI.

## Fontes e limites

- [TCU, Orientações para elaboração de planilhas orçamentárias, fórmula de cálculo do BDI](https://portal.tcu.gov.br/data/files/BF/21/7F/EE/965EC710D79E7EB7F18818A8/Orientacoes_elaboracao_planilhas_orcamentarias_obras_publicas.PDF#page=91) e [Acórdão 2622/2013](https://portal.tcu.gov.br/data/files/DD/67/11/18/73D0E410504D80E42A2818A8/036.076-2011-2%20processo%20administrativo%20BDI.pdf#page=110). Modelo referencial com parcelas em fração, [(1+AC+S+G+R)×(1+DF)×(1+L)/(1−I)]−1. Não define incidência tributária individual. O [Acórdão 3290/2026](https://pesquisa.apps.tcu.gov.br/doc/acordao-completo/3290/2026/Plen%C3%A1rio) delimita seu estudo de transição tributária excluindo o BDI de engenharia. As alíquotas precisam de revisão específica para cada obra.
- [OrçaFascio](https://suporte.orcafascio.com/artigos-suporte/gerando-relatorios-de-curva-abc-do-orcamento), [AltoQi Visus](https://suporte.altoqi.com.br/hc/pt-br/articles/360057746393) e [Sienge](https://ajuda.sienge.com.br/support/solutions/articles/153000200903-ecustos-central-de-ajuda) orientaram a separação de relatórios e cenários de BDI.
- [Autodesk](https://help.autodesk.com/cloudhelp/ENU/Build-Cost/files/budgets-and-contracts/Cost_Budget_Code_Setup.html), [Procore](https://support.procore.com/faq/what-fields-are-in-an-estimate-and-how-are-they-calculated), [CostX](https://www.rib-software.com/pdf/en/rib-costx-brochure.pdf#page=4) e [referência do TRF2 ao Volare](https://trf2.jus.br/sites/default/publico/2026-04/ter-volare.pdf#page=2) serviram para identificar escopos de orçamento e comparação. Sem reprodução de bases privadas ou alegação de superioridade. Compor 90 e TCPO demandam fontes mais completas.

Permanecem pendentes a ligação direta a arquivos analíticos nacionais da CAIXA, reconciliação dimensional e tributária, múltiplos grupos de BDI dentro da mesma proposta, planilhas analíticas com fórmulas, PDF dedicado, cotações, fornecedores, cronograma e curva S.

## Conferência do Excel em 15/12/2026

O arquivo baixado em tests/e2e/sinapi_v5.py contém as abas ABC de serviços, ABC de insumos, Abertura, Conferência e Aceites. O Excel também registra fontes e, quando há dados, pendências e cenários de BDI. As abas complementares representam o cálculo no momento da exportação. Apenas a multiplicação do orçamento sintético é uma fórmula dinâmica. Para recalcular a decomposição após alterações, gerar outra planilha no sistema. Não somar a coluna de auxiliares com a de insumos.

## V5.1 · Excel com fórmulas vivas, curva S e cotações (15/12/2026)

**Excel (`POST /api/orca/xlsx`, `app/orca_xlsx.py`).** Recebe parcelas do BDI, serviços (etapa, código, descrição, unidade, quantidade, custo unitário) e, opcionalmente, o cronograma por etapa. Gera as abas BDI, Orçamento, Cronograma e Curva S com **fórmulas** (BDI multiplicativo, custo e preço total, peso, soma por etapa, desembolso por período e acumulado). Alterar uma parcela do BDI, uma quantidade ou um percentual do cronograma recalcula a planilha no próprio Excel.

Regras: todas as fórmulas vêm de modelos fixos do servidor e texto do cliente entra só como texto (teste com `=HYPERLINK(...)`). Custo ausente fica em branco, o serviço é sinalizado e não entra no total. Percentuais do BDI informados explicitamente (zero só se intencional); tributos < 100%. Cada etapa do cronograma precisa de percentuais somando 100 e toda etapa dos serviços precisa estar distribuída. Limites: 500 serviços, 60 períodos.

Evidência: `tests/test_orca_xlsx.py` (16 testes). O arquivo é recalculado de forma independente no LibreOffice e conferido contra o cálculo direto: fator de BDI 0,2254667, custo 3.300,00, preço com BDI 4.044,04, desembolso do período 1 = 796,55 e curva S acumulada fechando em 100%. O ensaio não comprova cobertura SINAPI.

**Cotações (`static/cotacoes.js`, 6 testes Node).** Compara cotações de fornecedores sem buscar preço: descarta preço ausente/zero/texto, cotação sem data, futura, vencida ou sem fornecedor (motivo listado); calcula menor, mediana e média das válidas; avisa quando há menos de 3 válidas, quando se misturam preços com e sem frete e quando o menor preço está mais de 30% abaixo da mediana. É sugestão: a adoção continua sendo decisão do orçamentista, com justificativa.

**Ainda não feito neste incremento:** ligação dessas funções à tela do Orça (botão de baixar a planilha com fórmulas, quadro de cronograma, quadro de cotações), PDF dedicado (segue a impressão do navegador) e histórico de versões do orçamento com comparação.
