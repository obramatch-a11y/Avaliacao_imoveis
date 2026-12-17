# Academia ObraMatch · continuidade

Atualizado em 17/12/2026. Estados: Não iniciado, Em implementação, Implementado, Testado, Validado, Publicado, Bloqueado.
"Testado" é teste automatizado local. Nada deste documento foi homologado por revisor normativo ou testado com alunos.

## Último checkpoint
Branch `academia/v6-pratica`, PR #32 (rascunho). Produção ainda em `348dd15`.
Merge e publicação foram autorizados pelo André em 17/12/2026, mas bloqueados pelo controle automático da sessão: aguardam confirmação explícita na conversa.
Testes antes do envio: pytest 700/5 ignorados, Node 134/0, Chromium casos, V6 (32 lições na nova ordem) e vídeos em 7 larguras.
Ensaios e2e que já falhavam em `348dd15` e continuam falhando (não são regressão): residencia, avanco_orca, professor_google, professor_sync.

## Situação encontrada
- Produção (`/versao`): `348dd15`, igual a `main` (PR #31).
- PR #32 (`academia/v6-pratica`): rascunho, sem merge, não publicado.
- Antes das mudanças: pytest 700 aprovados e 5 ignorados; `node --test` 126 aprovados; percursos Chromium da V6 e dos vídeos aprovados.

## Entregas

| Entrega | Estado | Evidência ou pendência |
|---|---|---|
| Correção, nota e avanço (caso guiado, estatística, Professor, oficinas) | Testado | `tests/academia_v6_browser.py`. Sem ensaio com login Google real e sincronização |
| Dez casos integrais (V6.1) | Testado | `static/casos-integrais.js`, `tests/casos_integrais*.{cjs,py}`. Falta revisão técnica do conteúdo, fotografias e bases extensas |
| Painel de competências (V6.1) | Testado | `static/jornada.js`. Lê caso guiado, estatística, oficinas e casos integrais. Não lê o caderno cifrado do Professor |
| Modelo e exportação de laudo por caso | Testado (CSV); Implementado (TXT) | Sem avaliação de mérito do texto |
| Videoaulas | Em implementação | 13 trechos em 9 módulos, conferidos só por transcrição. M01, M02, M07, M12 e M14 sem trecho. Imagem e som não validados |
| Laboratório estatístico | Em implementação | Gráficos da V6. Falta ensino em oito passos por indicador, edição livre de dados e conferência com Statsmodels/Excel |
| Residência | Em implementação | 4 casos sequenciais em `residencia.html` e 10 dossiês breves. Falta fluxo único da contratação ao laudo |
| Tutor adaptativo | Em implementação | Local e determinístico. Sem perfil único entre Professor e Biblioteca |
| Revisão espaçada | Testado só nas oficinas | Casos integrais ainda sem fila de revisão |
| Banca | Em implementação | Escrita, sem correção de mérito |
| Portfólio | Implementado | Exporta JSON, agora com os casos integrais. Sem importação |
| 420 horas | Não iniciado como carga comprovada | Somente planejamento; falta medir com alunos |
| SINAPI: contratações antigas sem serviço vinculado | Não verificado nesta etapa | Auditar Licitação → Serviço → SINAPI → Orçamento → Avaliação |
| Auditoria normativa | Bloqueado | Requer revisor qualificado e texto vigente. Referências dos casos são indicativas |
| Publicação | Não iniciado | Depende de autorização para integrar em `main` |

## Matriz única (V6.2, resolvido)
`static/curriculo.js` define AV01–AV14 (420 h) e a qual módulo pertence cada atividade: 32 lições do Professor, 10 do caso guiado, 10 de estatística, 9 oficinas e 10 casos.
Os IDs gravados (m01…m16b, u, s, lab, c) não mudaram; não houve reescrita de dados dos alunos.
Conteúdo dos antigos M12–M16 preservado: M12 (manifestações) → AV03, M13 (reparo) e M14 (SINAPI) → AV11, M15 (precisão) → AV13, M16 (integração) → AV14.
O Professor passou a ordenar as lições pela matriz e mostra 14 módulos. `percurso` (trabalhos por lição) foi mantido.
Lacuna real: AV02 (normas e ética) só tem decisões críticas dos casos 1, 4 e 6; falta aula própria.

## Critérios dos casos
2 respostas numéricas e 3 decisões, 2 pontos cada. Aprovação com mais de 7 e nenhum erro crítico. Gabarito recalculado em `tests/casos_integrais.cjs`. O gabarito está no JavaScript do navegador: serve a treino, não a prova certificadora.
Armazenamento: `obramatch.casos.integrais.v1`.

## Reproduzir
`PYTHONPATH=. python -m pytest -q`, `node --test tests/*.cjs`, `python tests/casos_integrais_browser.py`, `python tests/academia_v6_browser.py`, `python tests/videos_browser.py`.

## Rollback
Antes da publicação não há o que reverter. Depois do merge, reverter o commit de merge; as chaves do navegador são novas e podem permanecer.

## Próxima ação
1. Com a confirmação: tirar o PR #32 de rascunho, fazer merge em `main`, conferir `/versao` no Render e validar a jornada pública.
2. Aula própria para AV02.
3. Auditar o fluxo SINAPI das contratações antigas.
4. Completar videoaulas e laboratório estatístico.
