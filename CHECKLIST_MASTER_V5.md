# Matriz de execução V5 · 15/12/2026

[ ] não iniciado · [~] parcial · [!] dependência externa · [T] aguarda validação · [X] integrado e testado no escopo indicado.

|Pendência|Situação|Evidência|Próxima ação|
|---|---|---|---|
|P01 SINAPI|[~]|VALIDACAO_SINAPI.md, scripts/verificar_caixa.py|Validar mais competências e retificações reais. HTTP 302 recorrente [!]|
|P02 CUB|[~]|VALIDACAO_CUB.md, tests/test_boletins.py|Ampliar séries de PB, DF, AP, AL, RO, RJ e ES. Validar MG, SE e CBIC pela rede|
|P03 Busca|[~]|VALIDACAO_BUSCA.md, tests/correspondencia.test.cjs|Base independente, reordenação semântica opcional e histórico individual|
|P04 Orça|[~]|VALIDACAO_ANALITICO.md, tests/e2e/sinapi_v5.py|Fórmulas dinâmicas no analítico Excel, fornecedores e cronograma|
|P05 Laboratório|[~]|VALIDACAO_ESTATISTICA.md|Comparação independente adicional, mapa e validação externa|
|P06 Academia|[~]|PROGRESSO_ACADEMIA.json e PROGRESSO_CASOS.json|Expandir aulas, dossiês e aferir duração com alunos|
|P07 Professor|[~]|tests/professor.test.cjs|Tutor local e pergunta opcional via IA. Validar provedor com login e sincronização|
|P08 Normas|[~]|AUDITORIA_NORMATIVA.md|Conferir correções, regras e lacunas assinaladas|
|P09 Interface|[~]|VALIDACAO_VISUAL.md|Revisar fluxos restantes, WCAG e teclado móvel físico|
|P10 Produção|[!]|PR 2 em desenvolvimento|Após revisão e autorização, conferir /versao e exercitar banco e fontes em produção|

