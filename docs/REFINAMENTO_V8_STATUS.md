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
