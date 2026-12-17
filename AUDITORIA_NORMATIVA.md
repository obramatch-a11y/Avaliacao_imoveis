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

## Matriz V5.2 · 16/12/2026

Tipo: **N** requisito normativo · **R** recomendação técnica · **E** boa prática estatística · **P** decisão de produto.
Situação: [X] testado no escopo indicado · [~] parcial · [ ] não implementado. Nenhuma linha declara conformidade integral do laudo.

|ID|Norma e edição|Item|Requisito (síntese)|Tipo|Implementação (arquivo · função)|Teste|Evidência|Limitações|Situação|
|---|---|---|---|---|---|---|---|---|---|
|V01|NBR 14653-2:2011|Tabela 1, item 2|n mínimo 6(k+1), 4(k+1), 3(k+1)|N|app/nbr14653.py · grau_item2|tests/test_normas_v5.py|limites inclusivos testados|conta só dados usados; não fecha o grau sozinho|[X]|
|V02|NBR 14653-2:2011|Tabela 1, itens 5 e 6|significância dos regressores (10/20/30%) e do F (1/2/5%)|N|app/nbr14653.py · grau_item5, grau_item6|tests/test_normas_v5.py|pior p bicaudal e F separados|não avalia coerência econômica dos sinais|[X]|
|V03|NBR 14653-2:2011|Tabela 1, item 4|extrapolação|N|app/nbr14653.py · item4_extrapolacao|tests/test_normas_v5.py|efeito individual e conjunto|limite superior urbano pendente de decisão técnica (U04)|[~]|
|V04|NBR 14653-2:2011|Tabela 5|precisão pela amplitude do IC 80% (30/40/50%)|N|app/nbr14653.py · grau_precisao|tests/test_normas_v5.py; tests/professor.test.cjs (m15)|aula M15 usa os mesmos limites|precisão não soma pontos com fundamentação|[X]|
|V05|NBR 14653-2:2011|A.2 a)|micronumerosidade por característica|N|app/nbr14653.py · micronumerosidade|tests/test_normas_v5.py|n = 30, 31, 40, 99, 100, 101|—|[X]|
|V06|NBR 14653-2:2011|A.2.1.4|autocorrelação com pré-ordenação pelos ajustados|N|app/estatistica.py · regressao (durbin_watson)|tests/test_estatistica.py|ordem por valores ajustados|DW sem tabela crítica no app|[~]|
|V07|NBR 14653-2:2011|Anexo B|tratamento por fatores com fonte|N|app/fatores.py|tests/test_fatores.py|citação ±30% inexistente removida (15/12)|limites por grau conferidos na Tabela 3; aula M09 não repete números|[X]|
|V08|NBR 14653-2:2011|8.3.1.1.3|custo a partir do CUB com parcelas adicionais|N|app/nbr12721.py; app/custos.py · evolutivo|tests/test_nbr12721.py|fórmula com OFe − OFd|valores das parcelas são do avaliador|[X]|
|V09|NBR 12721:2006|8.3.5|itens não incluídos no CUB|N|app/nbr12721.py · NAO_INCLUIDOS_NO_CUB; aviso no evolutivo|tests/test_nbr12721.py (dez itens)|aviso quando base = CUB sem parcelas|não verifica se o avaliador somou corretamente|[X]|
|V10|NBR 12721:2006|5.7.3|coeficientes de equivalência por tipo de área|N|app/nbr12721.py · verificar_coeficiente|tests/test_nbr12721.py|faixas conferidas|só alerta; não bloqueia|[X]|
|V11|NBR 14653-2:2011|8.3.1.3 e 8.3.1.4|depreciação sobre a parcela depreciável; terreno não deprecia|N|app/custos.py · evolutivo, depreciacao|tests/test_evolutivo_v51.py; tests/test_evolutivo_metodos.py|trava de dupla depreciação; residual|métodos linear e por componentes são escolhas técnicas do avaliador|[X]|
|V12|Literatura (Ross, Heidecke)|—|coeficiente Ross-Heidecke|R|app/custos.py · ross_heidecke|tests/test_auditoria_independente.py|racionais exatos; exemplo de Dantas|tabela de estados a–i conforme literatura|[X]|
|V13|NBR 14653-1:2019|conceitos|valor de mercado e data de referência|N|aula static/licoes-v5/m01.mjs|tests/professor.test.cjs|conteúdo didático|não é verificação de laudo|[~]|
|V14|—|—|Shapiro-Wilk, Anderson-Darling, Jarque-Bera, BP, White|E|app/estatistica.py|tests/test_normalidade.py; tests/test_laboratorio_v51.py|conferidos com scipy/statsmodels|baixa potência com n pequeno (explicado no guia)|[X]|
|V15|—|—|Cook, DFFITS, DFBETAS, PRESS, VC, AIC/AICc/BIC|E|app/estatistica.py; app/laboratorio.py|tests/test_laboratorio_v51.py; tests/test_lab_guia.py|fórmula do AIC no Excel = app|AIC só compara modelos com mesma resposta|[X]|
|V16|—|—|interação com efeitos principais (princípio hierárquico)|E|app/laboratorio.py · alertas_interacao|tests/test_lab_guia.py|alerta quando falta efeito principal|não bloqueia; o avaliador justifica|[X]|
|V17|—|—|não escolher modelo só pelo R²; não retirar amostras automaticamente|E|app/laboratorio.py (Pareto); guia dos indicadores|tests/test_laboratorio_v51.py|fronteira RMSE × regressoras × Cook|decisão final é humana|[X]|
|V18|—|—|CUB: só fonte oficial, competência impressa, 19 projetos, cópia histórica identificada|P|app/cub_adaptadores.py; app/cub_dados.py; scripts/coletar_cub.py|tests/test_cub_*.py|25 UFs; AL e TO sem fonte automática|AL bloqueado por desafio anti-robô; TO só demonstrativo|[~]|
|V19|—|—|SINAPI: origem oficial, SHA-256, competência, regime, sem zero para ausente|P|app/sinapi_caixa.py; app/sinapi_transcricao.py|tests/test_sinapi_*.py|162 combinações idênticas ao ZIP|transcrição depende do espelho no GitHub|[X]|
|V20|—|—|PNCP: só APIs oficiais; contagem por contratação|P|scripts/pncp_indicadores.py; app/pncp_dados.py|tests/test_pncp_*.py|1ª coleta: 9 contratações, 241 códigos|amostra em formação; PDFs escaneados não lidos|[~]|

