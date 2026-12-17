"""Guia dos indicadores do Laboratório: o que significa, como interpretar, risco, impacto, o que investigar e como
reproduzir no Excel (nomes das funções do Excel em português). As fórmulas descrevem exatamente o que o app calcula.
Notação no Excel: Y em B2:B{n+1}, X em C2:E{n+1}, resíduos em R2:R{n+1}, n amostras, k regressoras, p = k + 1."""

GUIA = {
    "r2": dict(
        nome="R² e R² ajustado",
        significado="Fração da variação da resposta explicada pelo modelo. O ajustado penaliza regressoras a mais.",
        interpretar="Compare o ajustado entre modelos com a mesma resposta e a mesma escala. R² alto não prova que o modelo é bom.",
        risco="Escolher modelo só pelo maior R² leva a sobreajuste e a variáveis sem sentido econômico.",
        impacto="R² baixo amplia o intervalo de confiança da estimativa e reduz a precisão.",
        investigar="Variáveis importantes ausentes, transformação da resposta, outliers e mistura de mercados distintos.",
        excel="=ÍNDICE(PROJ.LIN(B2:B31;C2:E31;VERDADEIRO;VERDADEIRO);3;1) dá o R². Ajustado: =1-(1-R2)*(n-1)/(n-k-1).",
    ),
    "anova": dict(
        nome="ANOVA e teste F",
        significado="Divide a variação total em explicada (SQ regressão) e não explicada (SQ resíduos). F = (SQreg/k)/(SQres/(n-k-1)).",
        interpretar="p-valor do F baixo indica que o conjunto de regressoras explica a resposta além do acaso.",
        risco="F significativo não garante que cada variável seja significativa nem que o modelo seja adequado.",
        impacto="Entra na fundamentação (significância do modelo) da NBR 14653-2.",
        investigar="Se o F é fraco, reveja variáveis e tamanho da amostra antes de buscar outras transformações.",
        excel="PROJ.LIN com estatísticas: linha 4 traz F e gl, linha 5 traz SQreg e SQres. p-valor: =DIST.F.CD(F;k;n-k-1).",
    ),
    "t": dict(
        nome="Testes t e intervalos dos coeficientes",
        significado="t = coeficiente / erro-padrão. Mede se cada regressora contribui, dado o restante do modelo.",
        interpretar="p-valor bilateral baixo indica contribuição significativa. O intervalo mostra a incerteza do coeficiente.",
        risco="Multicolinearidade infla erros-padrão e pode esconder variáveis relevantes ou inverter sinais.",
        impacto="Entra no grau de fundamentação (significância dos regressores).",
        investigar="Sinal coerente com o mercado, VIF e influência de poucas amostras.",
        excel="Erro-padrão na linha 2 do PROJ.LIN. p-valor: =DIST.T.BC(ABS(t);n-k-1). Intervalo: coef ± INV.T.BC(1-nível;n-k-1)*ep.",
    ),
    "residuos": dict(
        nome="Resíduos padronizados e studentizados",
        significado="Resíduo dividido pela sua incerteza. O studentizado externo exclui a própria amostra do cálculo.",
        interpretar="Valores acima de 2 em módulo merecem conferência; acima de 3 são raros num modelo bem especificado.",
        risco="Retirar amostras só por resíduo alto distorce o mercado. Retirada exige justificativa técnica registrada.",
        impacto="Resíduos grandes ampliam o erro-padrão e o intervalo da estimativa.",
        investigar="Erro de digitação, área ou padrão diferente, imóvel atípico, data muito diferente.",
        excel="Padronizado: =R2/(s*RAIZ(1-h)), com s = erro-padrão da regressão e h a alavancagem da amostra.",
    ),
    "cook": dict(
        nome="Distância de Cook, DFFITS e DFBETAS",
        significado="Medem quanto o modelo muda quando cada amostra sai. Cook resume o efeito em todos os coeficientes.",
        interpretar="Cook perto de 1 ou bem acima das demais indica amostra influente. DFBETAS mostra em qual coeficiente.",
        risco="Uma única amostra pode determinar o sinal ou a significância de uma variável.",
        impacto="Estimativa instável: pequenas mudanças na base mudam o valor.",
        investigar="Confira os dados da amostra e se ela pertence ao mesmo mercado. Nunca retire sem justificativa.",
        excel="Alavancagem h = diagonal de X·(X'X)⁻¹·X' (MATRIZ.MULT, MATRIZ.INVERSO, TRANSPOR). Cook: =(r²/p)*(h/(1-h)), com r o resíduo padronizado.",
    ),
    "vif": dict(
        nome="VIF (inflação da variância)",
        significado="Quanto a variância de um coeficiente aumenta por causa da correlação com as outras regressoras.",
        interpretar="Acima de 5 pede atenção; acima de 10 indica multicolinearidade forte.",
        risco="Coeficientes instáveis e com sinais trocados; a estimativa ainda pode ser boa dentro do domínio.",
        impacto="Dificulta justificar cada variável no laudo.",
        investigar="Variáveis que medem a mesma coisa (área total e privativa, quartos e área). Fique com uma.",
        excel="Regrida cada Xj nas demais com PROJ.LIN e use VIF = 1/(1-R²j).",
    ),
    "press": dict(
        nome="PRESS, MAE e RMSE por exclusão individual",
        significado="Erro de previsão quando cada amostra é prevista por um modelo ajustado sem ela.",
        interpretar="Menor é melhor. Compare entre modelos com a mesma resposta e escala.",
        risco="RMSE muito maior que o erro-padrão indica dependência de poucas amostras.",
        impacto="Indica a qualidade real de previsão para o avaliando.",
        investigar="Amostras com maior erro de exclusão e alta alavancagem.",
        excel="Resíduo de exclusão: =R2/(1-h). PRESS = soma dos quadrados (SOMAQUAD); RMSE = RAIZ(PRESS/n); MAE = média dos valores absolutos.",
    ),
    "cv": dict(
        nome="Validação cruzada (k dobras)",
        significado="Divide a amostra em k partes; ajusta em k-1 e prevê a que ficou de fora, repetindo.",
        interpretar="R² fora da amostra muito menor que o R² indica sobreajuste.",
        risco="Modelo que só funciona nos próprios dados.",
        impacto="Dá mais confiança (ou menos) na estimativa do avaliando.",
        investigar="Reduza regressoras ou reveja transformações se o desempenho fora da amostra cair muito.",
        excel="Sem função nativa: separe as linhas em grupos, ajuste PROJ.LIN em cada combinação e compare as previsões.",
    ),
    "aic": dict(
        nome="AIC, AICc e BIC",
        significado="Comparam modelos pelo equilíbrio entre ajuste e número de parâmetros.",
        interpretar="Menor é melhor, só entre modelos com a mesma resposta, a mesma escala e as mesmas amostras.",
        risco="Comparar AIC com respostas transformadas de forma diferente (Y e ln Y) não tem sentido.",
        impacto="Ajuda a escolher entre modelos de qualidade parecida.",
        investigar="Diferença menor que 2 entre dois modelos não decide nada sozinha.",
        excel="=n*(LN(2*PI()*SQres/n)+1)+2*p (AIC). BIC: troque 2*p por LN(n)*p. AICc: =AIC+2*p*(p+1)/(n-p-1).",
    ),
    "bp": dict(
        nome="Breusch-Pagan e White (heterocedasticidade)",
        significado="Testam se a variância dos resíduos muda com as regressoras. White inclui quadrados e produtos.",
        interpretar="p-valor baixo indica variância não constante.",
        risco="Erros-padrão e intervalos do MQO ficam errados; o app mostra também os erros robustos HC3.",
        impacto="Pode superestimar a significância das variáveis e a precisão.",
        investigar="Transformação da resposta (ln), variável omitida ou mercados misturados.",
        excel="Regrida os resíduos ao quadrado nas regressoras com PROJ.LIN; LM = n*R². p-valor: =DIST.QUIQUA.CD(LM;k).",
    ),
    "normalidade": dict(
        nome="Normalidade dos resíduos (Shapiro-Wilk, Jarque-Bera, Anderson-Darling)",
        significado="Verificam se os resíduos se comportam como uma distribuição normal.",
        interpretar="p-valor baixo indica afastamento da normalidade. Com amostras pequenas os testes têm pouco poder.",
        risco="Intervalos de confiança e testes t ficam menos confiáveis.",
        impacto="Afeta a precisão declarada da estimativa.",
        investigar="Outliers, assimetria da resposta (teste ln ou Box-Cox) e mistura de mercados.",
        excel="Jarque-Bera: =n/6*(A²+(C-3)²/4), com A e C de momentos populacionais dos resíduos; p: =DIST.QUIQUA.CD(JB;2). "
              "DISTORÇÃO e CURT do Excel usam correção amostral e dão valores um pouco diferentes. "
              "Shapiro-Wilk e Anderson-Darling não têm função nativa; use o valor do app e o gráfico de probabilidade normal (INV.NORMP.N).",
    ),
    "dw": dict(
        nome="Durbin-Watson",
        significado="Mede correlação entre resíduos vizinhos. O app ordena pelos valores ajustados antes (NBR 14653-2, A.2.1.4).",
        interpretar="Perto de 2: sem autocorrelação. Muito abaixo de 2: resíduos vizinhos parecidos.",
        risco="Padrão nos resíduos indica forma funcional errada (falta transformação ou variável).",
        impacto="Erros-padrão subestimados.",
        investigar="Gráfico resíduos x ajustados; teste transformações.",
        excel="Ordene pelos ajustados e use =SOMAXMY2(R3:R31;R2:R30)/SOMAQUAD(R2:R31).",
    ),
    "moran": dict(
        nome="I de Moran dos resíduos (dependência espacial)",
        significado="Verifica se resíduos de imóveis próximos se parecem (vizinhos mais próximos por coordenadas).",
        interpretar="I positivo com p-valor baixo indica que a localização não foi bem captada.",
        risco="Valores sistematicamente altos ou baixos em certas regiões.",
        impacto="Estimativa enviesada conforme a localização do avaliando.",
        investigar="Inclua variável de localização (bairro, distância a polo, valor de referência da região).",
        excel="Matriz de pesos W (vizinhos) e I = (n/S0)·(r'Wr)/(r'r) com MATRIZ.MULT. O p-valor do app vem de permutações.",
    ),
    "boxcox": dict(
        nome="Box-Cox",
        significado="Procura a potência λ da resposta que torna o modelo mais próximo das hipóteses (λ=0 é o ln).",
        interpretar="Se o intervalo de λ inclui 0, o ln é defensável; se inclui 1, a escala original serve.",
        risco="λ exótico dificulta explicar o modelo no laudo.",
        impacto="Afeta linearidade, normalidade e variância dos resíduos.",
        investigar="Prefira transformações interpretáveis (nenhuma, ln, raiz, inversa) próximas do λ ótimo.",
        excel="Crie a coluna transformada para vários λ e maximize a log-verossimilhança com o Solver.",
    ),
    "interacao": dict(
        nome="Interações",
        significado="Variável derivada produto (a × b): o efeito de uma variável depende do nível da outra.",
        interpretar="Coeficiente da interação significativo indica efeitos não aditivos.",
        risco="Sem as variáveis principais no modelo, a interação fica difícil de interpretar (princípio hierárquico).",
        impacto="Pode melhorar o ajuste, mas aumenta a colinearidade.",
        investigar="Justifique a interação pelo mercado e inclua as duas variáveis principais.",
        excel="Crie a coluna =C2*D2 e inclua-a no PROJ.LIN junto com C e D.",
    ),
    "extrapolacao": dict(
        nome="Controle de extrapolação",
        significado="Verifica se as características do avaliando estão dentro do intervalo das amostras.",
        interpretar="Fora do intervalo, a estimativa é extrapolação e a norma limita o grau de fundamentação.",
        risco="O modelo não foi testado naquela faixa; o valor pode ser muito diferente da realidade.",
        impacto="Rebaixa o grau de fundamentação (NBR 14653-2, item de extrapolação).",
        investigar="Amostras mais parecidas com o avaliando ou outro método.",
        excel="Compare cada característica do avaliando com =MÍNIMO(C2:C31) e =MÁXIMO(C2:C31).",
    ),
}


LAYOUT_EXCEL = ("Antes de começar: digite os dados assim. Linha 1 com os títulos; preço (Y) na coluna B, da linha 2 à 31 (B2:B31); "
                "as variáveis explicativas (X) nas colunas C a E (C2:E31). Neste exemplo n = 30 linhas e k = 3 colunas de X; "
                "com os seus dados, troque 31 e a coluna E pelos seus. Resíduos na coluna R. "
                "PROJ.LIN devolve uma tabela: para ver todos os números, selecione uma área de 5 linhas por (k + 1) colunas, digite a fórmula e aperte Ctrl+Shift+Enter "
                "(no Excel 365 basta Enter). Para pegar um número só, use =ÍNDICE(PROJ.LIN(...);linha;coluna). "
                "Passo a passo: ")


def guia() -> dict:
    return {"indicadores": GUIA,
            "layout_excel": LAYOUT_EXCEL.removesuffix("Passo a passo: ").strip(),
            "aviso": "Interpretações gerais de estatística. A decisão sobre o modelo é do engenheiro e precisa de justificativa técnica."}
