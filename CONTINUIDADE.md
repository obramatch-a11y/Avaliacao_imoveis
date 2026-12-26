# Ponto de retomada • 13/12/2026
Base 788a1f7, em produção no início. Ver ROADMAP, VALIDACAO_MATEMATICA e REGRAS_NORMATIVAS. Incidente reproduzido antes da correção com duas edições e troca em até 500 ms. A leitura mantinha o nome antigo. O teste agora verifica a memória do projeto anterior. Falta interromper o navegador e reabrir após falha de gravação.

P0 restante. Transação atômica para índice e projeto, confirmação de cópia e exclusão, simulação de quota e disputa de abas, revisão de rótulos em todos os relatórios e IA. P1. Validar fontes, isolar comparações históricas, tratar ajuste quase perfeito e influência com alavancagem unitária. P2. Cobertura móvel dos demais módulos. P3. Estudos espaciais e benchmark humano.

A página principal e /base usam templates/base.html. templates/index.html é o fluxo legado de busca. O motor principal está em estatistica e modelagem. Simulações, tratamentos por fatores, custos, qualidade, diagnósticos e exportadores requerem revisão independente adicional. Persistência em IndexedDB com alternativa localStorage, sem garantia de sobrevivência à limpeza pelo usuário. A demonstração usa a API e não grava no banco dos projetos.

## Revisão urbana após 213d51c
Conferidas as cópias fornecidas nos itens do catálogo v0.2. Não solicitar os mesmos PDFs de novo. Verificar erratas e vigência via catálogo oficial, esclarecer limite superior da extrapolação e remissões à edição 2001. Implementação em static/revisao-urbana.js. O painel registra uma fotografia das declarações no projeto. Mudanças de evidências externas exigem nova revisão mesmo quando a assinatura da matriz não muda. Faltam validação do documento final, histórico comparável de revisões, perfil rural separado e validação de códigos ajustados.

Após f99819c, novos gráficos em static/decisao.js e app/efeitos.py. API de modelo com graficos=true. Próximos trabalhos incluem comparações entre categorias, integração da seleção com mapa e ficha, exportação dos gráficos e validação em dispositivos físicos.

O estudo em /static/estudo.html usa aulas.js para os textos, trilha.js para a navegação e progresso e estudo.js para os cenários. O caderno fica na chave obramatch.estudo.urbano.v1 do navegador. O progresso conta respostas corretas e não certifica competência. A API é necessária para recalcular cenários. O material usa as edições documentadas em REGRAS_NORMATIVAS.md. O roteiro tests/e2e/audit_mobile.py cobre correção, retomada, download e ligação com o laboratório.

## 13/12/2026 — Treinamento
Base 9cf9e6d. Arquivos static/residencia.{html,css,js}, static/casos.js e links em static/estudo.html e static/base-modules.js com versão atualizada em templates/base.html. Progresso exclusivo do navegador em obramatch.residencia.v1. O TXT é para leitura e não restaura o estado. A limpeza dos dados do navegador apaga o histórico. Para reverter a interface, reverta o commit sem apagar o armazenamento.
Execute PYTHONPATH=. CHROME=/caminho/chromium python tests/e2e/residencia.py com Playwright. Chromium simulado em dez larguras, de 320 a 1920 px, com retomada e nova tentativa. Fluxo completo em 390 e 1366. Suíte Python com 264 testes aprovados e 24 avisos. Falta validar em aparelhos físicos.

## V3 · 13/12/2026
Consultar docs/v3/README.md, referências e capturas. Preservar os projetos ao reimplantar. A simulação é temporária. A comparação sinaliza metadados ausentes em modelos antigos. O comando Ctrl+K abre a busca de módulos.

## V3.1 · 13/12/2026
Base 9d08b60. O motor de influência externa usa QR e a API de gráficos. A seleção de DFBETAS segue o ID mesmo ao trocar de coeficiente. Ver VALIDACAO_MATEMATICA.md. Para reverter, reimplantar a base. Não houve migração dos projetos.

