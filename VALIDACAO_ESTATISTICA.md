# P05 · laboratório exploratório

A análise usa o motor QR em app/modelagem.py e app/estatistica.py e a atualização por exclusão de app/efeitos.py. O laboratório envia uma especificação por chamada a /api/laboratorio/candidato. Os limites operacionais são 500 observações, oito preditores de origem, até 12 colunas após codificação e 32 modelos por rodada. A pausa se aplica entre candidatos e permite retomar na tela. O histórico resumido fica no projeto e a auditoria em JSON registra identificadores e resultados. Mantenha a cópia do projeto com a base correspondente.

A resposta é fixa em cada rodada. Rejeita perda de linhas, ID duplicado, vazamento identificado pelo campo da resposta ou pelas versões unitária e total do preço, matriz singular e retirada singular. A análise não detecta todo vazamento indireto. Sinais se referem aos coeficientes transformados. A fronteira minimiza k, RMSE de exclusão e máximo Cook na mesma rodada. Empates permanecem. Cook é um indicador de influência. Seleção exploratória introduz otimismo nos erros e invalida a interpretação confirmatória automática dos valores-p. Não há adoção automática, substituição de dados nem atestado de fundamentação.

## Evidências locais de 15/12/2026

- python -m pytest tests/test_laboratorio.py -q com numpy, Node e dependências da aplicação. Dez testes aprovados, sem saltos no ambiente de desenvolvimento.
- A base sintética de 20 linhas foi reajustada 20 vezes com numpy.linalg.lstsq, omitindo uma linha de cada vez. Conferidos PRESS, RMSE, MAE e o valor previsto para o avaliando em cada retirada. Tolerância relativa de 1e-6 e absoluta de 1e-8 nas estimativas. Nenhuma divergência além da tolerância.
- No Chromium local com FastAPI, área fixa em escala linear e ln, idade opcional, mesma base sintética e perfil de área 25 e idade 1. Quatro modelos calculados, um na fronteira. Área linear sem idade teve RMSE 1,57227 e R² ajustado 0,97778. Com idade, RMSE 1,60814 e R² ajustado 0,979236. A elevação do R² ajustado não melhorou a previsão por retirada. Abertura do segundo candidato e inspeção da linha de maior variação verificadas.
- Sem excesso de largura global ou da seção do laboratório nos 12 tamanhos solicitados, de 320×568 a 1920×1080. Tabelas extensas têm rolagem local.

## Pendências

Validação externa intocada após seleção, verificação cruzada em R, Excel, statsmodels e bases NIST, transformações adicionais, restrições econômicas na escala original, vínculo com mapa e fotos, regressão espacial, ponderada e robusta e revisão de acessibilidade. A simulação de retirada preserva a matriz de especificação e não reaprende decisões de modelagem. Valores de resposta unitária permanecem em unidade por área.

## V5.1 · método evolutivo: dupla depreciação e sensibilidade (15/12/2026)

Cada benfeitoria pode declarar `origem_custo`: «novo» (custo de construir novo, como CUB, SINAPI ou orçamento) ou «ja_depreciado». Custo já depreciado com idade > 0, estado diferente de «a» ou residual > 0 é **bloqueado** (HTTP 422), porque aplicaria Ross-Heidecke duas vezes. Sem declaração o cálculo segue, mas a resposta traz `avisos`. Ross: (α²+α)/2; coeficiente misto d = Ross + (1−Ross)·Heidecke, conferido com o exemplo do livro (0,375 + 0,625·0,181).

`sensibilidade` varia, um por vez, valor do terreno, custo unitário, fator de comercialização e vida útil em −20%, −10%, 0, +10% e +20%. Teste confere o centro (igual ao valor), a direção (monótona) e um delta calculado à mão (terreno +10% = 0,10 × terreno × fator). Não mede incerteza nem define grau de fundamentação. Evidência: `tests/test_evolutivo_v51.py` (8 testes). Desligar a trava faz 2 testes falharem. A tela (seletor, aviso e barras) passou em verificação de sintaxe, mas **não foi exercitada em navegador** nesta sessão.