## V5.1 · Entrega 1 (15/12/2026, branch v5.1/e1-custos)
|Item|Situação|Evidência|Pendente|
|---|---|---|---|
|P01.2 retentativa e conexão nova|[X]|tests/test_sinapi_descoberta.py, medição real de 2026-10|—|
|P01.3 404 semântico e diagnóstico|[X]|testes `404_*`, rota /diagnostico|—|
|P01.4 competência mais recente|[X]|test_rota_ultima_*|Verificar em produção|
|P01.5 retificações|[~]|parse e preferência testados|Duas versões no IndexedDB (front) e nome real não confirmado|
|P01.6 comparação entre competências|[~]|test_comparar_*|Tela (front) e pico de RSS com ZIPs reais|
|P01.1 catálogo da listagem real|[~]|índice SharePoint lido com cookie, fixture tests/fixtures/caixa_indice_2026-12-15.json|Causa do 302 = cookie do edge (VALIDACAO_SINAPI.md). Falta testar no Render|
|P01.7 estatística de arredondamento|[X]|scripts/estatistica_arredondamento.py, tests/test_sinapi_arredondamento.py|Estender a CD, SE e outros meses antes de chamar de regra nacional|
|P01.8 27 UFs × 3 regimes e memória|[X]|teste test_27_ufs_3_regimes (pico ~210 MiB)|Repetir no Render|
|P01.9 pesquisa GitHub|[~]|REFERENCIAS_GITHUB.md|3 repositórios, falta ampliar|
|P01.10 plano B|[X]|link oficial no 404|—|
|P02.a interface de adaptador e registro|[X]|app/cub_adaptadores.py, tests/test_cub_adaptadores.py|—|
|P02.b padrão pelo rótulo (sem inferir por preço)|[X]|testes de coluna, mutação BAIXO↔ALTO detectada|Validar com PDFs reais de cada UF|
|P02.c tabela de 27 UFs|[X]|VALIDACAO_CUB.md|Todas com testado = não|
|P02.d ≥6 UFs com adaptador testado|[X]|tests/fixtures/cub/*.json, tests/test_cub_reais.py, VALIDACAO_CUB.md|CE, SP, PE, GO, BA e PR lidos pela rede (11 competências de 2026 cada) e MG pelo PDF anexado. Próximas: PB e DF (hosts a liberar), RJ, ES, SE, AL, AP, MA|
|P02.e histórico nacional no IndexedDB|[X]|static/cub-historico.js, tests/cub_historico.test.cjs, tests/e2e/cub_historico.py, static/base-core.js (anexo no backup), tests/backup_cub.test.cjs|Histórico vai junto no backup do projeto e é mesclado na importação sem sobrescrever|
|P03.a base ouro ≥300 pares e baseline|[~]|tests/fixtures/busca_ouro.json (425 pares), evidencias/v5/busca_ouro.json, scripts/base_humana_busca.py|Base derivada por regras. Base humana: coleta implantada (Exportar pares confirmados no Orça); PNCP descartado como fonte (copia texto da CAIXA). Falta acumular confirmações reais|
|P03.b top-1/top-5 antes e depois|[X]|VALIDACAO_BUSCA.md: 89,4%/97,9% antes; 89,4%/98,4% depois|Pedidos curtos: top-1 49,4%, limitado por ambiguidade. Reordenação semântica opcional não feita|
|P04.a Excel com fórmulas vivas, curva S|[X]|app/orca_xlsx.py, tests/test_orca_xlsx.py (recálculo no LibreOffice)|Ligar à tela do Orça|
|P04.b cotações de fornecedores|[~]|static/cotacoes.js, tests/cotacoes.test.cjs|Só a função. Sem tela, sem anexo de proposta|
|P04.c PDF dedicado e composição própria/adaptada|[~]|app/orca_pdf.py, app/composicoes.py, tests/test_orca_pdf.py, tests/test_composicoes.py, tests/e2e/composicoes_pdf.py|Versões: guardar com nome e comparar com a atual (serviço a serviço, só confirmados) feito; falta revisão de leiaute por orçamentista; teste em aparelho físico|
|P05.a trava de dupla depreciação|[X]|app/custos.py, tests/test_evolutivo_v51.py (mutação detectada)|Teste em navegador não executado|
|P05.b gráfico de sensibilidade|[~]|custos.evolutivo()['sensibilidade'], static/base-modules.js|Barras simples. Tela só com verificação de sintaxe|
|P05.c Ross/Heidecke|[X]|já existia, conferido com exemplo do Dantas|—|
|P03.c reordenação semântica (LSA)|[X] negativo|VALIDACAO_BUSCA.md|Sem ganho acima do ruído; não incorporada. Substituída por desambiguação por pergunta: pedidos curtos 49,4% → 72,3% em até 3 perguntas (simulação)|
|Aud. matemática independente (racionais exatos)|[X]|tests/test_auditoria_independente.py|Cobre BDI, Ross/Heidecke, evolutivo e planilha Orça. Não cobre adequação normativa dos parâmetros|
|Lab. validação cruzada e bootstrap|[X]|tests/test_laboratorio_v51.py, tests/test_boxcox_moran.py, tests/e2e/laboratorio_cv.py|CV, bootstrap, Box-Cox (conferido com scipy) e I de Moran dos resíduos (conferido com esda) na tela, 4 larguras|
|Evolutivo na tela (origem, bloqueio, sensibilidade)|[X]|tests/e2e/evolutivo_v51.py (320, 390, 768, 1366 px)|—|

## 15/12/2026 · Conferência com as normas fornecidas
- Tratamento por fatores corrigido contra a NBR 14653-2:2011 (Anexo B.3, Tabela 3 itens 2 e 4, B.2.2, Tabela 5). A citação '±30 % (8.2.1.4)' não existia na norma.
- Novo app/nbr14653_3.py (rural, 14653-3:2019), testado com o exemplo resolvido da própria norma.
- Detalhes em VALIDACAO_NORMAS.md. Nenhum PDF de norma versionado.

## 15/12/2026 · NBR 12721 no evolutivo
- Avisos do CUB sem as parcelas do 8.3.5 e do coeficiente fora do 5.7.3; assistente de projeto-padrão; fórmula 8.3.1.1.3 da 14653-2 (API). Ver VALIDACAO_NORMAS.md.

## 15/12/2026 · Tela do custo a partir do CUB
- Evolutivo ganhou o bloco 'Montar o custo por m² a partir do CUB' (NBR 14653-2, 8.3.1.1.3): calcula, mostra a memória e leva o valor para a benfeitoria escolhida, marcando base CUB, parcelas incluídas (só se alguma parcela foi informada) e anexando a memória à justificativa. Com só o CUB, alerta que os itens do 8.3.5 continuam faltando.
- e2e tests/e2e/evolutivo_cub_formula.py (320/390/1366 px) sem falhas; evolutivo_12721.py e evolutivo_v51.py seguem sem falhas.

## V5.2 · 15/12/2026 (PR 5, aguardando aprovação)
|Item|Situação|Evidência|Pendente|
|---|---|---|---|
|SINAPI: espelho do ZIP oficial|[T]|tests/test_sinapi_espelho.py, coletor executado localmente (09 a 11/2026)|Publicar, confirmar executor do GitHub e testar em produção|
|CUB: arquivo histórico|[T]|app/cub_arquivo.json, tests/test_cub_arquivo.py|6 UFs; faltam as demais. Publicar|
