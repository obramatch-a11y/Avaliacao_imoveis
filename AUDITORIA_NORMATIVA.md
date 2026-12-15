# Auditoria de rastreabilidade • 15/12/2026

**P08 [~]**. Revisão de código e ensaios dirigidos sobre a estação V4 e seus critérios urbanos. Não certifica conformidade de um projeto nem substitui revisão técnica do laudo. Referências de cláusulas e sínteses próprias. As cópias privadas foram lidas fora do repositório e não integram a distribuição.

## Documentos e controle de edição

|Chave|ABNT NBR consultada em cópia autorizada|Aplicação e ressalva|
|---|---|---|
|G|14653-1, segunda edição de 27/06/2019|Procedimentos gerais. Confirmar incorporação da versão corrigida de 2019.|
|U|14653-2, segunda edição de 03/02/2011|Imóveis urbanos. A edição é compatível com a referência pública abaixo. Verificar remissões à edição anterior da parte geral antes de homologar decisões.|
|R|14653-3, segunda edição de 27/06/2019|Imóveis rurais. Não foi possível confirmar na cópia a incorporação da versão corrigida 2 de 2022. Não habilitar enquadramento rural com regras urbanas.|

A [relação técnica da ANTT](https://www.gov.br/antt/pt-br/assuntos/rodovias/normativos-de-rodovias/organismos-de-inspecao-acreditados-oias-normas/organismos-de-inspecao-acreditados-oias-normas) distingue essas versões. Ela é evidência secundária. A vigência definitiva na data do serviço e o teor das erratas ainda exigem conferência no [catálogo da ABNT](https://www.abntcatalogo.com.br/). Acesso de pesquisa em 15/12/2026. A homologação das partes 1 e 3 depende da obtenção ou identificação das versões corrigidas. Os PDFs não são dependências dos testes.

## Matriz

Cada linha contém um controle delimitado. [X] refere-se exclusivamente ao comportamento testado. [~] indica cobertura parcial, [!] depende de fonte externa, [ ] não implementado no recorte inspecionado. O resultado de triagem nunca é aprovação do laudo. Os testes estão em tests/test_normas_v5.py, salvo indicação em contrário.

|ID|Fonte e aplicabilidade|Interpretação resumida|Arquivo e função|Teste e evidência|Situação|
|---|---|---|---|---|---|
|G01|G 6.8.1, apresentação|Há margem limitada para arredondar resultados e limites. Não arredondar antes da classificação.|static/revisao-urbana.js · IE.revisaoUrbana|Leitura do aviso de 1%. Faltam teste e controle da divergência do valor adotado.|[~]|
|G02|G 7.2, 7.3, U 8.2.4, escolha de método|Distinguir valor e custo. Verificar a origem do terreno e a escolha do método das benfeitorias.|app/custos.py · evolutivo, involutivo|test_fc_e_depreciacao confere valor, sem validar a escolha profissional.|[~]|
|G03|G 9 e 10, U 10.1 e 10.2, laudos|Conferir finalidade, dados, método, ressalvas, data, identificação e demais requisitos conforme modalidade.|static/revisao-urbana.js · IE.revisaoUrbana|Oito agrupamentos documentais. A contagem não atesta preenchimento, autenticidade ou assinatura. Conferir também exportação.|[~]|
|U01|U tabela 1, item 2, regressão|Contar somente registros usados e regressores efetivos, sem contar duas vezes o intercepto.|app/nbr14653.py · grau_item2 e app/modelagem.py · ajustar_modelo|test_quantidade_efetiva e test_triagem_urbana. Para k=2, mudanças em 9, 12 e 18. Um registro ausente altera a classe no ensaio integrado.|[X]|
|U02|U tabela 1, itens 5 e 6, regressão|Avaliar separadamente o pior valor-p bicaudal dos regressores e a significância global F.|app/nbr14653.py · grau_item5 e grau_item6|test_limites_inclusivos. Testados o limite, o próximo número representável e entradas inválidas.|[X]|
|U03|U tabela 1, item 4, extrapolação inferior|Distinguir uma variável e múltiplas. Conferir efeito individual e conjunto na escala original.|app/nbr14653.py · item4_extrapolacao|test_extrapolacao_inferior. Exercita a fronteira da variação em uma e duas variáveis com modelo linear positivo.|[X]|
|U04|U tabela 1, item 4, limite superior|A hipótese legada de duas vezes o máximo não deve ser convertida em autorização urbana por analogia com R. O grau calculado internamente é condicional.|app/modelagem.py · ajustar_modelo e static/revisao-urbana.js · update|test_triagem_urbana comprova revisão obrigatória e teto nulo. Auditar demais consumidores de item4.grau e obter interpretação documentada.|[~]|
|U05|U 9.2.1.1, 9.2.1.6 e tabela 2, pontuação|Verificar soma, mínimos por item e condições documentais cumulativamente. Grau de precisão não soma pontos.|static/revisao-urbana.js · assess, update|Inspeção das faixas 6, 10 e 16 e requisitos adicionais. Sem novo ensaio automatizado do painel. Tratar separadamente a hipótese de 9.2.1.6.1.|[~]|
|U06|U tabela 5, precisão|Usar o intervalo de confiança de 80% relativo à tendência central. Acima do último limite, deixar sem classe e justificar.|app/nbr14653.py · grau_precisao e app/modelagem.py · ajustar_modelo|test_limites_inclusivos e test_triagem_urbana. A escolha de 95% para exibição não alterou o intervalo de classificação.|[X]|
|U07|U A.2 a, contagem por característica|Mínimos por categoria variam com a amostra efetiva.|app/nbr14653.py · micronumerosidade|test_contagens em n=30, 31, 40, 99, 100 e 101, no mínimo e abaixo dele.|[X]|
|U08|U 8.2.1.2.2, A.5 a A.7, qualitativas|Evitar interpolar dicotomias, justificar a escala alocada, distinguir códigos ajustados e bloquear extrapolação.|app/modelagem.py · validar_especificacao, ajustar_modelo|test_variaveis_qualitativas rejeita 0,5 no domínio binário e ordinal sem mapa. Faltam verificação integral da escala e modelo de códigos ajustados.|[~]|
|U09|U 3.77 e 8.2.1.2.2 b, proxy|Exigir origem independente e verificar pertinência. Mapa informado não é comprovação de fonte.|app/modelagem.py · validar_especificacao|test_variaveis_qualitativas rejeita mapa sem justificativa. Fonte numérica sem mapa não recebe a mesma validação.|[~]|
|U10|U 8.2.1.5 e A.10.1, arbítrio|Separar campo de arbítrio do intervalo estatístico. Documentar influência omitida. Conferir interseção aplicável à avaliação intervalar.|app/modelagem.py · ajustar_modelo|test_triagem_urbana distingue limites de 15% do IC. A exibição dos limites não comprova adoção justificada nem valida a interseção para valor arbitrado.|[~]|
|U11|U 8.2.4, 8.3.1.3 e 8.3.1.4, evolutivo|Aplicar a perda física sobre parcela depreciável. Somar terreno e reedição antes de aplicar FC. Ross-Heidecke é uma escolha metodológica do sistema.|app/custos.py · evolutivo, ross_heidecke|test_fc_e_depreciacao comprova preservação do terreno, residual e FC acima e abaixo de 1. A ausência do FC impede o cálculo.|[X]|
|U12|U 9.5, tabelas 10 e 11, fundamentação do evolutivo|Avaliar separadamente origem do terreno, reedição e qualidade da evidência de FC. Examinar a exceção de 9.5.2.1 antes de pontuar.|app/custos.py · evolutivo|A função calcula o valor. Não foi localizada classificação completa dessas tabelas no motor examinado.|[ ]|
|U13|U 8.3.1.1 e 8.3.1.2, custo|Conferir áreas equivalentes, exclusões, adicionais e quantitativos. A referência isolada de CUB não fecha orçamento.|app/custos.py · evolutivo|tests/test_custos.py · test_evolutivo_area_relativa_condominio. Revisar NBR 12721 em edição aplicável e boletins de origem.|[~]|
|R01|R tabelas 2, 3 e 6 e A.2, rural|Contagens e limites rurais não são intercambiáveis com os urbanos. Separar domínio e bloquear classificação automática rural.|app/nbr14653.py · grau_item2, item4_extrapolacao, regras urbanas|Comparação documental. Sem validação rural executável e sem verificação integral das erratas.|[!]|

## Reprodução e próximos controles

Em ambiente com requirements.txt executar `python -m pytest -q tests/test_normas_v5.py`. Em 15/12/2026 foram aprovados nove testes, incluindo as três parametrizações. Dados sintéticos exclusivos de teste. As referências normativas foram conferidas manualmente. Os testes não validam o status editorial dos documentos.

1. Verificar edições corrigidas e registrar a decisão técnica sobre o limite superior urbano antes de automatizar pontuação.
2. Verificar consumidores de resultados sem avaliando. O indicador parcial de resumo_fundamentacao pode omitir o item 4 quando indisponível. Não transpor esse teto para o laudo.
3. Auditar o cálculo e os documentos exportados para métodos de fatores, renda, involutivo, avaliação intervalar e laudo simplificado. Testar campos ausentes, reabertura, justificativas e divergências entre tela e arquivo.
4. Solicitar revisão independente por responsável habilitado e registrar escopo, versão e ressalvas. NBR 13752, 16747, 15575, 5674 e 16280 não foram validadas neste recorte.
