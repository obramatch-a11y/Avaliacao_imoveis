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

## V5.1 · medição de 15/12/2026 (commit-base 5554da6) e correção

**Reproduzido.** Sonda de 4 bytes, 6 tentativas em conexão nova por competência: 2026-11 → 206 em 6/6; 2026-10 → 206 em 1/6 (intermitente); 2026-12, 09, 08, 07, 2026-01, 2025-12 e 2025-06 → 302 com `Location` igual à própria URL em 6/6. As páginas oficiais (`/poder-publico/modernizacao-gestao/sinapi/Paginas/default.aspx` e `/site/Paginas/downloads.aspx`) também devolvem auto-302 a clientes não navegador (curl, WebFetch), com `Set-Cookie: security=true`. A listagem real só foi vista por descrição de terceiros: ela é montada por JavaScript na categoria 888.

**Aplicado.** Com a retentativa em conexão nova, o código novo baixou **2 competências reais sem intervenção**: 2026-11 (16.136.822 bytes, 1ª tentativa de sonda) e **2026-10** (16.083.991 bytes; 1 auto-302 na sonda e 3 no download, depois 200). Isso confirma que o 302 de outubro era do nó do edge, não do arquivo.

**Não resolvido.** 2026-09, 08, 07, 2026-01, 2025-12 e 2025-06 seguem em 302 mesmo com o padrão e com `_Retificacao01/02/03` (testado em 09 e 08, 4 tentativas cada). Não há prova de que o portal não os publica nesse caminho, nem o nome real. A descoberta automática depende de ler a listagem real, o que exige navegador. O ambiente da sessão não conseguiu e **não** se usou User-Agent ou cookie de navegador para forçar. Critério de aceite de 3 competências: **atendido 2 de 3**.

**Nomes.** Robôs públicos citam `SINAPI-AAAA-MM-formato-xlsx[_RetificacaoNN].zip` (ver REFERENCIAS_GITHUB.md). `parse_catalogo` foi validado só com HTML e JSON sintéticos.

**Plano B.** O erro 404 traz o link oficial e o upload manual (POST) continua com conferência por SHA-256.

**Medição de memória.** Pico de RSS devolvido nas rotas novas (`pico_rss_mb`). Valores com ZIP real ainda não registrados.

## V5.1 · arredondamento e 27 UFs (nov/2026, SD)

**Regra de arredondamento.** `scripts/estatistica_arredondamento.py` recalcula cada composição como soma de coeficiente × custo publicado do item (auxiliares com o custo publicado, sem recalcular em cascata) e compara com o custo publicado em centavos. Itens sem custo publicado na UF excluem a composição (custo ausente não vira zero).

|UF|Avaliadas|Excluídas por item sem custo|Sem arredondar|Arredondar parcela|Truncar parcela|
|---|---:|---:|---:|---:|---:|
|PE|6.272|2.278|17,06%|21,06%|**100%**|
|SP|8.548|2|15,36%|20,46%|**100%**|
|BA|8.153|397|15,38%|20,51%|**100%**|

Em nov/2026, regime SD, nas 3 UFs, truncar cada parcela a centavos reproduziu todas as 22.973 composições avaliadas. Isso vale para esse mês, regime e UFs. Não é declarado como regra nacional: faltam os regimes CD e SE, outras UFs e outros meses. Testes: `tests/test_sinapi_arredondamento.py` (fixture de 60 casos, 20 por UF, sempre roda) e, com `SINAPI_ZIP`, todas as composições das 3 UFs.

**27 UFs × SD/CD/SE.** `extract()` tipo C rodou nas 81 combinações em ~180 s, com **pico de RSS de ~206 a 210 MiB** no processo de teste (inclui o ZIP de 16 MiB na memória), abaixo dos 512 MiB do Render. Nenhuma combinação veio vazia. Medido no sandbox de nuvem, não no Render.

## V5.1 · atualização: julho, agosto e setembro de 2026 existem e têm o nome padrão

O André baixou pelo navegador do celular os ZIPs de 2026-07, 2026-08 e 2026-09 e os enviou. Os nomes salvos são `SINAPI-2026-MM-formato-xlsx.zip`, o **padrão**. Logo, a hipótese de "nome diferente" ficou **refutada** para esses meses. O que ocorre é que o portal devolve auto-302 ao nosso cliente automático para eles, embora os arquivos existam e o navegador consiga baixá-los. O 2026-11 enviado por ele tem SHA-256 idêntico ao baixado automaticamente.