## V3.2 · 14/12/2026
Base 4197abf. Sem migração. O cenário aparece após ajustar um modelo com perfil válido e atributos editáveis. O script tests/e2e/cenarios.py usa Playwright, PYTHONPATH=. e CHROME apontando para Chromium. O mapa requer no mínimo duas localizações distintas. Os testes de interação dos gráficos passaram em doze larguras simuladas. Cenários e restauração em 390 e 1366 px. Capturas em docs/v3/cenarios-390.jpg e docs/v3/cenarios-1366.jpg.

## 14/12/2026 • V3.3 sobre 405ebb7
Reproduzir com PYTHONPATH=. e CHROME apontando ao Chromium, executando python tests/e2e/comparacao.py e python tests/e2e/v3.py. Versões antigas continuam disponíveis. Para comparar, salvar dois novos ajustes com dados compatíveis. O perfil é comparado por serialização conservadora e uma mudança de ordem dos campos pode bloquear a diferença. A conferência da resposta não garante que todos os atributos explicativos estejam corretos.

## V4 • incremento de engenharia

Base 4c21cf789c71f0edee2cb223daaae9cfbfeefa93. O acesso foi pelo conector a arquivos selecionados. Sem clone integral. Nenhuma migração de banco. Campos novos em IE.P.oficina. As versões de orçamento armazenam o texto importado e podem ampliar o projeto. Antes de homologar, medir quotas, exportação e sincronização de fotos. A trilha de PRESS usa armazenamento local separado por navegador, sem identificação individual.

Percurso para ensaio em projeto descartável

1. Abra Diagnóstico e registre um achado. Escolha Orçar recuperação. Confirme que esse orçamento não disponibiliza transferência de reprodução.
2. Para uma reprodução independente, desvincule a ocorrência e forneça os dois recortes no modelo exibido. Selecione a composição após conferência do serviço e da fonte.
3. Verifique o Excel, a versão após recarga e a referência no seletor da benfeitoria em Evolutivo. A referência é um retrato do custo direto e não se atualiza com versões posteriores.
4. Em Custos, teste competência ausente e adicione comparáveis para investigar FC. Abra Academia para a prática PRESS.

Prioridade seguinte é confrontar recortes e boletins com originais de PE e AL de dois meses, incluindo revisão, hash e mudança de layout. Reter os arquivos originais fora da aplicação. Nenhum resultado autoriza emissão automática de laudo.

## V5 · 15/12/2026

Checkpoint anterior recuperável b3dca3034d5bae812e59abdaec17107c90fcb24c no PR 2. Base main e /versao consultados em 4c21cf7. Consultar git log -1 e git diff --stat b3dca30..HEAD para identificar a revisão e os arquivos desta entrega. Não substituir a árvore inteira pela cópia local, que contém apenas arquivos selecionados via conector. Preservar as pastas dos projetos e não versionar PDFs privados.

