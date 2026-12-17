# P03 · ensaio de recuperação

Busca no navegador por código, texto normalizado, TF-IDF, sinônimos e trigramas. A similaridade ordena os resultados. Não é probabilidade nem substitui a conferência da especificação. Sem embeddings, aprendizado entre projetos ou reordenação por IA neste incremento.

No ensaio de seis descrições abreviadas elaboradas a partir da própria aba CSD de PE de novembro de 2026, o primeiro código coincidiu com o esperado em 6/6 e constou dos primeiros cinco em 6/6. Não houve aceite automático. A amostra é intencional e não mede desempenho de produção. Ver evidencias/v5/busca.json. Para reproduzir, salvar o campo registros da API em um arquivo local e executar node scripts/avaliar_busca.cjs com esse caminho. Os testes de abstenção usam material sintético isolado.

## V5.1 · base ouro derivada e baseline (15/12/2026)

Base: `tests/fixtures/busca_ouro.json`, 425 pares (consulta, unidade, código esperado) sobre a aba CSD de PE de nov/2026 (ZIP com SHA-256 registrado). **O código esperado é real; a consulta é derivada por regras** (`scripts/base_ouro_busca.py`, semente 5101): `sem_sufixo` (descrição sem o AF_), `abreviada`, `digitacao` (duas letras trocadas), `ordem_livre` (cláusulas embaralhadas) e `curta` (primeira cláusula mais números do restante). Pares cuja descrição normalizada é igual à de outra composição foram excluídos. **Não é rotulagem humana**: mede robustez a variações de escrita, não o desempenho de produção. A base humana (consultas reais de orçamentistas) continua pendente.

Medição: `node scripts/avaliar_busca_ouro.cjs refs.json pares.json`. Resultado completo em `evidencias/v5/busca_ouro.json`.

|Estilo|n|Top-1 antes|Top-1 depois|Top-5 antes|Top-5 depois|
|---|---|---|---|---|---|
|sem_sufixo|85|100%|100%|100%|100%|
|ordem_livre|85|100%|100%|100%|100%|
|abreviada|85|98,8%|98,8%|100%|100%|
|digitacao|85|98,8%|98,8%|100%|100%|
|curta|85|49,4%|49,4%|89,4%|91,8%|
|**Total**|425|89,4%|89,4%|97,9%|98,4%|

Mudança: o pedido cujas especificações numéricas constam todas na referência passou a pesar 0,9 (antes 0,55). Ganho só em top-5 de pedidos curtos. O top-1 dos pedidos curtos (49,4%) é limitado por ambiguidade real: várias composições do SINAPI diferem só por um detalhe que o pedido não traz. Por isso a tela segue exigindo conferência do escopo e não aceita nada sozinha. Os pisos do teste `tests/busca_ouro.test.cjs` (top-1 ≥ 87%, top-5 ≥ 96%) só rodam com `BUSCA_REFS` apontando para as referências geradas.

## V5.1 · reordenação semântica: resultado negativo (15/12/2026)

Teste: reordenar os 5 primeiros por similaridade LSA (TF-IDF + SVD de 100 e 200 dimensões sobre as 10.757 composições de PE), somada ao escore atual com peso 0,1 a 0,35. Resultado sobre os 425 pares: top-1 total entre 89,2% e 90,1% contra 89,6% sem reordenar (o mesmo conjunto reordenado em Python). A variação é de 1 a 2 acertos em 85, ruído. **Não foi incorporada.** O top-5 não muda por reordenar os mesmos cinco.

Diagnóstico das 43 falhas de top-1 nos pedidos curtos: em nenhuma o primeiro colocado difere do esperado apenas em números. São composições de descrição diferente que o pedido curto não distingue. Isso é ambiguidade do pedido, não falta de semântica. O caminho com mais chance é perguntar ao usuário o detalhe que falta (a tela já lista "só na referência" e "só no pedido") e uma base ouro humana. Embeddings neurais não foram testados (exigiriam modelo local no navegador ou API paga de terceiros, fora da regra de custo zero sem BYOK).

## PNCP • 15/12/2026

Consulta pública de 03/11/2026, PE, modalidade 4, primeira página, cinco contratações. Recorte da compra 18/2026 de Santa Maria da Boa Vista, documentos 4 (memória), 7 (composições) e 18 (planilha). URLs e SHA-256 em tests/fixtures/pncp_orla.json. Reprodução com Python e Poppler:

    python scripts/pncp_orla.py > /tmp/orla.json
    diff -u tests/fixtures/pncp_orla.json /tmp/orla.json

