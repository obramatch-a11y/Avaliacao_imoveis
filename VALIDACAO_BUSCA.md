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
