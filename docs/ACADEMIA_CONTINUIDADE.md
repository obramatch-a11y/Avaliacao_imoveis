# Academia ObraMatch · continuidade

Atualizado em 17/12/2026. Estados: Não iniciado, Em implementação, Implementado, Testado, Validado, Publicado, Bloqueado.
"Testado" é teste automatizado local. Nada deste documento foi homologado por revisor normativo ou testado com alunos.

## Último checkpoint
V6.3 (navegação) publicada: PR #33 em `main` `ae9edfe`, `/versao` do Render confirma `ae9edfea30cf`, páginas /static/estudo.html, /base e residencia.html respondem 200. V6.4 (correção no servidor) publicada: PR #34, `main` em `e08d58f`, `/versao` confirma. Em produção: POST de correção devolveu 10/10 para o caso 3, `/static/casos_integrais.json` e `/app/casos_integrais.json` dão 404, o arquivo público não contém gabarito, Chromium a 390 px corrigiu o caso sem erros de JS ou 404.
Publicação anterior:
Publicado em 17/12/2026: `main` em `8a52393` (merges `3abe317` e `8a52393`), `/versao` do Render confirma `8a5239301f82`. PR #32 consta como merged.
O GitHub devolveu 503 ao tirar o PR de rascunho; o merge foi feito por git com `--no-ff`, autorizado pelo André.
Validação pública (Chromium, 320/390/768/1366 px): sem erros de JS nem 404 em /static; curriculo com 14 módulos; caso 1 corrigido com 10/10 e mantido após recarregar; caso guiado com 0/10, 10/10, avanço à aula 2 e retomada após recarregar; clínica com 48 pontos; /base e residencia.html respondem 200.
Não validado: login Google real, reprodução de vídeos do YouTube (a biblioteca carrega), aparelhos físicos.
Ensaios e2e que já falhavam em `348dd15`: residencia, avanco_orca, professor_google, professor_sync.

