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
- **NBR 14653 — verificado contra os textos fornecidos** (Parte 1:2019, 2ª ed.; Parte 2:2011; Parte 3:2019, rural, fora do escopo do app): Tabela 1 itens 2 (6/4/3·(k+1)), 4, 5 (10/20/30 %), 6 (1/2/5 %); Tabela 2; Tabela 5 (30/40/50 %); Anexo A.2 (n ≥ 3(k+1); ni por característica); item 8.2.1.5 (campo de arbítrio ±15 %). Itens 2 e Tabela 5 já estavam corretos; itens 4, 5, 6, A.2 (ni) e campo de arbítrio **não existiam** e foram implementados em `app/nbr14653.py` (testes `tests/test_nbr14653_2.py`, valores calculados à mão).
- **Interpretação registrada (item 4):** a redação "não sejam superiores a 100 % do limite amostral superior" é ambígua; adotado: até 2× o máximo e no mínimo 0,5× o mínimo. O avaliador deve confirmar.
- **Itens que a norma atribui ao avaliador e o app NÃO verifica:** 1 (caracterização do imóvel), 3 (identificação dos dados, fotos, características observadas no local), 9.2.1.1 (laudo completo, coerência/elasticidades, endereços/fontes), pontuação mínima da Tabela 2 (16/10/6). O app mostra apenas o teto imposto pelos itens quantitativos e **não declara grau nem conformidade**.
- A.2: a norma não fixa como contar k com variáveis dicotômicas; o app conta cada coluna do modelo (cada dummy) como variável independente.
- Não comparados: R, Excel, JMP, Minitab, Gretl, SISDEA. Sem equivalência declarada.
- Sem Shapiro–Wilk, Anderson–Darling, White, resíduos externamente studentizados, DFFITS/DFBETAS, Spearman, autocorrelação espacial.
- Durbin–Watson agora é calculado com os resíduos ordenados pelos valores ajustados, como pede a NBR 14653-2:2011, A.2.1.4 (antes dependia da ordem arbitrária das linhas — P1 corrigido).
- Retransformação de ln/raiz/1/y tende à mediana (aviso na tela); sem correção de viés (escolha do avaliador).
- Leitura de números: "1.234" é lido como 1234 (convenção brasileira); "2.500" m² seria 2500.
- Extrapolação é sinalizada, não bloqueada.
- Exportações: o CSV/relatório e o motor usam a mesma função de valor (`IE.valor`), o que foi verificado no código; comparação célula a célula executada não foi feita.

## Como reproduzir
`pip install pytest numpy scipy statsmodels` e `pytest tests/auditoria` (dependências só no ambiente de teste; produção continua em Python puro).
