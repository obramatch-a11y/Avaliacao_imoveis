# Relatório final — Refinamento V8 (17/12/2026)

## Identificação
- Commit inicial (produção antes da V8): `3ee3520`.
- Commit final em produção: `804d033` (merge do PR #62). Conferido pela rota `/versao` e por teste de fumaça no site publicado.
- Branches e PRs integrados em `main`: #55 (fases 0, 1, 2, 3, 4, 5, 8 e 9, parte), #56 (validação estatística, exportações, data de referência), #57 (offline e backup), #58 (visual), #59 (verificação pt-BR), #60 (Academia), #61 (trilha e evidência visual), #62 (integrações e relatório em pt-BR).
- Deploy: concluído e validado em `https://avaliacao-imoveis-j39l.onrender.com/`. O histórico Git não foi reescrito.

## Melhorias realizadas
| Tarefa | Problema anterior | Solução | Teste / evidência | Situação |
|---|---|---|---|---|
| P0 marca | Nome do concorrente em docs, JSON e UI | Removido de todo o repositório; teste varre `git ls-files` | `tests/test_independencia_marca.py`; varredura da produção e do relatório gerado: 0 ocorrências | Concluída |
| Navegação | Academia e Licitações nas abas do projeto; "Diagnóstico"; "Nuvem" | Abas enxutas, "Vistoria", "Configurações", aliases, trilha, paleta Ctrl+K | `tests/v8/navegacao_browser.py` (14 OK) | Concluída |
| Ficha do imóvel | Campos soltos, binárias sem "não informado" | Seções, tipologia, padrão, conservação A–I (sem coeficientes inventados), tri-estado, migração idempotente | `ficha_v8.cjs` (6), `ficha_browser.py` (34 OK) | Concluída |
| Fotos offline | Só links externos | IndexedDB próprio, miniaturas, EXIF, legenda, categoria, ordem, exclusão, seleção, backup com SHA-256 | `fotos_v8.cjs` (4), `fotos_browser.py` (21 OK), zero requisições externas | Concluída (relatório fotográfico) |
| Suficiência amostral | Modelo ajustável sem amostra | Estado vazio educativo, bloqueio com motivo e ação, mínimos NBR 14653-2 | `suficiencia_v8.cjs` (3), `suficiencia_browser.py` (24 OK) | Concluída |
| Layout | Triple scroll, colunas cortadas, rolagem dupla, status "…" | Faixas e abas quebram linha, variáveis em cartões, status honestos | `layout_audit.py`: 320 combinações, 0 estouros | Concluída |
| Acessibilidade | Menu recolhido sem rótulo, sem metadados | aria-labels, foco, alvo 44 px em toque, movimento reduzido, description e Open Graph | auditoria: 0 botões sem nome | Parcial |
| Estatística | Sem validação independente nova | Testes com semente fixa contra statsmodels | `test_v8_validacao_estatistica.py` (5) | Concluída |
| Exportação | Sem teste de arquivo real | XLSX e PDF do Orça gerados e abertos; relatório completo capturado e varrido | `test_v8_exportacoes.py` (3); relatório corrigido (data, λ, condição) | Concluída |
| Academia | "Professor V7"; contagens fixas | "Professor ObraMatch"; módulos e experimentos calculados das fontes | verificado no navegador | Parcial |
| Offline e backup | Sem cenário completo | Rede cortada após carregar, legado v2/v3, adulterado, truncado, versão futura | `offline_backup_browser.py` (16 OK) | Concluída |
| Integrações | Sem classificação real/simulado | `docs/INTEGRACOES_V8.md` | sondas de produção somente leitura | Concluída (revisão) |

## Testes
- pytest: 1703 aprovados, 5 ignorados, 0 reprovados (a base tinha 1694 aprovados antes da V8).
- Node: 174 testes em 30 arquivos, 173 aprovados, 0 falhas (1 ignorado).
- Navegador V8: 109 verificações (14 + 34 + 24 + 21 + 16), todas OK.
- Auditoria de layout: 8 larguras × 2 temas × 20 rotas = 320 combinações, 0 estouro horizontal de página.
- Falhas preexistentes: nenhuma encontrada.
- Não realizados: `tests/e2e/` e os `*_browser.py` antigos fora de `tests/v8/`; auditoria automatizada de acessibilidade (axe ou similar); teste real de login Google, de resposta do provedor de IA e do Drive (exigem conta, custo ou consentimento); geração do relatório em PDF pelo navegador; recarregar a página sem rede (não há service worker).

## Evidências visuais
- `screenshots_v8.zip`: 160 imagens (antes e depois; 8 rotas; 320, 390, 768, 1366 e 1920 px; claro e escuro) e 32 comparativos lado a lado (390 e 1366 px).
- Cobertas: projetos, base, variáveis, modelo, imóvel avaliando, banco, IA, configurações. Não cobertas: Academia, Licitações, métodos (fatores, geografia, laboratório), larguras 430 e 1024, Exportação como tela.

## Avaliação final (0 a 10, com base em evidências)
| Dimensão | Peso | Nota | Fundamento | Limite |
|---|---|---|---|---|
| Integridade estatística | 20% | 9,0 | Bate com statsmodels (coeficientes, EP, p, R², F, AIC, IC); fórmulas não alteradas | Base original da referência anterior não recuperada; só dados sintéticos |
| Aderência normativa | 15% | 8,5 | Mínimos da Tabela 1 da NBR 14653-2; rótulos de conservação sem coeficientes inventados | Demais itens do grau de fundamentação não revisados |
| Experiência e navegação | 15% | 9,0 | 14 verificações de navegação; aliases; trilha | Sem teste com usuário real |
| Responsividade | 15% | 8,0 | 0 estouros em 320 combinações; cartões responsivos | ~500 controles abaixo de 30 px em telas pequenas; screenshots parciais |
| Dados e persistência | 10% | 9,0 | Backup, restauração, legado, integridade, fotos | Sem recarga offline |
| Qualidade visual | 10% | 8,5 | Comparativos revisados; cores da marca; CLS < 0,05 | Revisão do tema escuro parcial |
| Exportação profissional | 5% | 8,0 | XLSX e PDF abertos; relatório sem data ISO nem decimal com ponto | Sem PDF do relatório de avaliação |
| Academia | 5% | 7,5 | Rótulo e contagens | Continuidade e progresso não verificados |
| Acessibilidade e localização | 5% | 7,5 | aria-labels, foco, alvos de 44 px, pt-BR verificado em 17 rotas | Sem auditoria automatizada |

**Nota ponderada: 8,5 (meta de 9,5 não atingida).** As notas são julgamento ancorado nas evidências acima; itens não testados não receberam aprovação presumida.

## Pendências reais
1. Reduzir os controles pequenos em telas ≤ 430 px e rodar uma auditoria de acessibilidade automatizada.
2. Ampliar as screenshots (Academia, Licitações, métodos, 430 e 1024 px) e revisar o tema escuro por inteiro.
3. Verificar continuidade e progresso da Academia.
4. Incluir as fotos do avaliando no relatório completo (hoje só na documentação fotográfica).
5. Service worker para recarregar offline (não existia antes da V8).
6. Testes reais de Google, IA e Drive, quando houver conta, cota e consentimento.
7. Rodar `tests/e2e/` e os scripts de navegador antigos.