### Não validado (fora do escopo desta auditoria)
NBR 13752 (perícias), 16747 (inspeção predial), 15575 (desempenho), 5674 (manutenção) e 16280 (reformas): o app traz conteúdo didático e matriz GUT (prática de mercado, IBAPE), sem verificação normativa automatizada. Revisão independente por responsável habilitado segue recomendada antes de uso em laudo.

## Conferência dirigida de 16/12/2026

Foram reabertas as cópias de trabalho das Partes 1, 2 e 3. A [lista pública da ANTT](https://www.gov.br/antt/pt-br/assuntos/rodovias/normativos-de-rodovias/organismos-de-inspecao-acreditados-oias-normas/organismos-de-inspecao-acreditados-oias-normas) identifica a versão corrigida de 2019 da Parte 1 e a segunda correção de 2022 da Parte 3. As cópias consultadas não permitiram confirmar todas as correções. A revisão é parcial e não concede aprovação automática.

|Controle|Implementação e ensaio|Limite remanescente|
|---|---|---|
|G01 · Parte 1, 6.8.1|A função adoption em static/revisao-urbana.js confere o arredondamento do resultado em relação à estimativa sem arredondar. Teste nos dois limites de 1% e imediatamente além.|Os limites publicados de intervalos devem ser conferidos separadamente.|
|G03 · documentação|A conferência atual é exportável em TXT com assinatura da matriz, data de referência, pendências, evidências, critérios e valores. Uma revisão anterior deixa de ser reaproveitada se mudar a data ou a unidade da estimativa.|O TXT é uma ficha de trabalho. Atestar fontes, vistoria, conteúdo e assinatura continua sendo tarefa do responsável.|
|U05 · Parte 2, 9.2.1.1 e tabela 2|A soma não compensa item obrigatório abaixo do mínimo. A seleção de arbítrio sinaliza a incompatibilidade com o grau III. O painel indica documentos incompletos.|Não enquadra modelo nulo nem emite grau final.|
|U10 · Parte 2, 8.2.1.5 e A.10.1|A decisão é registrada separadamente do arredondamento. Se solicitado, o app intersecta o campo de arbítrio com o intervalo de confiança de 80% para valor de mercado ou de predição de 80% para preço. Para valor arbitrado, conserva a largura absoluta do intervalo na escala original e o recentra no valor escolhido antes da interseção.|A suficiência da justificativa e a aplicabilidade de uma faixa simétrica após transformações exigem revisão técnica.|
|U07 e R01 · anexos A.2|Teste com 31 observações e três exemplares da categoria. A triagem urbana e a rural preservam critérios próprios. O alerta rural sobre divergência entre tabela e anexo permanece separado.|Conferir a versão corrigida e as categorias efetivamente consideradas no caso concreto.|

Evidências reproduzíveis em tests/continuidade.test.cjs, tests/auditoria/test_continuidade.py e tests/e2e/revisao_percurso.py. Os ensaios de navegador usam somente projetos sintéticos. O código de extrapolação superior urbana conserva o aviso de interpretação pendente.

### Complemento G01 · publicação dos limites

O painel aceita os dois limites a publicar e verifica separadamente a variação de cada um em relação ao extremo correspondente da faixa simulada antes do arredondamento. Quando apenas um extremo é preenchido, falta o outro. Inversão, excesso de tolerância e indisponibilidade da faixa solicitada geram pendências. Os valores informados e as ressalvas acompanham a ficha TXT. A conferência é opcional, exige bases positivas e não valida por si só a escolha do intervalo. Continuam abertas as ressalvas de escopo e versão acima.

### Regressão urbana · fronteiras transformadas

O ensaio com dez registros (x de 1 a 10) reproduziu uma falsa extrapolação em ln(10). A inversão retornava 10,000000000000002. Para logaritmo, raiz e inversa, o cálculo agora recupera o extremo original se o valor fornecido coincide exatamente com o extremo transformado. Não há margem adicional para aceitar observações externas. O teste em tests/test_nbr14653_2.py verifica as duas fronteiras e os dois lados externos para as três transformações. A interpretação do teto superior continua condicionada à revisão profissional.