## Navegação V6.3 (17/12/2026)
Pedido do André: plataforma pouco fluida e vídeo difícil de achar.
`static/navegacao.js/.css`: barra fixa com 5 áreas (Aulas, Vídeos, Praticar, Casos, Progresso), cartão "Continue de onde parou" e ferramentas abertas uma por vez com botão de voltar. Âncoras antigas (#practice, #statsLab, #norma…) continuam funcionando. Altura da área Aulas no celular caiu de 14.306 px para cerca de 3.550 px.
`static/videos-destaque.js/.css`: vídeo como cartão visível dentro da aula (antes do exercício), nas oficinas, no Professor e na área Vídeos. Capa local; nada é carregado do YouTube antes do clique.
`window.Academia.ir(rota)` e `Academia.segmento('guiado'|'estat')` são usados pelos testes.

## Rollback
`git revert -m 1 8a52393 && git revert -m 1 3abe317` na `main` e push (o Render reimplanta sozinho), ou reimplantar o deploy de `348dd15` no painel do Render. Os dados dos alunos ficam no navegador e não são afetados.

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
| Laboratório estatístico | Em implementação | Gráficos da V6 + V6.9 (dados livres, 8 passos por indicador, planilha de conferência). Faltam as 20 experiências guiadas e validação por especialista |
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
AV02 (normas e ética): resolvido na V6.5 com seis aulas próprias, além das decisões críticas dos casos 1, 4 e 6.

## Critérios dos casos
2 respostas numéricas e 3 decisões, 2 pontos cada. Aprovação com mais de 7 e nenhum erro crítico. Gabarito recalculado à mão em `tests/test_academia_correcao.py`.
Armazenamento: `obramatch.casos.integrais.v1`.

## Reproduzir
`PYTHONPATH=. python -m pytest -q`, `node --test tests/*.cjs`, `python tests/casos_integrais_browser.py`, `python tests/academia_v6_browser.py`, `python tests/videos_browser.py`.

## Casos em três níveis e planilhas Excel (V6.7, Testado)
Níveis por caso (`static/casos-integrais.js`): **Guiado** (base padrão, dicas nos campos, planilha com o passo a passo; não conta como aprovação), **Supervisionado** (base padrão, devolutiva completa com dica e consequência; conta) e **Independente** (versão com valores monetários em outra escala, devolutiva só com os itens errados, sem dicas nem consequências, sem resultado de referência; conta e é contado à parte). Registros antigos, sem nível, valem como supervisionado. `jornada.js` e `curriculo.js` ignoram tentativas guiadas.
Versões: semente 0 = base padrão; semente ≥ 1 escolhe um de oito fatores (0,92 a 1,12). Células `{"m": x}` e marcas `{{m:x}}`/`{{n:x}}` do arquivo-fonte `app/casos_integrais.json` escalam com o fator, inclusive nos textos (ex.: R$ 424.000, R$ 8.000). Resultados monetários escalam; contagens e percentuais não (`escala` por número). Com fator 1 o caso é idêntico ao original (conferido nos 10 casos).
Rotas: `POST /api/academia/casos/{i}/corrigir` (level, seed), `GET /api/academia/casos/{i}/variante?semente=N` (sem gabarito), `GET /api/academia/casos/{i}/planilha?nivel=…&semente=…` (.xlsx). Guiado e supervisionado exigem semente 0; independente exige ≥ 1; planilha guiada só existe para a base padrão.
Planilhas (`app/academia_planilhas.py`): abas Leia-me, Base (números reais) e Cálculo. Só a guiada traz fórmulas; nas demais não há fórmula nem resposta. Conferência: 10 casos × várias versões recalculados no LibreOffice batem com o gabarito (teste; pula se `soffice` ausente), e um recálculo independente em Python confere os resultados em 10 versões.
Limites: a versão independente muda a escala dos valores, não a estrutura do caso; quem obtém a solução guiada da base padrão e percebe o fator poderia converter a resposta. Dificulta a cópia, não é prova. O histórico continua no navegador (ver V6.4). Ainda não há ligação dos casos com o motor do Avalia.

## Auditoria SINAPI/PNCP das contratações antigas (V6.6)
Situação encontrada em 17/12/2026 (`pncp.json`, branch `pncp-dados`): 42 contratações, 14 com lista de serviços e 28 só com a contagem de códigos (1.605 de 2.373 pares contratação×código); 1.208 códigos distintos.
`scripts/auditar_pncp.py`: confere lista × contagem, soma por UF e por mês contra o agregado e a viabilidade do que falta. Resultado nos dados reais: coerente, sem inconsistência.
`scripts/pncp_indicadores.py --vincular-antigas N` (agora na coleta diária, N=40): relê no PNCP os anexos da contratação antiga e só grava a lista se reproduz a contagem guardada; senão registra `divergente` em `auditoria_vinculos` e não grava. Não altera as contagens agregadas. Contratação já auditada não é relida.
Ensaio real numa cópia: 28 de 28 vinculadas, 0 divergentes, 77 requisições, dados coerentes depois. Primeira coleta real do workflow (17/12/2026): 27 vinculadas e 1 sem leitura (achou 0 de 11; no ensaio local a mesma foi lida, então a falha foi transitória); painel público passou a 41 de 42 com lista, dados coerentes. A coleta diária publica o resultado no branch `pncp-dados`; o passo de auditoria do workflow impede a publicação se algo não fechar.
Limites: a lista recuperada vem dos anexos hoje disponíveis no PNCP (se o edital mudou, aparece como divergente); amostra continua parcial; planilhas escaneadas não são lidas; nada aqui valida preço, só uso de código.
`itens_da_compra` foi extraída de `coletar` sem mudar o comportamento (testes antigos passam).

## AV02 · Normas, legislação e ética (V6.5, Testado)
`static/normas-etica.js/.css`: seis mini-aulas (tipos de afirmação, conteúdo do laudo, arredondamento × arbítrio, responsabilidade técnica e ART, independência frente à pressão sobre o valor, limites da plataforma) com um exercício cada. Ficam em Aulas › "Normas e ética" e contam para AV02 via `Curriculo` (ids n0–n5; chave `obramatch.academia.normas.v1`).
Fontes: NBR 14653-1:2019 (6.8.1, seção 9) e 14653-2:2011 (8.2.1.5, 10.1), conforme `VALIDACAO_NORMAS.md`/`AUDITORIA_NORMATIVA.md`; Lei 5.194/1966, Lei 6.496/1977 (art. 1º e 3º) e Resolução Confea 1.002/2002, conferidas em fonte pública em 17/12/2026. Nenhum artigo do Código de Ética foi numerado: não conferido. Teste impede citar lei ou resolução fora desse conjunto.
Pendente: revisão por especialista habilitado; regime de outras profissões (CAU, corretores) não coberto; texto vigente da ART no Crea (procedimento atual) deve ser conferido pelo aluno. Exercícios são treino (gabarito no navegador).

## Correção no servidor (V6.4, Testado)
Fonte única dos dez casos: `app/casos_integrais.json` (com gabarito, consequências, alternativa correta e marca de erro crítico; fora de `static/`). `scripts/gerar_casos_publicos.py` gera `static/casos-integrais-dados.js` só com o enunciado público; teste falha se o arquivo gerado estiver desatualizado.
`POST /api/academia/casos/{i}/corrigir` (`app/academia_correcao.py`): recebe respostas, devolve nota, erros e, só após aprovação, os resultados de referência. Limite de 40 correções por IP a cada 10 min (memória do processo; reinicia com o deploy).
Sem internet o caso mostra aviso, mantém o rascunho e não pontua. Nada é corrigido às escondidas no navegador.
Continua com gabarito no navegador, de propósito, por ser treino: caso guiado (`casos-v5.js`) e exercícios das aulas (`professor.js`).
Limites conhecidos: o histórico de notas fica no navegador (localStorage) e pode ser editado pelo próprio aluno; a nota não é certificado nem prova identidade. Certificação exigiria conta autenticada e registro no servidor.
Rollback da V6.4: reverter o merge; os dados dos alunos não mudam (mesma chave `obramatch.casos.integrais.v1`, com o campo opcional `reference`).

## Rollback
Antes da publicação não há o que reverter. Depois do merge, reverter o commit de merge; as chaves do navegador são novas e podem permanecer.

## Próxima ação
2. Conferir no branch `pncp-dados` o resultado da primeira coleta com `--vincular-antigas`.
3. Casos: ligação com o motor do Avalia (importar a base no projeto). Depois: laboratório estatístico e videoaulas.
4. Se for exigida certificação: conta autenticada e histórico de notas no servidor.


## V6.8 — Casos ↔ Avalia e correção das planilhas (Testado; Publicado após o merge)
- Correção: `/api/academia/casos/{i}/planilha` dava 500 em produção (openpyxl só no requirements-dev). Agora usa `app/xlsx_min.py`; teste impede a volta da dependência.
- Botão "Abrir esta base no Avalia" nos casos com preço e área (1, 2, 3, 4 e 7): a base fictícia vai por `localStorage` (`obramatch.avalia.handoff.v1`, validade de 10 min, lida uma única vez) e `IE.receberDaAcademia` cria um projeto NOVO e fictício, com o importador de CSV existente. Projetos existentes não são alterados (teste cobre).
- Limites: o caso 7 (regressão) e os de custo/renda não têm base de comparáveis no formato do Avalia; o retorno do Avalia para a Academia (corrigir o resultado do motor) não existe; sem validação em dispositivo físico.
- Rollback: reverter o merge da V6.8; os projetos criados ficam no navegador do aluno e podem ser arquivados no Avalia.


## V6.9 — Laboratório de dados livres (Testado; Publicado após o merge)
- Segmento "Dados livres · laboratório" em Aulas. Tabela editável (6 a 60 linhas, 1 a 4 variáveis), cálculo no servidor (`POST /api/academia/lab/regressao`, motor `app/estatistica.py`), nada é gravado no servidor; a tabela fica em `obramatch.academia.lablivre.v1`.
- 7 indicadores (R², ANOVA/F, t, VIF, Durbin-Watson, Cook, normalidade), cada um em 8 passos com o texto de `/api/laboratorio/guia` e o número ao vivo. Atalhos para ver o efeito de mexer num dado, com referência fixável.
- `POST /api/academia/lab/planilha`: .xlsx com LINEST/INDEX/FDIST/TDIST (gerador próprio). Testes: coeficientes, R², F e p conferem com Statsmodels (1e-8) e com o Excel recalculado no LibreOffice.
- Limites: não há nota nem aprovação neste laboratório (exploração); não cobre as 20 experiências guiadas; sem revisão de especialista; sem teste em celular físico.
- Rollback: reverter o merge da V6.9. Nenhum dado de aluno é migrado.


## V6.10 — Verificação das videoaulas (17/12/2026)
- Consulta ao oEmbed do YouTube (pela ferramenta de leitura web, pois o servidor de build não alcança o YouTube): os 13 vídeos do catálogo responderam e o título e o canal conferem com `static/videoaulas.json`. Dois retornos vieram de cópia armazenada pelo serviço (zIlOwe-qfKM de 24/10/2026 e YFrve2Yv8n8 de 12/12/2026), portanto sem confirmação do dia.
- O oEmbed não prova que o vídeo toca na página, que o som e a imagem estão bons nem que o trecho continua correto: **reprodução real, imagem e som continuam NÃO validados**.
- Novo `tests/test_videoaulas_catalogo.py`: ids, URL, trechos dentro da duração, datas e vínculos com atividades do currículo.
- Módulos ainda sem trecho aprovado: M01, M02, M07, M12 e M14. Nenhum vídeo da triagem (`triagem-videos.json`, status "pendente") foi promovido: promover exige assistir ou ler a transcrição do trecho e revisão técnica.
- Rotina existente: `scripts/verificar_videoaulas.py` (YouTube Data API com chave, ou oEmbed). Revisão manual a cada 90 dias.


## V6.11 — Academia dentro do Avalia (/base#academia)
- A linha de links sublinhados virou 6 atalhos (Aulas, Vídeos, Praticar, Casos, Laboratório, Progresso) que abrem as áreas da Academia em `estudo.html`. Os atalhos antigos (Norma na prática, Enquadramento, Clínica, Portfólio) foram para o guia "Como estudar".
- Professor: sem login, o texto indicava "Entre com Google" sem botão visível na área; agora aponta para "Fazer login" no topo, ou avisa quando o login não está configurado.
- O Professor mantém o caderno cifrado e as 3 abas (Professor, Prática PRESS, Escritório virtual). A barra inferior de 5 áreas da Academia não foi trazida para o Avalia, que já tem a própria barra (Início, Dados, Análise, Avaliação, Mais).
- Teste: `tests/academia_avalia_nav_browser.py` (320 a 1366 px).
- Rollback: reverter o merge da V6.11; nada de dados muda.


## V6.12 — Dicionário de estatística com exemplo resolvido (pedido do André: explicações pouco didáticas)
- `static/glossario-estatistica.js/.css`: 15 termos (média e mediana, desvio-padrão, erro padrão da média, graus de liberdade, distribuição t, confiança e α, bicaudal/unicaudal, p-valor, intervalo de confiança, coeficiente, resíduo, erro padrão do coeficiente, teste t do coeficiente, R², ANOVA/F). Cada um: em uma frase, analogia, por que importa no laudo, exemplo resolvido passo a passo, Excel, erro comum e fontes externas.
- Dois exemplos fictícios atravessam todos os termos (6 ofertas em R$/m²; regressão área × preço), para os números se ligarem. Gráfico da curva t × normal com as caudas de 80% bicaudal.
- Onde aparece: no fim do segmento Estatística (com busca); em cada uma das 10 aulas, bloco "Antes de começar: entenda os termos"; no laboratório de dados livres, junto do indicador escolhido.
- Fontes consultadas em 17/12/2026: livro aberto da UFRGS (cap. 5), apostila de Bioestatística da USP sobre a distribuição t, material da USP sobre erro-padrão, documentação do Excel da Microsoft (INVT, DIST.F.CD, referência), Omni Calculator (valor-p), FM2S (teste de hipótese, graus de liberdade).
- Testes: `tests/test_glossario_estatistica.py` recalcula todos os números com SciPy/Statsmodels; `tests/glossario.cjs`; `tests/glossario_browser.py` (320 a 1366 px).
- Pendente: o mesmo tratamento para VIF, Cook, Durbin-Watson, normalidade, transformações e correlação; levar o dicionário ao Professor dentro do Avalia; revisão por especialista.
- Rollback: reverter o merge da V6.12.


## V6.13 — Avaliações práticas nas 10 aulas de estatística (pedido do André: avaliações mais práticas)
- `static/avaliacao-pratica.js/.css`: cada aula passa de 1 pergunta de 2 opções para 6 questões em situação do dia a dia do avaliador: 2 cálculos (números novos a cada tentativa, por semente), 2 de múltipla escolha (4 alternativas, cada uma com a explicação do porquê) e 2 de verdadeiro ou falso. Aprovação: 5 de 6 (nota acima de 7).
- Correção que ensina: passo a passo da conta, explicação de todas as alternativas, "Mostrar a fórmula" antes de responder e "Revisar no dicionário" nos erros. "Refazer com outros números" gera nova versão.
- Compatibilidade: a aprovação grava o mesmo campo que o currículo e a jornada já liam; quem já tinha sido aprovado continua aprovado. Progresso em `obramatch.academia.estatistica.v1` (campo `pratica`).
- Treino: gabarito no navegador, de propósito, como nas aulas de normas. As avaliações independentes continuam nos casos integrais, corrigidos no servidor.
- Testes: `tests/avaliacao_pratica.cjs` (10 aulas × 40 sementes), `tests/test_avaliacao_pratica.py` (300 provas recalculadas com NumPy/SciPy a partir do enunciado), `tests/avaliacao_pratica_browser.py`; `tests/academia_v6_browser.py` atualizado.
- Pendente: o mesmo formato nas 32 lições do Professor, nas 10 aulas do caso guiado e nas 6 de normas; prova final integradora por módulo; revisão por especialista do critério de significância citado (matriz do app, NBR 14653-2).
- Rollback: reverter o merge da V6.13; o campo `pratica` é ignorado pela versão anterior.


## V6.14 — Avaliações práticas nas 10 aulas do caso guiado
- `static/avaliacao-guiada.js`: mesmo formato da V6.13 (2 cálculos com números novos por semente, 2 múltipla escolha, 2 verdadeiro ou falso; aprovação com 5 de 6), agora com situações do caso de Jaboatão (apartamento de 82 m², 1 vaga, 8 anos): escopo e data de referência, duplicatas e anúncio sem área, coeficientes e vazamento de informação, patamares 3/4/6 × (k + 1), R² ajustado e estatística t, resíduo e resíduo padronizado, extrapolação e elasticidade, amplitude do IC e classificação de precisão, pontuação dos seis itens, arbítrio de ±15% e arredondamento de 1%.
- `static/avaliacao-pratica.js` passou a aceitar mais de um banco de questões (`bancos`); o da estatística não mudou. `static/trilha.js` mostra a avaliação prática no lugar da pergunta única; a aprovação grava `answers[i] = certa`, o mesmo campo que currículo e jornada já liam. Quem já tinha aula aprovada continua aprovado. Progresso em `obramatch.estudo.urbano.v1` (campo `pratica`).
- Critérios usados são os que as aulas do caso já apresentavam (patamares, significância 10/20/30%, F 1/2/5%, precisão 30/40/50%, pontuação 6/10/16, arbítrio ±15%, arredondamento 1%). Conferir na cópia da norma e passar por revisão de especialista. O "resíduo padronizado acima de 2" é só triagem.
- Treino: gabarito no navegador. As provas que valem nota continuam nos casos integrais, corrigidos no servidor.
- Testes: `tests/avaliacao_guiada.cjs`, `tests/test_avaliacao_guiada.py` (400 provas recalculadas lendo os números do enunciado), `tests/avaliacao_guiada_browser.py` (320 a 1366 px, percorre as 10 aulas); `tests/academia_v6_browser.py` atualizado.
- Pendente: o mesmo formato nas 6 aulas de normas e nas 32 lições do Professor; prova final integradora por módulo.
- Rollback: reverter o merge da V6.14; o campo `pratica` é ignorado pela versão anterior.


## V6.15 — Excel em passo a passo (pedido do André: o Excel estava confuso)
- Problema: o "No Excel" do dicionário e das aulas de estatística trazia só a fórmula solta ("=MED ou MÉDIA", "PROJ.LIN"), sem dizer onde digitar os dados, em qual célula colocar a fórmula nem o que deveria aparecer.
- `static/excel-passos.js`: bloco "Como fazer no Excel": tabela com os dados (colunas A, B…, linhas 2…), depois cada passo com a célula, a fórmula em português, o resultado esperado, uma nota e a versão em inglês. Usado nos 15 termos do dicionário (`glossario-estatistica.js`, v2) e nas 10 aulas de estatística (`excel-aulas.js`, cada aula com a própria tabela). Funções difíceis ficaram simples: o erro padrão do coeficiente agora é `=EPADYX(...)/RAIZ(DESVQ(...))`; PROJ.LIN aparece com ÍNDICE para pegar um número por vez.
- Laboratório (`app/lab_explicacoes.py`, `laboratorio.js`, `lab-livre.js`): um aviso único explica o layout assumido (Y em B2:B31, X em C2:E31, resíduos em R), como usar PROJ.LIN (Ctrl+Shift+Enter ou ÍNDICE) e como adaptar ao seu n e k.
- Testes: `tests/test_glossario_excel.py` e `tests/test_excel_aulas.py` colocam os dados numa planilha, rodam as fórmulas no LibreOffice e comparam com o resultado mostrado; `tests/excel_passos_browser.py` (320 a 1366 px).
- Ainda não revisado: os textos de Excel das 32 lições do Professor (`static/licoes-v5/*.mjs`). Muitos já dizem as células, mas são densos; entram na próxima revisão.
- Rollback: reverter o merge da V6.15; nenhum dado muda.


## V6.16 — Avaliações práticas nas 6 aulas de normas e ética (AV02)
- `static/avaliacao-normas.js`: 2 cálculos + 2 múltipla escolha + 2 V/F por aula, no mesmo formato. Cálculos só onde há número real na aula: contagem e porcentagem de afirmações por tipo (n0), elementos do laudo presentes e faltantes (n1), diferença percentual, teto de 1% de arredondamento e teto de 15% de arbítrio (n2, n4), serviços com ART (n3) e limites conferidos na norma vigente (n5). Situações: contratante que exige foto, "conferência concluída" que não certifica atendimento, piscina omitida pelo modelo, ART "depois", cliente que só aceita acima de um valor, matrícula com pendência, aluno que copia limite da aula.
- `static/normas-etica.js` (v2) usa a avaliação prática no lugar da pergunta única; aprovação grava `result[i]=true`, o campo que currículo e jornada já liam. Progresso em `obramatch.academia.normas.v1` (campo `pratica`). Quem já tinha aula marcada continua marcado.
- Só usa o que as aulas afirmam. O texto das normas não é reproduzido. Revisão por especialista habilitado segue PENDENTE. A ART e o Código de Ética (Resolução 1.002/2002) dependem do Crea e do texto vigente.
- Testes: `tests/avaliacao_normas.cjs`, `tests/test_avaliacao_normas.py` (240 provas recalculadas do enunciado), `tests/normas_etica_browser.py` atualizado (320 a 1920 px).
- Pendente: o mesmo formato nas 32 lições do Professor e revisão do texto de Excel delas; prova final integradora por módulo.
- Rollback: reverter o merge da V6.16.

## V6.17 (em andamento, branch `v6.17-professor-prova-final`, NÃO mergeada)

Feito e testado localmente: Excel passo a passo nas 32 lições do Professor (`static/excel-professor.js` para m01–m16; as 16 aplicações geram `excelPassos` em `licoes-v5/aplicacoes.mjs`; função `INV.T.2C` corrigida para `INV.T.BC` em m06; m05 com células explícitas); avaliação prática de 6 questões por lição (`static/avaliacao-professor.js`, bancos `prof:<id>`, encaixada em `professor.js` antes de "Ajuda e comandos"; scripts adicionados em `templates/base.html`); prova final integradora por módulo (`static/prova-final.js`, 12 questões 4+4+4, aprova com 9/12, estado `obramatch.academia.provasfinais.v1`, seção `#provasFinais` após `#jornada` em `estudo.html`); CSS do Excel movido para `excel-passos.css`; `AvaliacaoPratica.montar` aceita número variável de questões.
Testes novos: `tests/avaliacao_professor.cjs`, `tests/prova_final.cjs`, `tests/test_excel_professor.py` (LibreOffice), `tests/professor_pratica_browser.py`, `tests/prova_final_browser.py`. Passaram: pytest 1693, node 157, os dois browsers novos (320–1366 px). Faltava concluir a bateria de browsers antigos, PR, merge, deploy e validação em produção.

## 17/12/2026 • Professor V7, primeira integração
A V6.17 foi integrada no PR #50, main e Render 9c272de. Ambos os testes novos passaram contra essa produção. A pendência do checkpoint anterior está superada.
PR #53 integrado em #52 e #52 em #51. Árvore verificada 8ef02b2. Commits de trabalho 4e1a303, a6a2849, f8884b5, 615d4b8 e b29b751. Ver [evidências, testes e restrições](PROFESSOR_V7.md) e [matriz](MATRIZ_PROFESSOR_V7.md).
Para reverter a publicação, criar branch a partir da main atual, usar git revert -m 1 com o SHA do merge do PR #51, resolver apenas conflitos revisados, executar as suítes, abrir PR e confirmar /versao após o deploy. Não apagar localStorage, IndexedDB ou cadastros. Os campos novos oficinaV7, revisoesV7 e escritorioV7 são opcionais. Fazer backup do caderno antes de editar com versões antigas. A classificação e as provas finais preservam suas chaves.
Continuar com revisão técnica humana de AV02, aprofundamento das 20 lições sinalizadas, rubricas e correção discursiva, acessibilidade, clipes, prova de duração e testes físicos. Acompanhar resultado do merge #51 e Render no próprio PR.

### Acesso direto ao Professor V7
Em 686f698, o acesso à aula de regressão dependia de abrir o caderno e expandir um bloco abaixo da trilha. /static/professor.html abre a mesma aula livre, sem gravação. #experimentos leva ao laboratório. Em /base#academia há atalhos antes e depois da entrada. Com o caderno aberto, o aluno pode registrar conclusões. Ver tests/acesso_professor_v7_browser.py. Para reverter, usar git revert -m 1 no merge do PR de acesso, sem limpar dados.

### Continuação do Professor — acesso às 32 lições e planilhas
Base de integração: main V8, 804d033 (PR #62). Preservados os ajustes V8 de navegação, ficha, fotos, contagens e marca. Antes desta etapa, a aula livre expunha apenas a regressão/R². Agora `/static/professor.html` lista as 32 lições do caderno por módulo, mantém o laboratório de regressão e oferece link direto às seis aulas de AV02. `?aula=m01` abre Data-base; a seleção é lembrada nesta sessão do navegador. A prática livre não gera nota nem grava no caderno ou nos projetos reais.
- `static/professor-roteiros.js`: 32 explicações, 32 perguntas de transferência e 32 decisões comentadas específicas. Integradas também às etapas de Intuição e Revisão técnica do caderno.
- `static/professor-livre.js`: exemplos, calculadoras existentes, ajuda em cinco níveis, correção numérica com tolerância absoluta de meia centésima, interpretação, nova tentativa e navegação.
- `/api/academia/professor/{aula}/planilha`: 32 pares XLSX (inicial e resolvido) produzidos exclusivamente a partir dos modelos autorais. Em produção não se depende de openpyxl. Atualize a cópia JSON com `node scripts/gerar_planilhas_professor.cjs > app/planilhas_professor.json` ao alterar os dados de Excel. A planilha resolvida emprega fórmulas OOXML e a inicial contém os dados e orientações.
- Testes: `node --test tests/*.cjs`; `PYTHONPATH=. python -m pytest tests/test_professor_planilhas.py`; `tests/professor_livre_browser.py` percorre as 32 lições e oito larguras; testes anteriores do acesso, Professor e provas finais.
- Não se atribui aprovação pedagógica de 90/100 sem avaliação qualitativa e evidência. Permanecem a revisão humana normativa, cobertura dos conceitos centrais com doze atividades substantivas por conceito, avaliação de campo, clipes, rubricas discursivas integrais, carga horária aferida e testes físicos.
- Rollback: gerar PR de revert do merge desta entrega a partir da main, sem apagar dados; confirmar testes e `/versao`. Não se criou chave de dados profissionais nem se alterou o formato do caderno.
- Evidências do PR #64: emulação das oito larguras e quatro testes browser aprovados, Node 174 aprovados e 1 ignorado. Regressão Python com sete recálculos LibreOffice selecionados separadamente: 1730 aprovados, 5 ignorados; duas falhas iniciais CUB reproduzidas na main 804d033 e resolvidas no ambiente retirando ALL_PROXY (SOCKS sem socksio). Bateria integral inicial registrou três erros de execução do LibreOffice (dois exit 137 e um arquivo de saída ausente); não são ocultados. Recálculo das células dos 32 XLSX novos, reunidas em um workbook a partir dos próprios arquivos fornecidos pelo endpoint: 47 resultados conferidos no LibreOffice. O procedimento foi transformado em teste reproduzível.
- Resultado final da regressão por lotes: 1730 aprovados e 5 ignorados na seleção principal, seis recálculos existentes aprovados na reexecução separada, e o sétimo (30 casos guiados) aprovado após consolidar as células dos arquivos em um workbook. A falha anterior exit 137 havia sido reproduzida na main 804d033; os XML dos 30 arquivos eram idênticos na base e no PR (SHA-256 2390ca2af30e50a123eaa78825903b00dc25c09f823c7f7fc4924898f2034568). O ajuste apenas reúne os mesmos dados e fórmulas, renomeando as abas Base por cenário, sem retirar nenhuma verificação. A nova prova de recálculo dos 47 resultados também passou (36 testes no lote final). Contagem consolidada sem dupla contagem: 1738 aprovados, 5 ignorados. Todos os 15 scripts de navegador executados passaram; oito larguras verificadas por emulação, não em aparelhos físicos.

### Continuação V8 — banco de competências, feedback e revisão
- [Matriz, fontes, carga horária, limites e rollback](COMPETENCIAS_PROFESSOR.md). 12 temas × 12 atividades distintas, 48 cálculos, 72 escolhas e 24 respostas discursivas com três critérios cada; seis níveis por tema. Acesso livre `/static/competencias.html`, links no Professor e na Academia; preservados gabaritos e regra das provas existentes, sem alterar notas reais. Registro versionado independente, exportável, revisão espaçada e distinção entre acerto assistido e independente.
- Triagem de videoaulas: metadados e capítulos do canal, sem aprovação audiovisual fictícia. Normas: consulta da cópia NBR 14653-2:2011 fornecida pelo responsável; revisão humana pendente. A meta de 420 h continua planejada, não se multiplicam tempos.
- Teste Node: 178 aprovados, 1 ignorado, nenhuma falha. Novos testes percorrem os 144 enunciados, conferem os 48 gabaritos numéricos e distinguem acerto independente, assistido e autoavaliação; incluem 8 larguras em emulação.
- Navegador: oito scripts de regressão locais aprovados (competências, Professor livre, acesso, prática, prova final, normas/ética, vídeos, Academia v6). O teste de competência também verifica que uma dica consultada antes de recarregar não é tratada como acerto independente. A validação de código não substitui o piloto com alunos.
- Regressão Python integral: `env -u ALL_PROXY -u all_proxy PYTHONPATH=. python -m pytest -q` — 1738 aprovados, 5 ignorados, 23 avisos de depreciação, nenhuma falha, em 126,41 s. PR #65; os testes de produção devem ser registrados no PR após confirmar o commit em /versao.

### 18/12/2026 — preparação para Google Cloud, sem migração de produção
Após dois desligamentos do Render Free por inatividade, abriu-se a homologação `google/homologacao-cloud-run`. Ver [roteiro de homologação](../deploy/google/README.md). O Docker aceita PORT mantendo 8000 como padrão; /healthz, /versao e perfil de cookie __session opt-in preparados; Firebase Hosting serve apenas 127 arquivos públicos versionados (1.674.923 bytes), sem segredos. 12 testes Python direcionados e 178 Node aprovados (1 ignorado). Não houve criação de recursos, alteração de faturamento, migração de dados, mudança de DNS ou deploy. Bloqueios: acesso ao projeto Google, aprovação de risco de faturamento (sem custo é requisito), transferência segura de sessão e dados locais por origem, processamento assíncrono e validação de produção. Render permanece como origem atual.

### 18/12/2026 — novo projeto Firebase autorizado pelo responsável
Criado projeto independente `obramatch-avalia` na conta da marca, plano Spark (US$ 0/mês), sem Gemini ou Analytics opcionais. Banco Firestore `(default)` Standard provisionado em `southamerica-east1` (São Paulo), modo produção com acesso cliente negado por padrão; backups programados não ativados porque exigem Blaze. Hosting inicializado: `obramatch-avalia.web.app` e `obramatch-avalia.firebaseapp.com`; console confirma que aguarda a primeira versão. Não há app publicado, migração de dados, integração de credenciais ou mudança de DNS/Render. O Google Cloud console retornou HTTP 403 nesta sessão; App Hosting exige upgrade, e Cloud Run exige faturamento mesmo para a franquia gratuita (https://firebase.google.com/docs/hosting/cloud-run). Não habilitar faturamento sem autorização expressa e avaliação de risco. O novo banco está vazio; dados antigos preservados. A região do Firestore é imutável; foi escolhida por proximidade ao público brasileiro. PR #66 permanece em homologação. Próximo passo: decidir infraestrutura Python sem custos adicionais ou autorizar explicitamente o risco de faturamento Google e validar toda a aplicação antes da troca de origem.
