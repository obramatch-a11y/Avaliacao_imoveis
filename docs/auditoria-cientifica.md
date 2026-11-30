# Auditoria científica do motor de cálculo — ObraMatch Avalia

Escopo desta rodada: motor OLS (`app/estatistica.py`, `app/modelagem.py`), estatística descritiva, estimativa/intervalos, Haversine, relatório/xlsx/CSV (cálculos). Bases de teste **sintéticas** (sementes fixas). Referências independentes: statsmodels 0.15, scipy 1.18, numpy 2.5.

## Problemas encontrados e corrigidos
| Sev. | Problema | Correção | Teste permanente |
|---|---|---|---|
| P0 | Variável de texto (bairro) do tipo proxy/geográfica era tratada como número: todas as amostras excluídas em silêncio (n=0) | vira variáveis indicadoras; texto em tipo numérico falha com mensagem | `tests/test_modelagem_texto.py` |
| P0 | MQO por equações normais: erro relativo de até 82% nos coeficientes com variáveis quase colineares (cond ≈ 2·10⁸), sem aviso | MQO por QR (Gram–Schmidt modificado reortogonalizado, colunas equilibradas); erro caiu para 7·10⁻⁸; colinearidade extrema é recusada; número de condição reportado e alerta > 10⁶ | `test_quase_colinear_*` |
| P1 | VIF recursivo (fatorial em k): Modelagem travava com muitas variáveis/dummies | VIF sem recursão (1.000×10: 0,33 s) | `test_vif_nao_explode_*` |
| P1 | Retransformação de intervalo para dependente 1/y trocava a ordem dos limites e aceitava intervalo contendo 0 | limites reordenados; intervalo com 0 → indefinido | `test_retransformacao_inversa_*` |
| P2 | Mediana errada (n par) no relatório e no histograma | média dos dois centrais | (verificado por inspeção; lógica idêntica à do módulo de saneamento) |
| P2 | Coordenadas fora de ±90/±180 geravam distâncias | validação e aviso de inversão lat/lon | — |
| P3 | CSV: texto iniciado por `=`, `+`, `-`, `@` virava fórmula no Excel | prefixo `'` (números preservados) | verificado em Node |
| P3 | xlsx com NaN/∞ gerava XML inválido | célula vazia | `test_xlsx_nan_*` |

## Validação contra referência independente (tolerância: erro relativo 1e-6 / absoluto 1e-8 × escala; p-valores 1e-5)
8 bases (n = 10 a 10.000; k = 1 a 10): coeficientes, EP, t, p, F, p(F), R², R² aj., SQ, IC dos coeficientes, alavancagem, Cook, resíduos padronizados, Durbin–Watson, Jarque–Bera, Breusch–Pagan (Koenker), VIF, estimativa/IC da média/IP, quantis t (7 gl × 5 níveis), média/variância/DP/percentis/CV. **Todos dentro da tolerância.**
Propriedades: invariância à reordenação, mudança de escala, equivalência de categoria de referência, identidade y = ŷ + e, SQT = SQR + SQE, tr(H) = p, armadilha da dummy recusada, reprodutibilidade, dados insuficientes. Monte Carlo (600 réplicas): cobertura nominal 80% de IC do coeficiente, IC da média e IP individual dentro de ±5 pp.

## Desempenho (modelo completo com 9 colunas, incluindo dummies de bairro)
| n | tempo | pico de memória (Python) |
|---|---|---|
| 1.000 | 0,25 s | ~2 MB |
| 5.000 | 1,2 s | ~8 MB |
| 10.000 | 2,5 s | ~16 MB |

## Limitações e itens NÃO verificados
- **NBR 14653 (1 e 2):** sem acesso ao texto; multiplicadores 3/4/6·(k+1) e amplitudes 50/40/30% do IC 80% permanecem **não verificados**; não se declara conformidade. Mínimo por variável independente não implementado.
- Não comparados: R, Excel, JMP, Minitab, Gretl, SISDEA. Sem equivalência declarada.
- Sem Shapiro–Wilk, Anderson–Darling, White, resíduos externamente studentizados, DFFITS/DFBETAS, Spearman, autocorrelação espacial.
- Durbin–Watson depende da ordem das linhas (dados de corte transversal): valor sem interpretação temporal.
- Retransformação de ln/raiz/1/y tende à mediana (aviso na tela); sem correção de viés (escolha do avaliador).
- Leitura de números: "1.234" é lido como 1234 (convenção brasileira); "2.500" m² seria 2500.
- Extrapolação é sinalizada, não bloqueada.
- Exportações: o CSV/relatório e o motor usam a mesma função de valor (`IE.valor`), o que foi verificado no código; comparação célula a célula executada não foi feita.

## Como reproduzir
`pip install pytest numpy scipy statsmodels` e `pytest tests/auditoria` (dependências só no ambiente de teste; produção continua em Python puro).
