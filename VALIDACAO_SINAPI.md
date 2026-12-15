# P01 · SINAPI CAIXA

Em 15/12/2026 foi possível baixar o [ZIP da CAIXA de novembro/2026](https://www.caixa.gov.br/Downloads/sinapi-relatorios-mensais/SINAPI-2026-11-formato-xlsx.zip). O arquivo original não integra o repositório. Confira hash, contagens por aba e matriz das 27 UFs em [evidencias/sinapi-2026-11.json](evidencias/sinapi-2026-11.json).

Para cada um dos regimes SD, CD e SE, foram comparadas 10.757 composições e 5.038 insumos por UF com a leitura independente por openpyxl do mesmo arquivo. Os 57.401 vínculos foram comparados uma única vez na aba Analítico, comum às seis abas de preços. A segunda leitura verifica códigos, descrições, unidades, preços e coeficientes. Não constitui certificação da fonte nem auditoria da adequação técnica. Quatro vínculos apresentam coeficiente zero. São preservados, mas impedem abertura automática do serviço. Não converter custos ausentes em zero. O código da composição em B é obtido por conferência dos dois números da fórmula de hiperlink, sem execução do Excel.

## Reproduzir em ambiente de desenvolvimento

Instalar openpyxl para a conferência externa e Playwright com Chromium para o navegador. Informar o caminho real do arquivo em ZIP.

~~~sh
PYTHONPATH=. python scripts/verificar_caixa.py 2026-11 "$ZIP"
PYTHONPATH=. python tests/e2e/sinapi_v5.py "$ZIP"
~~~

O teste do navegador inicializa em memória o cache da API com o ZIP verificado. Exercita leitura, cache local e composição analítica. Não simula download externo bem-sucedido. O servidor usa URL fixa por competência, não segue redirecionamento externo, mantém um único arquivo em memória por até uma hora e processa uma partição por vez. Não grava histórico em disco efêmero. IndexedDB identifica versões por SHA-256. A consulta local exige UF, competência, regime e tipo idênticos. Revalidação usa ETag. O POST manual não autentica arquivos.

## Resultado financeiro delimitado

Em PE, SD, novembro de 2026, código 104658, o custo publicado é 169,53 por m². Para o quantitativo de ensaio de 2 m², o sintético é 339,06. Expandir sem arredondar auxiliares dá 339,13 exibidos. Truncar a centavos cada parcela imediata com os custos publicados das auxiliares reproduz 169,53 neste exemplo. Essa hipótese não é tratada como regra nacional. O valor publicado permanece separado da decomposição.

## Limitações externas

Consultas a outubro, setembro, agosto, julho e janeiro de 2026, dezembro e junho de 2025 retornaram redirecionamento repetido no ambiente. A repetição de novembro também recebeu HTTP 302. Isso não prova ausência de boletim. Não homologados outros layouts, retificações reais, descoberta automática da última competência ou processamento em produção no Render. A parcela %AS foi conferida por célula em CSD, CCD e CSE e exibida na consulta e nas propostas. Em PE, CSD, 4.241 das 8.550 composições com preço registram participação não nula de preços de SP. Verificar a pertinência local antes de adotar o custo.
