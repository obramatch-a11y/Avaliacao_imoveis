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
