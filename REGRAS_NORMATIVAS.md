# Catálogo v0.1 • revisão de 13/12/2026

Escopo inicial de imóveis urbanos por comparação direta com regressão. N exige texto e edição verificados. T é recomendação técnica, E diagnóstico complementar, I requisito institucional e C configuração. Nenhum item foi promovido a N nesta revisão. Edições abaixo são referências de trabalho, sem confirmação de vigência, erratas ou cancelamentos.

|ID e classe|Fonte, edição e localização a conferir|Descrição e expressão|Aplicação, evidência, testes e estado|
|---|---|---|---|
|P01 pendente|ABNT NBR 14653-1, referência 2019, seção a confirmar|Documentação e procedimentos, qualitativo|Todo trabalho. Exigir fonte autorizada e revisão humana. Testes normativos pendentes|
|P02 pendente|ABNT NBR 14653-2, referência 2011, tabela 1 conforme implementação antiga|Itens quantitativos 2, 4, 5 e 6. Funções grau_item2, item4_extrapolacao, grau_item5 e grau_item6|Regressão urbana. tests/test_nbr14653_2.py verifica o código, não a vigência dos critérios. Fundamentação final pendente|
|P03 pendente|Mesma parte, tabela 5 a conferir|Amplitude relativa = (LS80 − LI80) / estimativa central positiva|Intervalo finito na escala original. test_referencia_fixa valida aritmética. Faixas e enquadramento pendentes|
|P04 pendente|Mesma parte, 8.2.1.5 a conferir|Faixa legada de 0,85 a 1,15 vezes o centro|Simulação condicional, nunca adoção automática. tests/test_nbr14653_2.py. Aplicabilidade pendente|
|E01 E|Statsmodels 0.15 OLSInfluence|PRESS = soma dos quadrados de eᵢ/(1−hᵢ)|Especificação fixa com posto preservado. test_loo_independente aprovado|
|C01 C|Configuração do modelo v80|IC e IP com t de Student, níveis 80, 90, 95, 99%|test_referencia_fixa aprovado. Escolha de interface independente do enquadramento|

Consultar [SPU, manual 2024](https://www.gov.br/gestao/pt-br/assuntos/patrimonio-da-uniao/avaliacao-de-imoveis-da-uniao/manual-de-avaliacao-de-imoveis-2024-r3-final-1.pdf) e [IBAPE-SP](https://www.ibape-sp.org.br/wp-content/uploads/2025/12/1628619845-1543258003-norma-para-avaliacao-de-imoveis-urbanos-1-1.pdf) dentro dos respectivos escopos. A referência paulista não é regra automática para Pernambuco. Falta conferência institucional específica e do texto autorizado das partes 1 e 2.
