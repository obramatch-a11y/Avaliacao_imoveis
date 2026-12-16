# Validação de 13/12/2026

Base Git 788a1f7. Python 3.12, NumPy 2.3.5, SciPy 1.17.0, Statsmodels 0.15.0. Instalar requirements.txt e dependências científicas em ambiente isolado. Executar python -m pytest -q. Conferir ausência de skips.

- Antes, 234 aprovados. Após o incremento, 250 aprovados. Persistem 24 avisos, inclusive de posto em regressões auxiliares da referência. R e Excel não executados.
- [NIST Longley](https://www.itl.nist.gov/div898/strd/lls/data/LINKS/v-Longley.shtml), dados via Statsmodels, 16 linhas e 6 regressores. Sete coeficientes com tolerâncias relativa 1e-8 e absoluta 1e-10. R² de referência 0,995479004577296 e desvio residual 304,854073561965.
- Em 24 linhas, reajuste por numpy.linalg.lstsq retirando cada linha. PRESS, RMSE, MAE, resíduos de exclusão, covariância, log-verossimilhança e critérios comparados com NumPy e Statsmodels. Tolerâncias absoluta 1e-9 e relativa 1e-8. PRESS indisponível se h ≥ 1 − 1e-10, guarda numérica. Não mede desempenho externo após seleção.
- AIC = −2 log L + 2p, BIC = −2 log L + p ln n. AICc soma 2p(p+1)/(n−p−1) ao AIC quando n > p+1. Convenção OLS com intercepto incluído e variância fora da contagem. L é a verossimilhança gaussiana maximizada. Mesma resposta, escala e observações são necessárias para comparação.
- IC e IP contra get_prediction em 30 linhas nas escalas identidade e ln. Níveis 80/90/95/99. A inversa dos limites não é um IC para a média aritmética original em geral. IC80 de referência recalculado independentemente. Tolerâncias 1e-9 e 1e-8. Testes no arquivo tests/auditoria/test_press.py.
- CPU local em segundos e RSS máximo do processo em KiB, uma execução de 500 linhas com cinco colunas xᵢⱼ=(j+i)² mod (103+i), yⱼ=j mod 71, índices começando em zero. Antes 0,0884 e 10356. Depois 0,0783 e 10356. Sem inferência de ganho. Plano e consumo reais do Render não verificados.
- Navegador com Playwright e TestClient. Executar PYTHONPATH=. CHROME=/caminho/chromium python tests/e2e/audit_mobile.py. Capturas em /tmp/screens. Dez larguras com altura 800. Cobertura de modelagem, alterações, demonstração e salvamento em Chromium emulado. Dispositivos físicos e teclado virtual pendentes.

## Revisão urbana v0.2
258 testes aprovados, 24 avisos. Oito verificações de pontuação via node tests/e2e/pontuacao.cjs. Nas dez larguras de audit_mobile.py, o cenário de 130 m² mantém o item 4 pendente e registra a evidência. Testes conferem comportamento do código, sem certificar vigência ou validade de um laudo.

## Curvas condicionais
264 testes passaram com 24 avisos. tests/auditoria/test_efeitos.py compara os dois perfis com Statsmodels e a elasticidade com diferenças centrais em seis combinações de transformações. Tolerância relativa de 1e-7 para predição e limites, 1e-6 para elasticidade (absoluta 1e-8). A curva varia uma coluna de cada vez. Média é o vetor médio na escala de ajuste. Transformações não lineares não preservam a média original. Para Y=g⁻¹(η), X transformado por f, a elasticidade é x β f′(x) (g⁻¹)′(η) / Y. A faixa usa t e variância do ajuste central. Derivadas, proxies, códigos e categorias nominais não recebem curva automática. Não inferir causalidade ou suporte conjunto. A previsão por exclusão usa yᵢ − eᵢ/(1−hᵢᵢ) na escala ajustada, sem repetir a seleção de variáveis. Os limiares 2, 2p/n e 4/n são heurísticas de revisão.

## Residência prática — 13/12/2026
Cada acerto vale dois pontos. O avanço exige nota superior a sete por escolha pedagógica. A justificativa é obrigatória e fica fora da nota. Sete variantes numéricas cíclicas. Tolerância absoluta inferior a 0,005 na unidade solicitada.
No primeiro cenário de Candeias, 28 − 4 = 24 graus residuais. Ajuste de 70.000 + 72 × 5.100 + 24.000 − 8 × 1.800 = 446.800. Resíduo de 484.800 − 446.800 = 38.000. Em Boa Viagem, 180.000 ÷ 500.000 = 36%. O teste erra deliberadamente a classificação de precisão e espera 8/10. A primeira execução falhou por capitalização visual no seletor da aprovação. A conferência do conteúdo textual resolveu a divergência sem mudar o gabarito. Esses testes cobrem exercícios e não certificam o motor de avaliação.

## V3 · 13/12/2026

O script tests/e2e/tempo_modelo.py comparou o JSON completo de /api/modelo com a base 6d85621, em processos independentes. SHA-256 idêntico antes e depois para 8, 48 e 1.000 observações. R² respectivo de 0,7405826471, 0,9844619287 e 0,9861174249. Tempos locais de uma chamada antes e depois em ms de 30,7 e 11,6, 8,2 e 7,6, 46,3 e 40,0. Incluem TestClient. Não caracterizam ganho de desempenho nem tempo de rede ou partida do Render. A simulação 48 → 47 verifica a integridade da base por serialização. O cálculo profissional permanece no servidor.

## Influência por retirada individual · 13/12/2026

Em MQO com intercepto, seja C a matriz (XᵀX)⁻¹, e o resíduo, h a alavancagem e p o posto completo incluindo intercepto. A especificação, as categorias e a matriz de planejamento são fixas. A partir da QR com escalonamento, a linha j da pseudoinversa é normalizada pela própria norma, equivalente a √Cjj. O componente i dessa linha é dji.

- sᵢ² = (SQres − eᵢ²/(1−hᵢ))/(n−p−1)
- t externo = eᵢ/(sᵢ √(1−hᵢ))
- DFFITS = t externo × √(hᵢ/(1−hᵢ))
- DFBETASᵢⱼ = t externo × dji/√(1−hᵢ)

A convenção é ajuste completo menos ajuste sem a linha. As métricas são adimensionais. As linhas de referência em ±2, ±2√(p/n) e ±2/√n são heurísticas exploratórias. Não representam requisitos da ABNT nem justificam exclusão. Em particular, a mudança de um coeficiente transformado não equivale diretamente a uma quantia em reais. Uma simulação que recodifique categorias após a retirada também pode diferir do diagnóstico com matriz fixa.

As três medidas ficam indisponíveis para a observação se n−p ≤ 1, 1−h ≤ 10⁻¹⁰ ou se a SQ residual restante for no máximo 10⁻¹² da original. A API acrescenta influencia_externa apenas nas observações de pedidos com graficos=true. O custo adicional é O(np²) em tempo e O(np) em memória.

Execução com Statsmodels 0.15.0 em tests/test_influencia_v3.py. Dois ajustes com 32 linhas, intercepto, indicador binário e logaritmo, um com mudança de unidade por fator 10⁶. Foram comparados 384 valores contra OLSInfluence, com tolerâncias absoluta e relativa de 10⁻⁷. Testes adicionais cobrem perda de posto, variância residual nula após retirada, graus insuficientes e preservação dos resultados sem gráficos. A suíte completa passou com 268 testes e 24 avisos. Statsmodels é usado só para auditoria.

[Referência de implementação independente](https://www.statsmodels.org/stable/generated/statsmodels.stats.outliers_influence.OLSInfluence.html)

## V3.2 · 14/12/2026

Seja C = (XᵀX)⁻¹, calculada a partir da QR. A coluna i da pseudoinversa vale gᵢ = Cxᵢ. O ajuste sem a linha i no perfil x₀ é η₀ − (x₀ᵀgᵢ)eᵢ/(1−hᵢ). A função inversa da resposta é aplicada depois da retirada. Para hᵢ ≥ 1 − 10⁻¹⁰, resultado não finito ou inversa incompatível, a comparação é omitida. O cálculo mantém a codificação e o conjunto de regressores. Uma nova pesquisa de especificações pode resultar em outra estimativa.

Na regressão parcial, o resíduo da variável j contra as demais colunas, incluindo o intercepto, é gᵢⱼ/Cⱼⱼ. O resíduo parcializado da resposta contra essas mesmas colunas é eᵢ + βⱼgᵢⱼ/Cⱼⱼ. A reta passa pela origem na escala residualizada. A implementação reaproveita as direções da QR.

O teste tests/test_investigacao.py compara 160 retiradas com NumPy lstsq em cinco escalas de resposta. Tolerância relativa de 10⁻⁹. As duas coordenadas dos gráficos parciais são comparadas com projeções independentes. A bateria passou com 274 testes e 24 avisos, incluindo perda de posto e coordenadas inválidas.

O simulador calcula o ajuste e as amplitudes no navegador. Para o IC usa t × √(xᵀCov(β)x), para predição soma s² dentro da raiz. Usa o quantil t do servidor. O cenário de 130 m² e duas vagas foi conferido contra a API, com tolerância absoluta de 10⁻⁶ para o ponto e comparação dos quatro limites na precisão de tela. Os valores originais foram verificados após restauração. Extrapolação é verificada por coluna, sem garantia de suporte conjunto.

O mapa centraliza os pontos na média das coordenadas válidas e usa projeção equiretangular local com raio 6.371 km. É um diagrama exploratório urbano. Não estima autocorrelação, causalidade nem efeitos de vizinhança.

## 14/12/2026 • V3.3
Motor de regressão preservado. Diferenças B − A usam valores sem arredondamento intermediário. A investigação seleciona o maior módulo de estimativa sem a linha menos estimativa completa entre retiradas válidas. Verificar a cobertura. A validação por retirada individual pode ser otimista com dependência espacial. Alertas estatísticos de triagem ficam sujeitos à análise profissional e não conferem grau ABNT.

Caso sintético com 48 imóveis e mudança de especificação em tests/e2e/comparacao.py. Conferir bloqueios por metadados ausentes, população, perfil, resposta, unidade, transformação, data e confiança. O teste de interface verifica consistência com o motor e não constitui certificação independente.

## V5.1 · auditoria independente com aritmética racional exata (15/12/2026)

`tests/test_auditoria_independente.py` recalcula com `fractions.Fraction` (sem ponto flutuante e sem usar funções do app) e compara com o app: BDI multiplicativo da rotina JavaScript (60 casos aleatórios, semente 20261215), Ross e Ross-Heidecke (200 casos, incluindo idade acima da vida útil), valor do método evolutivo e o ponto de sensibilidade do terreno +20% (80 casos com 1 a 3 benfeitorias) e a planilha do Orça recalculada no LibreOffice (3 casos: totais, BDI, desembolso por período e acumulado da curva S). Tolerância relativa 1e-12. Passaram 4 testes. Mutação: alterar o BDI da planilha faz 1 falhar; alterar o denominador de Ross faz 2 falharem.

Limites: confere as fórmulas implementadas, não a adequação normativa dos parâmetros. Os coeficientes de Heidecke usados são os do próprio app, cuja fonte (Dantas, Moreira/Fiker) continua a depender de conferência na edição impressa.