## V5.1 · validação cruzada e bootstrap (15/12/2026)

`app.estatistica.validacao_cruzada` (k-fold repetido, semente fixa) e `bootstrap_coeficientes` (pares, intervalo percentílico), expostos em `POST /api/laboratorio/validacao-cruzada` e `/bootstrap` (sem tela ainda). O erro é fora da amostra, na escala de y; dobras ou réplicas singulares são descartadas e contadas, e o bootstrap recusa o modelo se mais de 20% das réplicas ficarem singulares.

Conferência (`tests/test_laboratorio_v51.py`, 12 testes): mesmas dobras reproduzidas com `numpy.linalg.lstsq` (RMSE e MAE a 1e-9); toda observação testada uma vez por repetição; k = n coincide com o resíduo de exclusão (PRESS) calculado pela alavancagem; bootstrap igual a `numpy.percentile` com o mesmo gerador; intervalos cobrem os coeficientes verdadeiros de um conjunto sintético; validação de entradas. Não substitui os testes da NBR 14653 nem declara grau de fundamentação.

Integração: `POST /api/laboratorio/candidato` agora devolve `cv` (5 dobras × 3 repetições, semente 0) calculado sobre a mesma matriz do modelo, e o detalhe de cada modelo na tela mostra o erro fora da amostra com nota ⓘ. Teste `test_candidato_traz_validacao_cruzada_conferida_com_numpy` reproduz as 15 dobras com `numpy.linalg.lstsq`. A tela passou só em verificação de sintaxe; não foi exercitada em navegador.

## Bootstrap na inspeção de candidatos • 15/12/2026

A rota /api/laboratorio/candidato/bootstrap reutiliza a matriz de candidato com as transformações selecionadas. Intervalos percentílicos na escala dos coeficientes, semente 0. O teste tests/e2e/laboratorio_cv.py pede 100 réplicas e confere retorno e largura a 320, 390, 768 e 1366 px. O ensaio em navegador não valida independência, cobertura ou inferência pós-seleção.

## 15/12/2026 · Box-Cox e I de Moran no Laboratório
**Box-Cox** (`estatistica.box_cox`): λ pela máxima verossimilhança perfilada da regressão da resposta (escala original) nas mesmas colunas do modelo, grade de −2 a 2 com refino por seção áurea e IC 95% pelo corte χ²₁/2. Indica a transformação usual (inversa, ln, raiz, nenhuma) que cai dentro do IC e mais perto de λ̂; não troca a transformação escolhida em Variáveis. Conferência: sem regressoras, igual a `scipy.stats.boxcox_normmax(method="mle")` (diferença < 0,002); com regressoras, igual ao MLE numérico em numpy (diferença < 0,002). Corrigido no caminho um cancelamento numérico (Σz² − Σ(q·z)²) que errava λ̂ com valores de imóveis da ordem de 10⁵: o resíduo agora é calculado diretamente.

**I de Moran** (`estatistica.moran`): resíduos do modelo, k = 5 vizinhos mais próximos por distância geodésica, pesos padronizados por linha; p por 499 permutações (semente 0) e z sob aleatorização (Cliff e Ord). Só roda com coordenadas em pelo menos 80% das amostras; as sem coordenadas ficam fora e são contadas na tela. Conferência com `esda.Moran` (libpysal KNN, mesma vizinhança): I e z_rand iguais (< 10⁻⁴ e < 10⁻³). As coordenadas vão ao servidor só para este diagnóstico e não entram no modelo.

Testes: `tests/test_boxcox_moran.py` (scipy e esda são usados só se instalados; o app não depende deles) e `tests/e2e/laboratorio_cv.py` (4 larguras).