Seis linhas, cinco códigos distintos também presentes nos pares de teste. O documento indica março de 2026 e a base de pares usa novembro. A presença do código em ambos não demonstra equivalência técnica. O processo inclui documento relativo à anulação. Este material serve apenas à pesquisa textual, sem importação de preços.
Para filtrar cópias use scripts/pncp_coleta_orcamentos.py com --itens tests/fixtures/pncp_orla.json, --sinapi apontando para a lista oficial da competência e --saida em novo arquivo. A lista de pares gerada por regras não contém o catálogo. Revisar autoria, equivalência, especificações e duplicidade antes de medir precisão. Nenhum novo exemplo humano aprovado.

## 15/12/2026 · Coleta automática nos anexos do PNCP (scripts/pncp_coleta_anexos.py)
Janela 01–10/12/2026, Concorrência eletrônica, catálogo SINAPI 2026-01 PE SD (código, descrição e unidade). 103 requisições: 50 compras vistas, 40 triadas pelo objeto, 222 anexos listados, 94 arquivos lidos (PDF via `pdftotext -layout`, XLSX, ZIP com limites), 1 "banco de custos" descartado.

Linhas com SINAPI + código do catálogo + unidade igual + quantidade: 1.460 candidatas. Descartes antes de `filtrar()`: outro banco 13, código fora do catálogo 146, unidade divergente 866, sem quantidade 2.216.

**Resultado: nenhuma descrição humana confiável.** Quase todas as candidatas eram o próprio texto oficial do SINAPI, cortado na quebra de linha e às vezes com sobra da coluna do caderno técnico ("Livro SINAPI: Cálculos e…"). O filtro `trecho_do_oficial` (≥ 80 % das palavras no texto oficial, ou as 5 primeiras iguais) retirou 2.389; das 24 que sobraram, todas ainda eram texto oficial curto ou fragmento de coluna. Por isso **tests/fixtures/busca_humana.json não foi gravado**.

Conclusão de método: os orçamentos de edital copiam a descrição da CAIXA. A base humana (P03) não sai de orçamentos lidos linha a linha; precisa de outra fonte (descrição do item no próprio PNCP, memorial descritivo, pedidos reais de usuários) ou de leitura que reconstrua a descrição em várias linhas e seja revisada por gente.

## 15/12/2026 · Desambiguação por pergunta ("Detalhar o serviço")
A análise anterior mostrou que as falhas de top-1 dos pedidos curtos são ambiguidade, não falta de semântica. Solução adotada: quando nenhum candidato coincide, o Orça oferece **Detalhar o serviço**, que lista até 6 termos que separam os 10 primeiros candidatos (presentes em uns e não em outros, sem números, unidades ou palavras genéricas). O usuário escolhe o que vale para o serviço dele, a busca é refeita com o termo acrescentado, e a descrição original não muda (`refinos` fica registrado na linha e pode ser desfeito). Nada é aceito automaticamente.

Medição (`node scripts/avaliar_desambiguacao.cjs refs.json busca_ouro.json 3`, catálogo PE SD 2026-01, 405 pares cujo código existe nesse catálogo). Usuário simulado **conservador**: escolhe o PRIMEIRO termo mostrado que consta da descrição do código esperado, não o melhor.

|Estilo|n|Top-1 sem pergunta|com até 1|até 2|até 3|
|---|---|---|---|---|---|
|curta|83|49,4%|60,2%|68,7%|72,3%|
|**Total**|405|88,9%|91,4%|93,1%|93,8%|

Limite: simulação sobre a base derivada por regras; o usuário real pode escolher termo diferente. Resultado em `evidencias/v5/desambiguacao.json`; testes em `tests/desambiguacao.test.cjs` e `tests/e2e/desambiguacao.py` (320 e 1366 px).

## 15/12/2026 · Base humana: caminho definitivo
Os editais do PNCP copiam o texto da CAIXA (ver seção anterior), então a base humana passa a vir de quem usa o app. No Orça, **Exportar pares confirmados** gera `om-busca-pares` com a descrição escrita pelo responsável, os detalhes escolhidos em "Detalhar o serviço", a unidade e o código que ele confirmou (sem preço nem quantidade; nada é enviado a servidor). `scripts/base_humana_busca.py` junta esses arquivos em `tests/fixtures/busca_humana.json`, descartando texto oficial (inteiro, cortado ou com as 5 primeiras palavras iguais), consulta curta, duplicata e o mesmo texto confirmado com códigos diferentes (listado como conflito). Testes: `tests/test_base_humana_busca.py` e `tests/e2e/desambiguacao.py`. **A base ainda está vazia**: depende de orçamentos reais confirmados no app.