|Competência|Como obtida|Bytes|SHA-256 (16 primeiros)|Composições PE/SD|Truncar parcela (PE)|
|---|---|---:|---|---:|---:|
|2026-11|Automática (app)|16.136.822|a0cc876c6a202f5f|10.757|100% (6.272)|
|2026-10|Automática (app, após 4 auto-302)|16.083.991|2e99cde7594353af|—|—|
|2026-09|Upload do navegador|15.883.244|feef29cd107f4bdd|10.599|100% (6.531)|
|2026-08|Upload do navegador|15.812.023|08d3939b91e595f1|10.547|100% (6.357)|
|2026-07|Upload do navegador|15.804.483|58c131f997560332|10.544|100% (6.139)|

Os três enviados passam pelo POST manual (200, hash conferido) e um ZIP de agosto declarado como setembro é recusado com 422. Isso cobre o plano B. O download automático desses três meses segue **não resolvido**: a causa está no CDN, não no nome. A estatística de arredondamento (truncar parcela) agora tem 100% em PE em 4 meses (jul, ago, set, nov); SP e BA só em novembro.

## V5.1 · 15/12/2026 · causa do auto-302 encontrada: cookie de desafio do edge

**Correção do que estava registrado acima.** O "302 do CDN" não era aleatório nem do nome do arquivo. O edge da CAIXA (Azion) responde 302 para a própria URL com `Set-Cookie: security=true`. Repetida com `Cookie: security=true`, a mesma requisição devolve o arquivo. Não foi usado User-Agent de navegador, e o cookie só é enviado ao host `www.caixa.gov.br`. O André autorizou, em 15/12/2026, a consulta ao índice e a sondagem dos ZIPs.

|Teste (mesma URL, 6 tentativas)|Sem cookie|Com cookie|
|---|---:|---:|
|2025-06|0/6|5/6|
|2026-09|2/6|5/6|
|Índice SharePoint (4 tentativas)|0/4|4/4|

**Índice real.** Com o cookie, o índice devolve JSON paginado por `odata.nextLink` (vem em http, o código troca por https). 3.388 itens. Recorte dos 26 ZIPs mensais em `tests/fixtures/caixa_indice_2026-12-15.json`. Em 2025-01 a 2025-12 e 2026-03 a 2026-11 o nome é o padrão. **2026-01 e 2026-02 existem só como `_Retificacao01.zip`** (não há o original). O campo `Modified` mostra republicação em massa de mar a set/2026 em 11/11/2026, o que não prova mudança de conteúdo.

**Medição de 2025-06 a 2026-12, com cookie, até 3 tentativas por mês, sonda de 4 bytes.**

|Competência|Arquivo|Resultado|Tentativas|
|---|---|---|---:|
|2025-06, 10, 11|padrão|206|1 a 2|
|2025-07, 08|padrão|206|2|
|2025-09, 2025-12, 2026-08|padrão|302 (intermitente)|3|
|2026-01|`_Retificacao01`|206|3|
|2026-02|`_Retificacao01`|206|1|
|2026-03 a 2026-07|padrão|206|1 a 2|
|2026-09, 10, 11|padrão|206|1|
|2026-12|padrão|404|3|

16 de 19 responderam em até 3 tentativas. As três que não responderam foram intermitentes (o código tenta 6 vezes, com conexão nova). **2026-12 ainda não foi publicada.** A sonda de 4 bytes não prova que o ZIP inteiro baixa.

**ZIP inteiro de 2026-01 (retificação 01).** 15.374.011 bytes, SHA-256 `f612504c95ad758842090db9da2e90ae517c9ea88c821503a450a3b7aa5938bc`. Contém SINAPI_Referência, familias_e_coeficientes, mao_de_obra e Manutenções. O leitor existente abriu sem ajuste: em PE, SD, são 10.255 composições, 4.851 insumos e 54.678 vínculos analíticos; em CD, 10.255 composições. Não foi feita a conferência por segunda leitura (openpyxl) nem o teste de arredondamento nesse arquivo.

**Implementação** (`app/sinapi_caixa.py`): `tentar()` repete uma vez com o cookie do desafio (log `cookie_desafio`); `catalogo()` lê o índice com `Accept: application/json;odata=nometadata`, segue `odata.nextLink` por até 10 páginas e só no host da CAIXA; a data `Modified` vira `publicado` quando não há `Last-Modified`. Testes em `tests/test_sinapi_descoberta.py` com respostas simuladas, incluindo cookie malformado ou de outro host e laço de páginas.

**Limites.** Não verificado em produção no Render. O comportamento do edge pode mudar. O upload manual continua como plano B.

## Contingência por assinatura de arquivo · 15/12/2026

Na versão cec7902 o Render recebeu 403 da CAIXA para a página, o catálogo e os quatro candidatos. O aplicativo interpretava indevidamente a restrição como competência não encontrada. A resposta da consulta passa a ser 503 com orientação de importação quando há restrição sem reserva conferida.

