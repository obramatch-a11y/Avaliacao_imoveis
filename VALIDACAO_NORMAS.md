# Validação normativa contra as edições fornecidas (15/12/2026)

Edições recebidas de André e usadas só para conferência (nenhum PDF é versionado; as cópias têm marca de uso exclusivo):
ABNT NBR 14653-1:2019, 14653-2:2011, 14653-3:2019, 15575-1:2021, 5426:1985 e 6120:2019 (esta veio como imagem, sem texto).

## Conferido e correto (sem mudança)
| Onde | Regra | Referência |
|---|---|---|
| app/nbr14653.py | item 2: 6/4/3·(k+1); item 5: 10/20/30 %; item 6: 1/2/5 %; precisão 30/40/50 %; ni (A.2 a) | 14653-2:2011, Tabelas 1, 2 e 5; A.2 a) |
| app/nbr14653.py | extrapolação 15 % (II) / 20 % (I), 0,5× mínimo | Tabela 1, item 4 |
| static/aulas.js | 10 citações de item (6.8.1, 8.2.1.5, 9.2.1.4, 9.2.3, A.2.1.6 etc.) e as regras numéricas | 14653-1:2019 e 14653-2:2011 |
| fatores.py / modelagem | campo de arbítrio ±15 % | 14653-2:2011, 8.2.1.5.1 |

## Divergências encontradas e corrigidas
| Onde | Antes | Texto da norma | Agora |
|---|---|---|---|
| app/fatores.py | saneamento "±30 % da média (NBR 14653-2, 8.2.1.4)" | Anexo B.3: critério estatístico consagrado, retirada um a um pelo mais distante da média, reintrodução admitida | Chauvenet um a um, com reintrodução; faixa ±30 % mantida só como informação, sem citar a norma |
| app/fatores.py e tela | "mínimo da norma = 5 dados" | Tabela 3, item 2: 12 / 5 / 3 | grau do item 2; mínimo 3 (Grau I) |
| app/fatores.py | não avaliava o conjunto de fatores | Tabela 3, item 4: 0,80–1,25 / 0,50–2,00 / 0,40–2,50; nota a (menos de 5 dados → só 0,80–1,25) | grau do item 4 |
| app/fatores.py | não marcava dado não semelhante | B.2.2: cada fator entre 0,50 e 2,00 | marca por linha e aviso |
| app/fatores.py | sem grau de precisão | Tabela 5 também vale para fatores | amplitude do IC de 80 % (t de Student) e grau |

Achado colateral: com dispersão praticamente nula, Chauvenet rejeitava ruído de arredondamento. Corrigido com tolerância relativa (teste dedicado).

## Novo: ABNT NBR 14653-3:2019 (rural), app/nbr14653_3.py
Tabelas 2 a 10, exemplo resolvido do 9.2.3 (0,40 + 1,80 = 2,20 → Grau II, reproduzido em teste), regra dos 15 % do 9.5.2 d),
equações VTI/VTN do 8.4. Ainda sem tela.
Inconsistência do próprio texto, registrada e não resolvida: Tabela 2 admite Grau I com 2(k+1), mas o Anexo A.2 a) pede n ≥ 3(k+1).
A Parte 3 escreve "dobro do limite amostral superior"; isso reforça a leitura 2× adotada para a Parte 2 (o aviso continua lá).

## Não aplicado, de propósito
- NBR 15575-1, Tabela 7 (VUP mínima por sistema): é vida útil de PROJETO de sistemas; não é a vida útil usada em Ross-Heidecke. Fica para a Entrega 4 (diagnóstico).
- NBR 5426 (amostragem por atributos): útil para a vistoria por amostragem do 7.3.5.1 da Parte 2; fica para a Entrega 4.
- NBR 12721 continua faltando (projetos-padrão do CUB e área equivalente).

Evidência: `pytest -q` 445 passed, 24 skipped, 0 failed; `node --test` 71/71.

## ABNT NBR 12721:2006 (versão corrigida 3, 19/01/2021), recebida em 15/12/2026
Conferido e correto: padrões publicados por projeto em `cub_adaptadores.VALIDOS` (R1 BNA, PP-4 BN, R8 BNA, R16 NA,
CAL-8/CSL-8/CSL-16 NA, PIS/RP1Q/GI sem padrão), igual às Tabelas 4 a 9 (teste cruzado em tests/test_nbr12721.py).
Conceito de área equivalente da ajuda `evo_area_rel` coerente com o 5.7.1.

Novo, app/nbr12721.py:
- Tabela 1: áreas real e equivalente e composição de cada projeto-padrão (GI sem área equivalente na norma).
- 5.7.3: faixas dos coeficientes médios; o evolutivo AVISA (não bloqueia) coeficiente fora da faixa, porque o 5.7.2 admite outro valor demonstrado.
- 8.3.5: dez itens fora do CUB; o evolutivo avisa quando a base do custo é o CUB e as parcelas não foram declaradas.
- NBR 14653-2:2011, 8.3.1.1.3: C = [CUB + (OE + OI + (OFe − OFd))/S]·(1+A)(1+F)(1+L). O sinal de OFd foi conferido na
  imagem da página, porque a extração de texto embaralhou a fórmula. Endpoint POST /api/nbr12721/custo-unitario (ainda sem tela).
- Assistente de projeto-padrão (GET /api/nbr12721/projetos): sugere pelo tipo, pavimentos e quartos; o padrão B/N/A
  é escolhido pelos acabamentos (8.2.1), resumidos com palavras próprias a partir da Tabela 2.
Evidência: pytest 455 passed, 24 skipped; node 71/71; e2e tests/e2e/evolutivo_12721.py em 320, 390 e 1366 px sem falhas;
e2e evolutivo_v51.py segue sem falhas.

## 15/12/2026 · Tela do custo a partir do CUB
- Evolutivo ganhou o bloco 'Montar o custo por m² a partir do CUB' (NBR 14653-2, 8.3.1.1.3): calcula, mostra a memória e leva o valor para a benfeitoria escolhida, marcando base CUB, parcelas incluídas (só se alguma parcela foi informada) e anexando a memória à justificativa. Com só o CUB, alerta que os itens do 8.3.5 continuam faltando.
- e2e tests/e2e/evolutivo_cub_formula.py (320/390/1366 px) sem falhas; evolutivo_12721.py e evolutivo_v51.py seguem sem falhas.

## Atualização rural • 15/12/2026

A tela Imóveis rurais está no módulo de custos. Em app/main.py, api_rural chama vti, vtn, grau_item2_regressao e micronumerosidade do módulo preexistente. tests/test_rural_api.py e tests/e2e/rural.py verificam a inversão, parcelas ausentes e a divergência para n=8, k=3. Apenas contagem global. A tela não certifica conformidade, grau global ou categorias. Não houve revalidação da edição normativa neste incremento.

## Regressão dos limites urbanos

Em tests/test_fontes_estaduais.py há verificações independentes dos limites já registrados nesta matriz para três regressores, p-valores, F e amplitude relativa do intervalo de 80%. Trata-se de conferência de implementação. Mantêm-se pendentes a revisão integral das edições e erratas, a avaliação dos itens qualitativos e a revisão técnica do laudo. Na oficina CUB, o subtotal didático exclui a conclusão de valor do imóvel.