## 16/12/2026 · Aprendizado por confirmação e uso no PNCP
- Ao confirmar um código no Orça, a descrição (normalizada) + unidade fica guardada no aparelho (local-first, até 2.000). Na próxima busca da mesma descrição, o código confirmado vem em primeiro, com o aviso "Você já confirmou este código para esta descrição · conferir escopo". Unidade diferente não reaproveita.
- O uso do código em licitações do PNCP entra só como desempate (no máximo alguns por cento no ranking; a similaridade exibida não muda).
- Testes: tests/busca_aprendizado.test.cjs.

## 16/12/2026 · Base independente com descrições reais (PNCP)
- Origem: planilhas orçamentárias de 70 contratações publicadas no PNCP entre 01 e 15/12/2026 (scripts/pncp_coleta_anexos.py). Só entram linhas que dizem SINAPI, com código existente, unidade igual à do catálogo, quantidade e preço; descrições que copiam o texto oficial da CAIXA foram descartadas (3.882). Ficaram 187 pares de composições: `tests/fixtures/busca_pncp_real.json`.
- Medição contra as composições de PE/SD 2026-11 (`node scripts/avaliar_busca_ouro.cjs refs_C.json tests/fixtures/busca_pncp_real.json`):

|Versão|Top-1 real|Top-5 real|Top-1 sintética|Top-5 sintética|
|---|---|---|---|---|
|Antes (15/12)|36,9%|63,6%|89,4%|98,4%|
|Depois (16/12)|38,0%|70,1%|89,4%|98,1%|

- Mudanças: remove rótulos de projeto (JA-06, PM1, PV1) e "conforme projeto de esquadrias" do pedido; penaliza referência com ação diferente da pedida (limpeza, remoção, demolição...); sinônimo vaso → bacia. Testado e descartado: reduzir a penalidade de dimensão para referências genéricas (piorou o top-5 real).
- Leitura: a base real é muito mais difícil que a sintética (descrições cortadas pela quebra de linha do PDF, nomes comerciais, escolhas de código discutíveis do próprio órgão). O número real é o que vale para expectativa de uso; a confirmação humana continua obrigatória e agora é aprendida.
- Troca registrada: um pedido curto da base sintética saiu do top-5.

## Reavaliação de escopo · 16/12/2026

Comparação com o commit 94446b8. Catálogo de 10.757 composições da transcrição SINAPI PE, SD, novembro de 2026. Mesmos pedidos e catálogo para ambas as versões. O arquivo PNCP contém 187 pares efetivamente avaliados, apesar da contagem 189 no metadado legado.

|Amostra|Primeiro antes|Primeiro depois|Cinco primeiros antes|Cinco primeiros depois|
|---|---:|---:|---:|---:|
|PNCP|71/187|72/187|131/187|136/187|
|Derivada|380/425|381/425|417/425|417/425|

O ajuste trata flexões de termos, distingue ações e ambientes e reduz a influência de confirmações incompatíveis. Nas composições horárias de equipamentos, a manutenção pode representar parte do custo. A frequência do PNCP tem peso limitado. As bases foram consultadas durante o ajuste, portanto não são uma avaliação cega. A seleção final exige conferência humana. Não houve treinamento de um modelo semântico.

### Medidas decimais e divergências numéricas

A busca remove zeros fracionários finais sem converter a medida em ponto flutuante. A penalidade é maior quando falta um número solicitado do que quando diverge apenas um marcador. Permanecem os avisos para revisar especificações. Na mesma amostra de desenvolvimento PNCP, a primeira posição passou de 72 para 75 em 187 e as cinco primeiras de 136 para 138. Nos 425 pares derivados permaneceram 381 e 417. O ajuste foi escolhido usando essas amostras. Não é validação cega nem estimativa de precisão em obras novas.

### Preservação de códigos técnicos

O filtro de etiquetas de esquadrias passa a reconhecer uma lista delimitada de prefixos. Antes, podia remover DN25, PN20 ou FCK25 no fim da descrição. No catálogo PE SD de novembro de 2026 com 10.757 composições, a primeira posição passou de 75 para 77 entre 187 pares PNCP e os cinco primeiros mantiveram 138. A base derivada manteve 381 e 417 de 425. A medição usa as mesmas consultas de desenvolvimento, sem validação cega. A identificação continua sujeita à confirmação de unidade, material e escopo.