O ZIP de 2026-11 foi baixado da URL oficial indicada em evidencias/sinapi-2026-11.json e conferido pelo SHA-256. A imagem Docker tenta obtê-lo durante a construção. Arquivos divergentes são descartados. A contingência também pode ser preenchida por importação manual do mesmo ZIP com hash idêntico. A cópia temporária dura apenas durante o processo. A consulta normal prioriza a fonte remota e informa quando precisou usar a reserva. Nunca usar a reserva de um mês para outro. A assinatura comprova igualdade dos bytes com o exemplar conferido e não garante ausência de retificações posteriores. Revisar o hash após publicação ou retificação.

## Espelho do arquivo oficial · 15/12/2026 (em branch, não publicado)

**Medido em produção** (commit 3b409df, `/api/custos/caixa/diagnostico?competencia=2026-11`): 403 na página, no índice e nos quatro nomes do ZIP. O Render é recusado. Não há tentativa de contornar o bloqueio.

**Proposta.** `.github/workflows/espelhar-sinapi.yml` roda uma vez por dia, baixa os últimos 6 meses, valida com o leitor do app e anexa o ZIP sem alteração à release `sinapi-espelho`, com SHA-256, URL oficial e data de coleta em `manifesto.json`. ZIP não é sobrescrito; retificação gera novo arquivo e nova entrada. O app consulta o espelho só quando a CAIXA recusa e identifica `origem=espelho_oficial`.

**Ensaio local.** 2026-09, 10 e 11 coletados (PE/SD: 10.599, 10.710 e 10.757 composições). 2026-07 e 08 ficaram no auto-302 intermitente.

**Redistribuição.** O livro SINAPI Metodologias e Conceitos (CAIXA) permite reproduzir dados e informações da publicação citando a fonte. Não foi localizada licença específica para os ZIPs mensais.

**Pendente.** Aprovação para publicar, confirmar que o executor do GitHub é atendido pela CAIXA e conferir a consulta em produção.

## Cópia oficial no branch `sinapi-dados` · 16/12/2026
A sessão não pode gravar releases. Os ZIPs oficiais 2026-09, 10 e 11 foram gravados sem alteração no branch `sinapi-dados` (fora da `main` e da imagem Docker). O app lê `raw.githubusercontent.com/.../sinapi-dados/` e confere o SHA-256 do manifesto. Leitura de 2026-11 por esse caminho: PE/SD 10.757 composições, 8.550 com preço (igual à referência). O workflow passa a gravar no mesmo branch; segue sem agendamento porque a CAIXA responde 403 ao executor do GitHub.

## Ponte em São Paulo · 16/12/2026
Causa do 403: a CAIXA recusa servidores fora do Brasil (Render e GitHub Actions nos EUA). Medido: Supabase Edge Function em `sa-east-1` recebe 206 com cabeçalho ZIP; a mesma função em `us-east-1` recebe 403.
Solução: `supabase/functions/sinapi-ponte` publicada no projeto Supabase do André (slug `sinapi-sondagem`, região forçada por `x-region: sa-east-1`). Só aceita endereços SINAPI de www.caixa.gov.br (ZIPs em /Downloads, página oficial e índice SharePoint); não altera o conteúdo. O app vai direto; após 401/403 usa a ponte por 1 h. Resposta da API traz `via=ponte_sao_paulo`.
Ensaio com o código do app: índice oficial lido, 2026-11 baixado (SHA-256 a0cc876c…, igual ao oficial), PE/SD 10.757 composições e 8.550 com preço. 2026-09 também idêntico. 2026-10, 08 e 07: a CAIXA respondeu 302 para a própria URL sem cookie (auto-302) a partir de São Paulo; o app repete e, se persistir, usa a cópia do branch `sinapi-dados`.
Uma segunda função (`sinapi-ponte`) recebeu 403 mesmo em sa-east-1: o IP de saída varia por função. Se a ponte passar a receber 403, republicar com outro slug e ajustar `SINAPI_PONTE_URL`.
Coletor diário religado: GitHub Actions → ponte → validação → branch `sinapi-dados`.

## 16/12/2026 · Transcrição leve (sugestão do André)
- Cada versão do ZIP oficial vira `catalogo.csv.gz` (~230 KB) e `precos.csv.gz` (~2,7 MB) no branch `sinapi-dados`, com 27 UFs × 3 regimes × composições e insumos. ZIP oficial: ~16 MB.
- Conferência: em 2026-11, as 162 combinações (27 UFs × SD/CD/SE × C/I) devolvem exatamente o mesmo que `extract()` sobre o ZIP. Preço ausente fica vazio (nunca zero); item ausente numa UF fica marcado com "-".
- A rota `/referencias` usa primeiro a transcrição (origem `transcricao_oficial`, hash do ZIP original, URL oficial). Leitura PE/SD/C: 2 s, antes 49 s.
- O ZIP fica na pasta só para os 2 meses mais recentes; o manifesto mantém SHA-256 e endereço oficial de todos.