Executar pytest nos testes recuperados, node --test tests/*.cjs e tests/e2e/v5.py com servidor local na porta 8835. Para o ZIP oficial seguir VALIDACAO_SINAPI.md. Próxima tarefa é verificar o download de uma segunda competência, manter rejeição explícita de redirecionamento circular e conferir retificações. O restante está em CHECKLIST_MASTER_V5.md.

### Segundo checkpoint V5

Primeiro commit V5 no PR 2 · 94c6df89443befda82e750b21d4406e55a0a6b0b. O incremento seguinte confere %AS com o arquivo de novembro, exporta abas de análise no Excel e integra os modos de orientação e a navegação da Academia. Bateria recuperada de 77 testes Python e 64 Node, ensaios Chromium v5.py e sinapi_v5.py. Não há confirmação de carga horária nem de publicação. Arquivos temporários de desenvolvimento e exemplares normativos ficam fora da árvore remota.

## V5.1 · Entrega 1 · 15/12/2026
Base 5554da6, branch v5.1/e1-custos. Sem migração. Reproduzir: `python -m pytest -q tests/test_sinapi_descoberta.py` (22 testes, sem rede) e, para o teste vivo, baixar 2026-10 e 2026-11 com `ca.download`. Falta: ler a listagem real da CAIXA em um navegador (Chrome do André ou cloud browser) para obter o nome das competências que dão auto-302, ligar a comparação e as duas versões por SHA-256 à tela e ao IndexedDB, e os itens P01.7 e P01.8 (precisam do ZIP real em ambiente de desenvolvimento).
Atualização: P01.7 e P01.8 concluídos. Reproduzir com `SINAPI_ZIP=/caminho/SINAPI-2026-11-formato-xlsx.zip python -m pytest -q -s tests/test_sinapi_arredondamento.py`. Sem o ZIP, 4 testes ficam ignorados.
Jul, ago e set/2026 validados por upload manual (nomes padrão, hashes em VALIDACAO_SINAPI.md). O download automático deles segue em 302 no CDN. Próximo: P02.

## V5.1 · P02 CUB · 15/12/2026
Branch v5.1/e1-custos. Reproduzir: `pip install -r requirements-dev.txt && python -m pytest -q tests/test_cub_adaptadores.py tests/test_custos.py tests/test_boletins.py`. O leitor por coluna só foi validado com PDF sintético. Falta: um PDF real (sem desoneração) por UF, começando por PB, CE, RN, BA, SE, PI, MA e PR, para criar fixtures de texto extraído e marcar a UF como testada. Depois: histórico nacional no IndexedDB, assistente de projeto-padrão e ajustes da NBR 12721 no evolutivo.

## V5.1 · P03 a P05 · 15/12/2026
Branch v5.1/e1-custos. Reproduzir P03: `PYTHONPATH=. python scripts/base_ouro_busca.py ZIP 2026-11 PE /tmp/pares.json /tmp/refs.json` e `node scripts/avaliar_busca_ouro.cjs /tmp/refs.json /tmp/pares.json`. P04: `python -m pytest -q tests/test_orca_xlsx.py` (usa LibreOffice se existir). P05: `python -m pytest -q tests/test_evolutivo_v51.py`. Falta: tela do Orça para planilha/cronograma/cotações; PDF dedicado; versões; base ouro humana; teste em navegador da tela do evolutivo (precisa de coleta de exemplo no servidor local).

## Entrega 1 após 12834b3 • 15/12/2026

PR 3, branch v5.1/e1-custos. P02 conferido R8 em seis UFs (VALIDACAO_CUB.md). P04 Planejamento e compras no Orça após importação, com distribuição por etapa, BDI explícito da exportação, Excel e cotações por serviço sem substituir o preço. P05 gráfico tornado expansível e limpeza do cálculo anterior ao recalcular. Aqui P05 significa Evolutivo na numeração do PR.
Teste local em cópia parcial com PDFs originais, 220 pytest passaram, 4 ignorados e 8 avisos. Node 71 passaram e 1 ignorado. Com uvicorn em 8835 executar PYTHONPATH=. python tests/e2e/entrega1.py (Chromium). Fluxo isolado de origem e bloqueio, cenários, distribuição inválida, download XLSX, cotação e largura do Orça a 320/390/768/1366. Repetir a suíte no checkout completo antes de integrar.
Próximos passos incluem comparar versões SINAPI, verificar regimes e outros boletins CUB, revisar consultas humanas, validar exportação financeira em projeto real, PDF e versões, revisão externa do evolutivo. Sem merge ou publicação.

## V5.1 · laboratório e auditoria · 15/12/2026
Branch v5.1/e1-claude-sync (a partir de 02108ee). Reproduzir: `python -m pytest -q tests/test_laboratorio_v51.py tests/test_auditoria_independente.py`. Falta: tela do laboratório para CV/bootstrap, Box-Cox, validação espacial, embeddings neurais opcionais.

## 15/12/2026 · Soluções para pendências (PR #4)
- CUB: adaptador MG por modelo (pasta = mês seguinte; março tentado com e sem cedilha) e SP pela página oficial. **Ambos sem fixture real**: padrão visto só por pesquisa; marcados como não testados com PDF real.
- SINAPI: o catálogo passa a ler o índice SharePoint da CAIXA (`API_DOWNLOADS`) com retentativa. Uma única consulta real autorizada devolveu **302 sem corpo**; não foi repetida. Testado só com respostas simuladas.
- P03: `scripts/pncp_coleta_orcamentos.py` filtra descrições humanas (descarta cópia literal, código inexistente, curta, duplicada). A coleta em rede ficou para quem rodar.
- CE, RN, PI, MA, SE: sem fonte oficial em arquivo achada; dependem de PDF enviado pelo Sinduscon.

## 15/12/2026 · CE pela fonte oficial (PR #4)
- Sinduscon-CE publica cada competência num ZIP na página https://sindusconce.com.br/cub/ (2024 a nov/2026 listados em 15/12/2026, nomes irregulares). Novo `AdaptadorCE`: escolhe o ZIP pelo nome, abre na memória, usa o PDF da tabela normal e confere a competência dentro do PDF. SHA-256 guardado é o do ZIP baixado.
- Substitui o adaptador CBIC do CE (tabelas da CBIC exigem login).
- Pendente: baixar um ZIP real (o ambiente bloqueia o host) para virar fixture e confirmar o conteúdo interno. A página tem erros conhecidos (2023 aponta para arquivos de 2022); a conferência interna da competência barra isso.
- SP: há uma página de arquivos por ano (/downloads/2026-cub/), mas a lista não veio na leitura; o adaptador segue na /servicos/cub/.
- MG: o PDF de maio/2024 confirma o padrão de pasta e nome e usa o mesmo leiaute do PR. O site de MG bloqueia leitura automática (robots), então 2026 não foi conferido.

## 15/12/2026 · RN, PI, MA e SE
- Conclusão da busca: esses quatro estados já são cobertos pelo `AdaptadorCBIC` (cub.org.br/cub-m2-estadual/UF/), que devolve o PDF do próprio Sinduscon. O Sinduscon-RN orienta buscar relatórios anteriores em www.cub.org.br; agregadores citam cub.org.br como fonte da tabela completa do MA. A área "Restrito" é o Hub de Dados da CBIC (cbic.org.br), outro site.
- Sinduscon-RN publica só notícias com o valor do R8-N, sem PDF.
- SE: página oficial de downloads registrada em `FONTES_OFICIAIS`; não respondeu à leitura.
- PI: nenhuma página oficial encontrada.
- Pendente para os quatro: uma consulta real ao cub.org.br (o ambiente não chegou ao site) para gravar fixture com SHA-256.

## 15/12/2026 · Conferência com as normas fornecidas
- Tratamento por fatores corrigido contra a NBR 14653-2:2011 (Anexo B.3, Tabela 3 itens 2 e 4, B.2.2, Tabela 5). A citação '±30 % (8.2.1.4)' não existia na norma.
- Novo app/nbr14653_3.py (rural, 14653-3:2019), testado com o exemplo resolvido da própria norma.
- Detalhes em VALIDACAO_NORMAS.md. Nenhum PDF de norma versionado.

## 15/12/2026 · NBR 12721 no evolutivo
- Avisos do CUB sem as parcelas do 8.3.5 e do coeficiente fora do 5.7.3; assistente de projeto-padrão; fórmula 8.3.1.1.3 da 14653-2 (API). Ver VALIDACAO_NORMAS.md.

## 15/12/2026 · Tela do custo a partir do CUB
- Evolutivo ganhou o bloco 'Montar o custo por m² a partir do CUB' (NBR 14653-2, 8.3.1.1.3): calcula, mostra a memória e leva o valor para a benfeitoria escolhida, marcando base CUB, parcelas incluídas (só se alguma parcela foi informada) e anexando a memória à justificativa. Com só o CUB, alerta que os itens do 8.3.5 continuam faltando.
- e2e tests/e2e/evolutivo_cub_formula.py (320/390/1366 px) sem falhas; evolutivo_12721.py e evolutivo_v51.py seguem sem falhas.

## PR 4 após 89511e7 • 15/12/2026

O ponto de partida inclui 02108ee e dez commits adicionais, base v4/oficina-engenharia. Mantidos os dois PRs abertos. Sem merge ou deploy.
Implementados painel rural parcial em Custos, bootstrap por candidato e coleta reproduzível de três documentos PNCP. Ver VALIDACAO_NORMAS.md, VALIDACAO_ESTATISTICA.md e VALIDACAO_BUSCA.md. Cópia parcial local com 294 pytest aprovados, 4 ignorados e 7 avisos. Node 71 aprovados e 1 ignorado. Chromium em servidor local porta 8835 com CHROMIUM definido, tests/e2e/rural.py e tests/e2e/laboratorio_cv.py passaram. Repetir na árvore completa. PNCP reproduzido com cmp, seis linhas sem aprovação humana.
Próximas ações incluem confrontar descrições com catálogo PE 03/2026, revisar projetos CUB e respectivos regimes, concluir versões e PDF do Orça e comparar revisões SINAPI. SharePoint depende de autorização específica. Persistem revisão rural de categorias, Box-Cox, espacial e demais entregas.

## 15/12/2026 · SINAPI por cookie, composições próprias, PDF do Orça e histórico CUB
Base 77d9e13, branch v5.1/e1-claude-sync (PR #4). Sem merge ou deploy. Pytest completo no checkout integral: 488 aprovados, 24 ignorados. Node: 85 aprovados, 1 ignorado.
- **SINAPI.** A causa do auto-302 era o cookie `security=true` do edge da CAIXA. `tentar()` repete uma vez com ele (só no host da CAIXA) e `catalogo()` lê o índice paginado. 2026-01 e 2026-02 só existem como Retificacao01. 2026-12 ainda não foi publicada (404). Medição e SHA-256 em VALIDACAO_SINAPI.md. Falta repetir no Render e conferir o ZIP de 2026-01 por segunda leitura e pelo teste de arredondamento.
- **Composições próprias e adaptadas.** app/composicoes.py (Decimal, truncar parcela, ausência não vira zero, justificativa obrigatória, alterações listadas, assinatura SHA-256), static/composicoes.js e `window.sinapiBaseComposicao`. A referência aceita da linha nunca é sobrescrita; o vínculo é `linha.composicao`. API: POST /api/orca/composicao.
- **PDF do Orça.** app/orca_pdf.py, POST /api/orca/pdf (header X-Assinatura-Conteudo), botão em Planejamento e compras, com título, responsável, registro e ART. Mesmos números do Excel. Serviço vinculado com custo diferente do da composição retorna 422. reportlab passou para requirements.txt.
- **Histórico CUB.** static/cub-historico.js (IndexedDB `om-cub-historico-v1`), botão em cada boletim da aba Custos e painel com variação mensal e de 12 meses, lacunas, exportar e importar. Regimes e fontes diferentes nunca se misturam; conflito não sobrescreve.
- **Reproduzir.** `pytest -q`; `node --test tests/*.cjs`; com `uvicorn app.main:app --port 8835` e `PYTHONPATH=. CHROMIUM=/usr/bin/google-chrome`: tests/e2e/composicoes_pdf.py, tests/e2e/cub_historico.py e tests/e2e/entrega1.py (320, 390, 768 e 1366 px).
- **Não feito.** PDFs reais do CUB (cub.org.br e Sinduscons bloqueados nesta sessão), coleta PNCP, índice SharePoint em produção, validação em aparelhos físicos, ligação do histórico CUB ao backup do projeto.

## 15/12/2026 · CUB real de CE e SP
- **CE**: ZIP do Sinduscon-CE com várias tabelas; o adaptador escolhe a "sem desoneração" pelo conteúdo do PDF (o nome do arquivo enganava) e recusa se não houver exatamente uma. 11 de 11 competências de 2026 lidas.
- **SP**: novo `AdaptadorSP` (página de download do Boletim Econômico; a página repete o mesmo arquivo em dois links, prefere o com `filename=`). O PDF não tem coordenadas, então `ler_layout` lê o texto em modo layout, ancorado no cabeçalho de coluna, só para projetos não resolvidos por coordenada, com aviso de conferência humana. R8-N de jan a nov/2026 igual à série oficial do Sinduscon-SP, 11 de 11.
- Fixtures: tests/fixtures/cub/CE.json e SP.json (fragmentos + SHA-256, sem PDFs). Detalhes e limite do regime do SP em VALIDACAO_CUB.md.
- Ainda bloqueados: cub.org.br (RN, PI, MA, SE), Sinduscon-MG e Sinduscon-PE (www), PNCP.

## 15/12/2026 · CUB real de PE
- `AdaptadorPE`: id sequencial (dez/2025 = 90 … nov/2026 = 101) só como pista; competência sempre conferida no PDF. 11 de 11 competências lidas; fixtures PE.json (abr) e PE-2026-11.json. 
- MG: PDF de nov/2026 anexado pelo André, 19 projetos lidos (R8-N 2.575,15), fixture MG.json. Download automático segue com 403 na origem.
- GO: `AdaptadorGO`, 11 de 11 competências; leitor corrigido (família citada no texto e ausente da leitura aciona o layout ou vira não identificada). mar/2026 fica com 13 projetos.
- PNCP: scripts/pncp_coleta_anexos.py (anexos, catálogo com unidade, banco de custos, filtro de texto oficial), testes em tests/test_pncp_anexos.py. Coleta real 01–10/12/2026 sem descrição humana confiável; resultado em VALIDACAO_BUSCA.md.
- BA e PR: adaptadores corrigidos e testados pela rede (11 competências cada). P02.d concluído (6 UFs pela rede + MG por anexo).
- Histórico CUB no backup do projeto: `anexos.cub_historico` com soma própria; importação mescla sem sobrescrever (docs/formato-backup.md, tests/backup_cub.test.cjs). P02.e concluído.
- tests/e2e/navegador_persistencia.py já falhava antes destas mudanças (timeout em wait_for_function após "nova tentativa conclui a migração"); conferido com git stash. Pendente investigar.
- Busca SINAPI: "Detalhar o serviço" no Orça (termos que separam candidatos, refino reversível). Pedidos curtos: top-1 49,4% → 60,2% / 68,7% / 72,3% com 1/2/3 perguntas (simulação conservadora). VALIDACAO_BUSCA.md.
- e2e de persistência corrigido (justificativa técnica ao retirar amostra): 47 verificações OK.
- CUB: leitor por layout tolera letras espaçadas (GO mar/2026 com 19 projetos). Regressão em rede: 6 UFs × 11 meses = 66/66 completos.
- Orça: guardar versão com nome e comparar com a atual (incluído/removido/alterado, delta explica o total; aviso quando UF/competência/regime diferem). tests/oficina.test.cjs e tests/e2e/desambiguacao.py.
- Laboratório: Box-Cox da resposta e I de Moran dos resíduos (VALIDACAO_ESTATISTICA.md), conferidos com scipy e esda.

## Checklist do modelo · 26/12/2026
Base 79cf9ed. Arquivos: app/checklist.py, static/checklist-modelo.{js,css} (peça visual, sem dependência do app), static/checklist-projeto.js (telas e conferência do laudo), static/treino-checklist-dados.js (casos e sementes) e static/treino-checklist.js. Hipóteses, conferências visuais e meta ficam em IE.P.checklist; as conferências caem quando muda a assinatura da matriz. Ao mudar um gerador de caso, refazer as sementes: tests/test_treino_checklist.py acusa. Navegador: servidor sintético e `python tests/e2e/checklist_modelo.py`.
O item 5 da folha Observações do curso (critério de enquadramento) estava parcialmente ilegível na captura e foi implementado pelo trecho legível.

## Decisões e contas · 26/12/2026
static/pratica-dados.js (geradores, sem DOM), static/pratica.js (tela, `obramatch.academia.pratica.v1`) e tests/test_pratica.py. Exercício novo precisa de `k` com os parâmetros escritos no enunciado, `v` com a resposta e uma fórmula independente no dicionário `C` do teste. Casos que caem perto do limite devolvem `null` e são sorteados de novo. Em Normalizar o modelo, `area_privativa` é sempre a área que divide o preço; o nome exibido vem do grupo do caso (`GRUPOS`). Sementes: testar várias, guardar oito que começam com o problema e terminam com todos os itens em ordem.
