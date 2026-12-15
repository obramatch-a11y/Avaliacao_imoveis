# Catálogo v0.2 • 13/12/2026

Conferência documental restrita às segundas edições fornecidas. Parte 1 e Parte 3 de 27/06/2019, Parte 2 de 03/02/2011. Não foi possível atestar no catálogo oficial a vigência, erratas e emendas posteriores. A Parte 2 cita a Parte 1 de 2001 em algumas remissões. Conferir compatibilidade antes de emitir laudo. Nenhum PDF ou identificador de comprador faz parte do código.

N indica texto conferido na edição indicada. T significa orientação técnica, E diagnóstico estatístico, I critério institucional e C configuração. O escopo automatizado é regressão urbana com intercepto, caso geral. O tratamento específico para amostras homogêneas com modelo nulo (9.2.1.6.1), outros métodos e imóveis rurais fica fora deste painel.

|ID|Edição, item e aplicabilidade|Regra resumida e evidência|Validação e limite|
|---|---|---|---|
|N01|Parte 1:2019, 6.8.1|Arredondamento de resultado e limites de IC ou arbítrio até 1%. Conferir valores antes e depois|Conferência manual. Não autoriza alterar estimativas livremente|
|N02|Parte 1:2019, seção 9 e Parte 2:2011, 10.1|Identificação, dados técnicos e documentais, métodos, justificativa, memória, resultado, data, responsabilidade e demais requisitos do laudo completo|Checklist agrupado com oito grupos, revisão manual. Não certifica atendimento integral|
|N03|Parte 2:2011, 9.2.1, tabela 1, itens 1 e 3|Caracterização e identificação dos comparáveis dependem da abrangência das variáveis, registros, fotos e verificação local|Escolha do engenheiro com evidência. Exercício em audit_mobile.py|
|N04|Parte 2:2011, tabela 1, itens 2, 5 e 6|Na ordem III, II, I. Dados usados ≥ 6, 4 ou 3 vezes (k+1). Maior p bilateral dos regressores ≤ 10%, 20% ou 30%. p global ≤ 1%, 2% ou 5%|tests/test_nbr14653_2.py, fronteiras e rejeição de valores inválidos|
|N05|Parte 2:2011, tabela 1, item 4|III sem extrapolação. II apenas uma variável com variação até 15%. I até 20% individual e conjunta. Conferir também limites físicos|Hipótese legada de até duas vezes o máximo mantida apenas como simulação. Se acima do máximo, item pendente no painel e teto indisponível. Regra de interpretação não confirmada. test_hipotese_superior_exige_revisao|
|N06|Parte 2:2011, 9.2.1.1 e 9.2.1.6, tabela 2|I soma ≥6, todos ≥1. II soma ≥10, itens 2,4,5,6 ≥2 e demais ≥1. III soma ≥16, itens 2,4,5,6 =3 e demais ≥2. III requer adicionalmente laudo completo, análise econômica e elasticidades, endereços e fontes, adoção da tendência central|tests/e2e/pontuacao.cjs, oito cenários. Sem grau definitivo|
|N07|Parte 2:2011, 9.2.3, tabela 5|Amplitude (LS80−LI80)/centro positivo. III até 30%, II até 40%, I até 50%. Acima disso justificar ausência de classificação com diagnóstico do mercado|tests/auditoria/test_press.py e tests/test_nbr14653_2.py. Precisão separada da fundamentação|
|N08|Parte 2:2011, 8.2.1.5|Arbítrio até ±15% condicional a efeitos relevantes omitidos e justificativa. Se insuficiente, não se alcança fundamentação mínima|Simulação, decisão manual. Não confundir com IC|
|N09|Parte 2:2011, A.2 a|Para grupos aplicáveis, mínimo 3 até n=30, 10% de n até 100 e 10 acima de 100. Contagem sobre linhas usadas|tests/test_nbr14653_2.py. Indicadoras, dicotômicas e códigos ordinais. Códigos ajustados pendentes|
|N10|Parte 2:2011, A.5 e A.6|Dicotômicas não admitem interpolação ou extrapolação. Códigos alocados não admitem extrapolação|Testes de categorias, exclusividade e faixa. Critérios completos de construção da escala e A.7 pendentes|
|E01|Statsmodels OLSInfluence|PRESS = soma de (eᵢ/(1−hᵢ))² com posto preservado|test_loo_independente|
|C01|Nível da interface|80, 90, 95 ou 99% para intervalos complementares|test_referencia_fixa|

Parte 3:2019, imóveis rurais e componentes, identificada e segregada. Sua tabela 6 e anexo A exigem trabalho independente. Não atribuir enquadramento rural com a matriz urbana.

## Escopo do incremento V4

Não foram homologados novos limites ABNT. Revalidar as regras anteriores contra exemplares autorizados e edições aplicáveis antes da liberação. Validações de domínio, separação de custos, aceite humano e nota superior a sete são critérios do produto. A associação de padrões CUB por preço precisa de conferência no boletim. A foto registra manifestação e não confirma causa. A análise de FC exige decisão sobre independência, escopo e data. A igualdade textual da data não prova equivalência econômica. Ver PESQUISA_V4.md.
