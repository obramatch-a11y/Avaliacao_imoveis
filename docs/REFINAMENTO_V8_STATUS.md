# Refinamento V8 — acompanhamento

Branch de trabalho: `refinamento/v8` (a partir de `main` @ 3ee3520, o mesmo commit servido em produção, deploy `dep-dci5397f3r2c73902ejg`, status live).

## Baseline (antes de qualquer alteração)

- pytest: 1694 aprovados, 5 ignorados, 0 falhas.
- node (`tests/*.cjs`): 160 aprovados, 0 falhas.
- Testes de navegador (`*_browser.py`, `tests/e2e`): não executados no baseline; exigem Playwright.

## Tarefas

| # | Tarefa | Prioridade | Situação | Arquivos | Testes | Commit |
|---|--------|-----------|----------|----------|--------|--------|
| 1 | Independência da marca: remover referências a produto concorrente e criar verificação automática | P0 | Concluída | ROADMAP.md, ACADEMIA-V6.md, VIDEOAULAS.md, docs/*, static/base-modules.js, static/triagem-videos.json, tests/test_independencia_marca.py | pytest 1695 ok; node 160 ok | ver git log |

## Pendências reais

Todas as demais fases (navegação, ficha do imóvel, fotos, layout, PT-BR, acessibilidade, exportação, responsividade, offline, deploy) ainda não iniciadas neste registro.


## Atualização — Fases 5 e 7 (parcial)
- Nuvem/Configurações: status "Verificando disponibilidade" enquanto carrega; "Não foi possível verificar" em falha; Chaves na Mão passa a "Não verificada" (nenhum status positivo sem checagem real).
- Avisos (info/atenção/erro/sucesso/indisponível) com ícone textual e espaçamento uniforme; estados de link; filtros do banco sem placeholder cortado.
- Ícone ⓘ de ajuda: `<details>` acessível por teclado/toque (alvo 44px em ponteiro grosso), com aria-label.
- Tipos de variável e transformações exibidos em português acentuado (valores internos inalterados).
- Seletor de arquivo em português (botão + texto de situação), mantendo o input nativo.
- Testes: pytest 1695 ok / 5 skipped; testes node sem falhas; navegador v8 (navegação, ficha, suficiência) sem FALHA.
- Pendente: fase 3 (fotos), 6, 8, 9, 10–13, integrações, publicação.

## Atualização — Fase 3 (fotos offline) e Fase 9 (parcial)
- Fotos do avaliando: `static/fotos-v8.js`, banco IndexedDB próprio `ie2-fotos` (não altera o esquema de `ie2-db`). Redução a 1600 px (JPEG 0,82), miniatura 240 px, orientação EXIF corrigida, legenda, categoria, reordenação, exclusão confirmada, seleção para o relatório, opção de guardar o original.
- Metadados em `avaliando.fotos_v8` (projeto); links externos antigos preservados em seção recolhida.
- Backup: anexo `fotos_avaliando` (apenas otimizadas, com SHA-256 próprio, limite de 30 MB); importação gera novos ids, recusa anexo adulterado e não mistura arquivos entre projetos. Originais não entram no backup.
- Documentação fotográfica: inclui as fotos selecionadas do avaliando (imagens embutidas, sem rede).
- Nenhuma fotografia é enviada a serviço externo (teste verifica zero requisições externas).
- Testes: `tests/fotos_v8.cjs` (4), `tests/v8/fotos_browser.py` (21 OK).
- Fase 9: aria-label no menu lateral recolhido, metadados (description, Open Graph, theme-color), foco visível, alvos de 44 px em ponteiro grosso, movimento reduzido; correção de estouro horizontal causado pelo input de arquivo.
- Limitação: o relatório completo (não o fotográfico) ainda não embute as fotos do avaliando.

## Lote 2 — Fases 10, 11 e parte da 7
- Fase 10: `tests/test_v8_validacao_estatistica.py` (5 testes, dados sintéticos com semente fixa): recuperação exata de coeficientes, comparação com statsmodels (coeficientes, erros-padrão, p, R², R² ajustado, F, AIC, IC 80%, Durbin-Watson) com e sem ln(y), colinearidade perfeita e limiares da NBR 14653-2 Tabela 1. A base original da referência anterior (p=0,9198; MAE 140,1903; RMSE 154,8392) não foi recuperada: nada foi forçado.
- Observação: o Durbin-Watson do motor usa resíduos ordenados pelo valor ajustado (decisão documentada no código); o teste compara nessa mesma ordenação.
- Fase 11: `tests/test_v8_exportacoes.py`: XLSX e PDF do Orça gerados pelos endpoints, abertos com openpyxl/pypdf, valores em formato brasileiro, sem a marca proibida; entrada inválida recusada. A recalculação em LibreOffice já era coberta por `test_auditoria_independente.py`. O relatório de avaliação em HTML (impressão pelo navegador) não foi validado como PDF.
- Fase 7: data de referência do modelo exibida e digitada em dd/mm/aaaa (armazenada em ISO; data inválida não substitui o valor anterior).
- Testes: pytest 1703 ok / 5 skipped; node sem falhas; testes de navegador v8 sem falhas.

## Lote 3 — Fase 13 (offline, backup e restauração)
- `tests/v8/offline_backup_browser.py` (16 OK): edição, leitura e geração de backup com a rede desligada depois do carregamento; migração da ficha idempotente e sem reescrever strings legadas; restauração cria novo projeto sem sobrescrever; aceita backup legado v2 e v3 sem anexos; recusa backup adulterado (SHA-256), JSON truncado e versão futura; `__proto__` não polui objetos; projetos persistem após recarregar. O IndexedDB nunca é apagado.
- Limitação: não há service worker, então recarregar a página sem rede não funciona; o uso offline vale para a página já carregada.
- Sem mudança de código da aplicação neste lote.

## Lote 4 — Fase 6 (visual)
- Cores da marca já aplicadas nos dois temas: acento #0A3D91 (claro) e azul claro no escuro; o laranja #FF6F00 aparece em detalhes e uma variante escurecida (#b94d00) é usada onde há texto, por contraste.
- Botão do Google: já usa o componente oficial (`google.accounts.id.renderButton`, tema outline, pt-BR); nenhum botão desenhado à mão.
- Atrasos de banner: deslocamento de layout (CLS) medido em 10 rotas, todas abaixo de 0,05; a única ilustração sem dimensões (`obramatch-avalia-city.svg` em Projetos) passou a declarar width/height e proporção.
- Integrações: SINAPI e CUB já estão resolvidos (informação do responsável) e ficam fora desta revisão; resta Google, IA e Licitações.

## Lote 5 — Fase 7 (verificação de datas e números pt-BR)
- Varredura em 17 rotas com projeto sintético preenchido e modelo ajustado (R² 0,8464): nenhuma data ISO visível ao usuário (os dois campos `type=date` guardam ISO e o navegador em pt-BR os mostra dd/mm/aaaa) e nenhum número com ponto decimal; milhares e decimais saem no padrão brasileiro (ex.: 4.363,54 R$/m²). O "10.1" encontrado é referência de seção da norma, não número.
- Sem mudança de código neste lote.
- Não verificado: o texto do relatório completo (a janela do relatório não pôde ser capturada pelo script); permanece pendente.
- Observação de teste: `IE.amostraDeRegistro` não aceita `idade`; com idade como variável do modelo todas as linhas ficam incompletas e o motor recusa com "n=0" (comportamento correto).

## Lote 6 — Fase 8 (Academia)
- Contagens deixaram de ser texto fixo: módulos vêm de `Curriculo.modulos.length` (14) e experimentos de `experiments.length` em `oficina-v7.js`, exposto como `window.OFICINA_V7_N` (20). Sem a fonte carregada o texto cai para a forma genérica ("experimentos"). Lições (32) não aparecem na interface; só em comentários.
- Verificado no navegador: "Ir aos 20 experimentos", "aula e 20 experimentos", "Abrir os 20 experimentos"; sem erros de JS.
- `/static/estudo.html#practice`: investigado; o alvo existe ("Laboratório de avaliação", simulador multivariado) e abre sem erro. Nenhuma correção necessária.
- Rótulo "Professor V7" já substituído no lote anterior. Não foi reconstruída a Academia nem declarado título acadêmico.
- Testes: pytest 1703 ok / 5 skipped; node sem falhas.

## Lote 7 — Fase 12 (evidência visual)
- Screenshots antes (commit 3ee3520) × depois, em 8 rotas (projetos, base, variáveis, modelo, avaliando, banco, ia, nuvem) × 5 larguras (320, 390, 768, 1366, 1920) × 2 temas = 160 imagens, com 32 comparativos lado a lado (390 e 1366 px). Entregues em `screenshots_v8.zip` (não versionado no repositório).
- Achado na comparação: vão entre o nome do projeto e o módulo atual na trilha de navegação; corrigido (campo com largura do texto).
- Cobertura parcial: ficaram de fora as rotas de métodos (fatores, geografia, laboratório), Academia e Licitações e as larguras 430 e 1024; a auditoria automática de layout (320 combinações) cobre estouro horizontal nelas.

## Lote 8 — Integrações
- Revisão em `docs/INTEGRACOES_V8.md`: separa o que foi verificado em produção (somente leitura), o que é simulado em pytest e o que não foi testado por exigir conta, custo ou consentimento. SINAPI e CUB fora do escopo.

## Lote 8 (complemento) — relatório completo em pt-BR
- Relatório completo capturado de verdade (link Blob gerado pelo botão, projeto sintético com modelo ajustado) e varrido: encontradas e corrigidas três falhas: data de referência em ISO (agora dd/mm/aaaa), "λ ≈ 0.60" (agora 0,60; texto vindo de `app/simulacoes.py`) e número de condição "1.19e+1" (agora 11,9; notação científica só a partir de 1e6, com vírgula).
- Cuidado de compatibilidade: o Dockerfile usa Python 3.11; o ajuste em `app/simulacoes.py` evita f-string aninhado com as mesmas aspas (só válido no 3.12+).
- Reverificado: sem data ISO, sem decimal com ponto, sem "NaN/undefined" e sem a marca proibida no relatório.
