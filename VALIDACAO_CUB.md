# CUB • auditoria em 15/12/2026

## [X] Recorte histórico residencial R8

Consulta aos boletins originais nas páginas indicadas. Leitura das colunas B, N e A, em R$/m². O acabamento é determinado pelo cabeçalho, sem ordenar valores. Transcrição limitada a 12 células. Os PDFs não acompanham o código.

|UF|Competência e fonte|Regime publicado|Página|R8-B|R8-N|R8-A|
|---|---|---|---:|---:|---:|---:|
|PE|[2026-01](https://www.sindusconpe.com.br/cub/download/91/cubSemDeson#page=1)|Sem desoneração|1|1.853,51|2.116,15|2.583,05|
|PE|[2026-04](https://www.sindusconpe.com.br/cub/download/94/cubSemDeson#page=1)|Sem desoneração|1|1.934,61|2.182,65|2.680,02|
|AL|[2026-01](https://sinduscon.fiea.com.br/wp-content/uploads/sites/3/2026/02/RELATORIO-DO-CUB-NORMAL-JAN-26-1.pdf#page=4)|Normal|4|1.728,03|1.957,77|2.487,94|
|AL|[2026-04](https://sinduscon.fiea.com.br/wp-content/uploads/sites/3/2026/02/RELATORIO-DO-CUB-NORMAL-ABR-2026.pdf#page=4)|Normal|4|1.768,50|1.976,57|2.519,61|

Em Custos, abrir a comparação de boletins. A variação percentual é 100 × (valor atual / valor anterior disponível − 1), entre dois períodos explícitos da mesma entidade, UF, projeto e regime. Não corresponde necessariamente a um mês. O registro no evolutivo exige confirmação do escopo. Conferir no original os itens excluídos, incluindo fundações, projetos e elevadores. Não somar elementos já contemplados.

## [~] Cobertura e restrições

A rota GET /api/custos/cub/boletins devolve o arquivo transcrito, com cache local do usuário. Em outras datas, solicita exatamente uma competência ao adaptador CBIC para as UFs suportadas pelo formulário legado. A consulta por competência rejeita ausência de texto, cabeçalho ou regime inconclusivo, datas divergentes, sufixos inferidos, preços conflitantes e deslocamento vertical. Guarda página, hash, data de obtenção e URL do formulário. O leitor só extrai as quatro primeiras páginas e exige confirmação humana. A rota antiga mantém o comportamento da V4, incluindo o aviso de inferência por preços. Os boletins históricos transcritos não têm hash do binário.

PB foi testado com resposta simulada. CE, BA, SP, MG, RJ, PR, RS e as demais UFs ainda carecem de homologação com publicações originais. O acesso HTTPS ao formulário CBIC não foi comprovado em produção. Falhas de leitura não são evidência de ausência do boletim. OCR, histórico completo e importadores alternativos permanecem pendentes. A triagem do autoCUB_API consta em REFERENCIAS_GITHUB.md. Sem dependência ou código incorporado.

## Evidências

Executar python -m pytest -q tests/test_boletins.py tests/test_custos.py. Foram 44 testes aprovados. No ensaio integrado local com Chromium a 320 × 568, 390 × 844 e 1366 × 768, registrado AL R8-N em janeiro de 2026 no projeto local após confirmação, com valor de 1.957,77. O ensaio usou app.main e a estação integrada, sem transbordamento horizontal. Repetir na versão publicada.

## V5.1 · interface de adaptador e status das 27 UFs (15/12/2026)

Contrato em `app/cub_adaptadores.py`: `AdaptadorCUB.buscar(uf, competencia) -> BoletimCUB`. O padrão B/N/A vem do rótulo (sufixo explícito) ou da **coluna do cabeçalho BAIXO/NORMAL/ALTO localizada pela posição (x, y) no PDF**. Nunca pela ordem dos preços. Sem rótulo, o projeto vai para `nao_identificados` e não é usado. Leitores: PDF (`pypdf`), HTML (BeautifulSoup) e XLSX (XML próprio, sem DTD). OCR não foi implementado (se vier, deve rodar no navegador com tesseract.js). Tipos de adaptador: `CBIC` (formulário de cub.org.br), `página` (lê a listagem do Sinduscon e escolhe o PDF pelo nome) e `por modelo` (endereço previsível).

**Testado = existe fixture real reduzida e teste da UF.** Nenhuma UF atende ainda: o ambiente não alcança os sites dos Sinduscons e os PDFs reais não foram recebidos. O leitor foi validado com PDFs sintéticos (reportlab). A estrutura em 3 blocos do boletim do PR foi reproduzida a partir de leitura secundária de um boletim desonerado de nov/2026, só para testar o layout.

|UF|Fonte oficial conhecida|Formato|Adaptador|Testado|Observação|
|---|---|---|---|---|---|
|AC|sem site próprio localizado|pdf|sim (CBIC)|não|CBIC com 2026-03|
|AL|https://sinduscon.fiea.com.br|—|não|não|2 competências do R8 transcritas à mão. Fonte própria legada (WordPress) em cub.py, fora do registro novo|
|AM|a pesquisar|pdf|sim (CBIC)|não||
|AP|a pesquisar|—|não|não||
|BA|https://sinduscon-ba.com.br/cub/|pdf|sim (página)|sim|11 de 11 competências de 2026 lidas pela rede em 15/12/2026; fixture BA.json é o PDF real de nov/2026 (mesmo SHA-256)|
|CE|https://sindusconce.com.br/cub/|pdf em zip|sim (próprio, ZIP)|sim|Fixture real de nov/2026 (tests/fixtures/cub/CE.json). 11 de 11 competências de 2026 lidas em 15/12/2026. Ver seção abaixo|
|DF|a pesquisar|pdf|sim (CBIC)|não||
|ES|a pesquisar|pdf|sim (CBIC)|não||
|GO|https://www.sinduscongoias.com.br/cub-custo-unitario-basico|pdf|sim (próprio, página)|sim|Fixture real de nov/2026 (GO.json). 11 de 11 competências de 2026 lidas; mar/2026 com letras espaçadas no PDF, corrigido. Ver seção abaixo|
|MA|a pesquisar|pdf|sim (CBIC)|não||
|MG|https://sinduscon-mg.org.br/cub/tabela-do-cub/|pdf|sim (próprio, nome previsível)|sim (nov/2026)|Fixture real de nov/2026 (MG.json), PDF anexado pelo André. O download automático dá 403 na origem: o adaptador não foi testado em rede. Ver seção abaixo|
|MS|https://sindusconms.com.br/cub/|pdf (1 página)|sim (`totais_ms`, coluna pela posição)|sim (nov/2026)|R8-N conferido com o destaque e com a composição|
|MT|a pesquisar|pdf|sim (CBIC)|não||
|PA|a pesquisar|pdf|sim (CBIC)|não||
|PB|a pesquisar|pdf|sim (CBIC)|não|O CUB da Paraíba é divulgado pelo Sinduscon-JP (João Pessoa). Conferir o nome da entidade no PDF antes de usar o adaptador|
|PE|https://www.sindusconpe.com.br/cub|pdf|sim (próprio, id sequencial)|sim|Fixtures reais de abr/2026 (PE.json) e nov/2026 (PE-2026-11.json). 11 de 11 competências de 2026 lidas em 15/12/2026. Ver seção abaixo|
|PI|https://sindusconpi.com.br (não publica o CUB)|pdf|sim (CBIC)|não|CBIC com 2026-09|
|PR|https://sindusconpr.com.br/economia/cub-pr/|pdf|sim (página + fragmentos por mês)|sim|11 de 11 competências de 2026 lidas pela rede em 15/12/2026; fixture PR.json é o PDF real de out/2026 (mesmo SHA-256)|
|RJ|a pesquisar|pdf|sim (CBIC)|não||
|RN|https://sindusconrn.com.br/indices (remete à CBIC)|pdf|sim (CBIC)|não|CBIC com 2026-08|
|RO|a pesquisar|pdf|sim (CBIC)|não||
|RR|a pesquisar|pdf|sim (CBIC)|não||
|RS|https://sinduscon-rs.com.br/produtos/pesquisas-e-indices/cub-rs|pdf (4 páginas)|sim (`totais_rs`)|sim (nov/2026)|19 projetos conferidos com a composição da página 2|
|SC|a pesquisar|pdf|sim (CBIC)|não||
|SE|https://sinduscon-se.com.br/cub|pdf (1 página)|sim (adaptador `totais_se`)|sim (layout de 11/2026)||
|SP|https://sindusconsp.com.br/servicos/cub/|pdf (Boletim Econômico)|sim (próprio, página de download)|sim|Fixture real de nov/2026 (tests/fixtures/cub/SP.json). 11 de 11 competências de 2026 lidas e conferidas com a série oficial. Ver seção abaixo|
|TO|https://sinduscon-to.org.br/cub|—|não|não|Página oficial só mostra registro demonstrativo (12/2026). CBIC não lista TO|

Prioridade seguinte: Nordeste (PB, CE, RN, BA, SE, PI, MA) e depois SP, RJ, MG, DF, com um PDF real sem desoneração de cada UF para a fixture. Não foram encontradas páginas oficiais dos Sinduscons de RN, SE, PI e MA nas buscas, só notícias e agregadores.

Mudança de comportamento: a rota antiga deixou de deduzir o padrão pelo preço. `padroes_inferidos` é sempre vazio e há `nao_identificados` e `avisos`.

## Atualização da Entrega 1 em 15/12/2026

A matriz anterior representa a etapa anterior aos testes reais. Conferência de R8 em R$/m² por pdftotext -layout, independente da extração de coordenadas com pypdf.

| UF | competência | página | baixo | normal | alto |
|---|---|---|---:|---:|---:|
| AL | 04/2026 | 4 | 1768,50 | 1976,57 | 2519,61 |
| PE | 04/2026 | 1 | 1934,61 | 2182,65 | 2680,02 |
| PB (João Pessoa) | 10/2026 | 1 | 1515,52 | 1727,12 | 2116,83 |
| DF | 10/2026 | 1 | 2179,61 | 2416,66 | 2906,29 |
| PR | 10/2026 | 1 | 2334,17 | 2745,40 | 3332,71 |
| BA | 11/2026 | 1 | 2017,21 | 2258,33 | 2681,87 |

Cada JSON de tests/fixtures/cub contém URL, SHA-256 e trechos posicionados. Baixe os originais como AL.pdf etc. Para repetir em ambos os formatos execute
`CUB_ORIGINAIS=/caminho python -m pytest tests/test_cub_reais.py`.
Os 18 preços coincidiram nos recortes e nos originais. Em AL o texto veio fragmentado e a coluna normal deslocada verticalmente. Conferência limitada ao R8. Não certifica regime tributário, demais projetos, atualizador ou outras competências.

- CUB: adaptador MG por modelo (pasta = mês seguinte; março tentado com e sem cedilha) e SP pela página oficial. **Ambos sem fixture real**: padrão visto só por pesquisa; marcados como não testados com PDF real.
- SINAPI: o catálogo passa a ler o índice SharePoint da CAIXA (`API_DOWNLOADS`) com retentativa. Uma única consulta real autorizada devolveu **302 sem corpo**; não foi repetida. Testado só com respostas simuladas.
- P03: `scripts/pncp_coleta_orcamentos.py` filtra descrições humanas (descarta cópia literal, código inexistente, curta, duplicada). A coleta em rede ficou para quem rodar.
- CE, RN, PI, MA, SE: sem fonte oficial em arquivo achada; dependem de PDF enviado pelo Sinduscon.

## 15/12/2026 · CE pela fonte oficial (PR #4)
- Sinduscon-CE publica cada competência num ZIP na página https://sindusconce.com.br/cub/ (2024 a nov/2026 listados em 15/12/2026, nomes irregulares). Novo `AdaptadorCE`: escolhe o ZIP pelo nome, abre na memória, usa o PDF da tabela normal e confere a competência dentro do PDF. SHA-256 guardado é o do ZIP baixado.
- Substitui o adaptador CBIC do CE (tabelas da CBIC exigem login).
- Pendente: baixar um ZIP real (o ambiente bloqueia o host) para virar fixture e confirmar o conteúdo interno. A página tem erros conhecidos (2023 aponta para arquivos de 2022); a conferência interna da competência barra isso.
- SP: há uma página de arquivos por ano (/downloads/2026-cub/), mas a lista não veio na leitura; o adaptador segue na /servicos/cub/.
- MG: o PDF de maio/2024 confirma o padrão de pasta e nome e usa o mesmo leiaute do PR. O site de MG bloqueia leitura automática (robots), então 2026 não foi conferido.

## 15/12/2026 · RN, PI, MA e SE
- Conclusão da busca: esses quatro estados já são cobertos pelo `AdaptadorCBIC` (cub.org.br/cub-m2-estadual/UF/), que devolve o PDF do próprio Sinduscon. O Sinduscon-RN orienta buscar relatórios anteriores em www.cub.org.br; agregadores citam cub.org.br como fonte da tabela completa do MA. A área "Restrito" é o Hub de Dados da CBIC (cbic.org.br), outro site.
- Sinduscon-RN publica só notícias com o valor do R8-N, sem PDF.
- SE: página oficial de downloads registrada em `FONTES_OFICIAIS`; não respondeu à leitura.
- PI: nenhuma página oficial encontrada.
- Pendente para os quatro: uma consulta real ao cub.org.br (o ambiente não chegou ao site) para gravar fixture com SHA-256.

## 15/12/2026 · CE e SP lidos nas fontes oficiais (rede liberada pelo André)

Sinduscon-CE e Sinduscon-SP passaram a responder na sessão. Baixados e lidos pelo adaptador de cada UF, sem edição manual. Os PDFs não acompanham o código; as fixtures guardam só fragmentos ou linhas de texto, o SHA-256 do original e a conferência.

**CE.** O ZIP de cada mês traz até 4 PDFs e um `.html` disfarçado. Em nov/2026 havia duas `Tabela-CUB-m2-variacao-percentual`: a de nome `(1)` era a **desonerada** e o nome não dizia isso. O adaptador escolhia pelo nome e falhava. Agora decide pelo texto do PDF (descarta o que traz "Desonerados" sem "sem desoneração"; só aceita exatamente uma tabela). Resultado: **11 de 11 competências de 2026** (jan a nov), 19 projetos cada, com baixo < normal < alto em todas. R-8 nov/2026: B 2.225,49, N 2.490,79, A 2.966,57, igual ao `pdftotext -layout`. A variação de nov sobre out calculada (−0,385 %) bate com os −0,39 % impressos. O R-8 Alto fica na linha do PP-4: só a coluna decide. Hash do ZIP e do PDF na fixture.

**SP.** O Sinduscon-SP publica o *Boletim Econômico* mensal numa página de download por competência e regime (`/download/boletim-economico-{mês}-{ano}-sem-desoneracao/`), com link tokenizado. O PDF **não traz coordenadas** utilizáveis no `pypdf` (posição 0,0 na maioria dos fragmentos), então a leitura por coordenadas falhava. Novo `ler_layout`: lê o texto em modo `layout` e associa cada valor ao cabeçalho de coluna mais próximo, com as mesmas salvaguardas (nunca pela ordem dos preços; conflito retira o projeto). Só é usado para o que a leitura por coordenadas não resolveu e gera aviso de conferência humana. Resultado: **11 de 11 competências de 2026**, 19 projetos. R-8 nov/2026: B 1.958,81, N 2.247,41, A 2.638,16.

**Conferência independente do SP.** O R8-N de jan a nov/2026 lido do PDF de cada mês é idêntico, centavo a centavo, ao "Global" da série histórica oficial `Cub-Serie-Historica-Novembro-26.xlsx` do próprio Sinduscon-SP (11 de 11).

**Regime do SP, limite.** O PDF "sem desoneração" **não declara o regime no texto**; o desonerado traz "(desonerado)" no título e encargos de 160,31 % (contra 176,74 %). O regime é provado pela página de origem, pela ausência do marcador e pelo casamento com a série. Isso fica registrado em `avisos` do boletim. Se o Sinduscon-SP mudar o nome da página, o adaptador falha em vez de adivinhar.

**Ainda sem acesso nesta sessão:** cub.org.br (CBIC), Sinduscon-MG e Sinduscon-PE (www). RN, PI, MA e SE, que dependem do cub.org.br, seguem sem fixture real.

## 15/12/2026 · PE lido nas fontes oficiais

`https://www.sindusconpe.com.br/cub/download/<id>/cubSemDeson`: id sequencial, dez/2025 = 90, jan/2026 = 91, …, nov/2026 = 101 (conferido pela competência impressa em cada PDF, 12 arquivos). O adaptador `AdaptadorPE` usa o id só como pista e recusa o arquivo se a competência impressa for outra. **11 de 11 competências de 2026**, 19 projetos cada, baixo < normal < alto no R-8 em todas. Jan e abr batem com as transcrições antigas (1.853,51 / 2.116,15 / 2.583,05 e 1.934,61 / 2.182,65 / 2.680,02). Nov/2026 conferido com `pdftotext -layout`: R-8 B 1.992,13, N 2.264,50, A 2.778,31 (emissão 09/12/2026). Ago e set repetem o R8-B (1.979,73): é o que o PDF imprime, não erro de leitura.

**Regime do PE, limite.** O PDF não declara o regime no texto; o regime vem do próprio endereço (`cubSemDeson`) e da ausência de marcador de desoneração.

## MG: PDF recebido (15/12/2026)
O servidor do Sinduscon-MG devolve 403 ao ambiente da sessão, então o André baixou `tabela_cub_novembro_2026.pdf` no navegador e anexou. Lido pelo leitor atual: **19 projetos**, sem nenhum não identificado. R-8: B 2.265,94, N 2.575,15, A 3.161,06, igual ao `pdftotext -layout` e ao Buscador SINAPI. Emissão 07/12/2026. O R-8 Alto fica na linha do PP-4 Normal; R-16 sem Baixo e PP-4 sem Alto (não existem). O PDF não declara o regime no texto, como em SP e PE. Hash e conferência em `tests/fixtures/cub/MG.json`.

**Limite:** o adaptador `AdaptadorMG` (endereço `wp-content/uploads/AAAA/MM/tabela_cub_<mês>_AAAA.pdf`) bate com o endereço real, mas o download automático não foi testado em rede por causa do 403. A leitura do arquivo está validada; a busca automática, não.

## 15/12/2026 · GO lido nas fontes oficiais
`AdaptadorGO`: a página oficial lista `cub-{mês}-{ano}.pdf` (só a tabela normal). O PDF não escreve "Sinduscon-GO" nem o regime; a entidade é conferida pelo rodapé `sinduscongoias.com.br`. **11 de 11 competências de 2026**, R-8 com baixo < normal < alto. Nov/2026: R-8 B 1.942,50, N 2.251,11, A 2.718,76 (R8-N igual ao Buscador SINAPI e ao `pdftotext -layout`).

**Falha encontrada e corrigida no leitor.** Neste PDF o rótulo "CAL - 8" vem em fragmentos separados; a leitura por coordenadas perdia os 6 comerciais **sem avisar**, porque nenhum rótulo comercial era reconhecido. Agora, toda família citada no texto do documento e ausente da leitura aciona o leitor por layout (ancorado no cabeçalho da coluna) e, se ele também não achar, a família entra em `nao_identificados`. Nov/2026 passou de 13 para 19 projetos. Em **mar/2026** o PDF tem letras espaçadas ("CA  L - 8", "PADRÃO A  L TO") e o layout também não resolve: ficam os 13 projetos e os comerciais aparecem como não identificados, sem valor inventado.

## 15/12/2026 · BA e PR lidos pela rede
**BA** (`sinduscon-ba.com.br`): a página lista cada mês com nomes irregulares (`CUB-Out-2026-1.pdf`, `CUB-Marco-2026.pdf`, `CUB-Maio-2026-3.pdf`, `CUB-Setembro-2026.pdf`). `casa_ba` aceita mês abreviado ou por extenso e o sufixo numérico do WordPress; desonerado e composição seguem excluídos. **11 de 11 competências de 2026**, 19 projetos cada. Nov/2026 R-8: 2.017,21 / 2.258,33 / 2.681,87 (R8-N igual ao Buscador SINAPI). A fixture BA.json já existente tem o mesmo SHA-256 do PDF baixado agora.

**PR** (`sindusconpr.com.br`): a antiga `tabela-completa-370-p` redireciona para `/economia/cub-pr/`, que só mostra o mês mais recente; os demais vêm de fragmentos `/cubpr/<id>/?ajax=true` sem relação entre id e mês. `AdaptadorPR` procura na página e depois nos fragmentos (no máximo 30). Jan a jun/2026 têm outro nome (`f280-abril-2026-sem-desoneracao.pdf`). **11 de 11 competências de 2026**, 19 projetos cada; out/2026 bate com a fixture PR.json (mesmo SHA-256).

**Com BA e PR, 6 UFs leem pela rede com conferência (CE, SP, PE, GO, BA, PR) e MG pelo PDF anexado.** PB (`sindusconjp.com.br`) e DF (`sinduscondf.org.br`) já têm fixture real; falta só liberar os hosts para testar o adaptador em rede.

## 15/12/2026 · Letras espaçadas (GO mar/2026) e regressão das 6 UFs
O layout do PDF de mar/2026 do Sinduscon-GO sai como "PADRÃO A  L TO" e "CA  L - 8". O leitor por layout junta só as palavras conhecidas (BAIXO, NORMAL, ALTO, PADRÃO, CAL, CSL, PIS, RP1Q) preservando o comprimento da linha, e o rótulo aceita até 4 espaços antes do hífen. Mar/2026 passou de 13 para 19 projetos, iguais ao `pdftotext -layout` (CAL-8 N 2.435,84 / A 2.614,02).

Regressão em rede depois da mudança: **CE, SP, PE, GO, BA e PR, jan a nov/2026: 66 de 66 boletins com 19 projetos**, R-8 com baixo < normal < alto em todos e nenhum projeto não identificado.

## Índices estaduais e consulta em 15/12/2026

A consulta por competência usa o registro de adaptadores antes de consultar a CBIC. A consulta mais recente de PB, DF, RJ, ES, AP, AL, RO e SE procura o índice local. A data impressa deve coincidir com a consulta. Conferência feita em sete PDFs baixados das páginas oficiais, uma competência por UF. Os 19 rótulos foram recuperados em cada exemplo. A conferência independente de preço nesta rodada se concentrou no R8-N. Não há homologação de toda a série.

|UF|Competência|R8-N, R$/m²|Página|Início do SHA-256|
|---|---|---:|---:|---|
|AL|2026-11|2.043,76|4|c9681aa22c69|
|AP|2026-10|2.857,54|1|6dabd44c1091|
|DF|2026-10|2.416,66|1|af58851e97d2|
|ES|2026-11|2.856,83|1|cfd2175acc91|
|PB|2026-10|1.727,12|1|74eaec3043c5|
|RJ|2026-11|2.484,44|1|74c4750efb62|
|RO|2026-11|2.443,94|1|fad893c4c40f|

Em RO o R8-B supera o R8-N. Preservar o cabeçalho de cada coluna. No ES a origem é a página institucional e o PDF tem totais horizontais. Uma nova consulta ao ES devolveu HTTP 503. Em PB o link nomeado setembro aponta para o boletim de outubro. Em AL os rótulos comerciais aparecem em linhas deslocadas.

MG e SE retornaram HTTP 403 nesta rede. MA e a página da CBIC para RN retornaram HTTP 503. Não declarar coleta automática validada nesses casos. A alternativa de envio de PDF exige texto, competência, identificação institucional e regime explícitos. A prévia identifica autoria não autenticada e não altera o cache oficial.

## Arquivo histórico de contingência · 15/12/2026 (em branch, não publicado)

`app/cub_arquivo.json`: nov/2026 de BA, CE, GO, PE, PR e SP, 19 projetos cada, lidos nesta data pelos adaptadores nas fontes oficiais (URL, SHA-256 e data em cada item). Usado só quando a fonte falha e não há cache, sempre com `arquivo_historico` e `desatualizado`, e sem trocar competência. AL, AP, DF, ES, PB, RJ, RO e SE não foram relidos (rede da sessão não libera os hosts). MG não entrou: o endereço previsto não entregou o boletim e o PDF anexado antes não está no repositório. Não houve coleta nova nas demais UFs.

## Cobertura do arquivo histórico · 16/12/2026

22 de 27 UFs, 24 boletins, 19 projetos cada. Diretos no Sinduscon: AP, BA, CE, DF, ES, GO, PB, PE, PR, RJ, RO, SP (R8-N de AP, DF, ES, PB, RJ e RO igual às referências da missão). Pelo portal da CBIC (http): AC (mar/2026), AM, DF, MA, MG (out), MT, PA, PB, PI (set), RN (ago), RR, SC. Competências antigas são a última publicada no portal quando consultado.

Sem leitura: AL e SE (403 no site do Sinduscon; CBIC sem relatório), MS, RS e TO (fora do portal da CBIC e sem adaptador). A consulta https ao cub.org.br foi interrompida nesta sessão; por competência, o arquivo serve de reserva.

## 16/12/2026 · SE e AL
- SE: o site recusava o User-Agent genérico (403) e aceita um identificado. Leitura direta de 2026-11: 19 projetos, soma das parcelas igual ao total em todas as colunas; R8-N 2.105,07. O bloco Baixo não tem título no PDF e é aceito só com PP-4 e PIS.
- AL: página atrás de desafio de navegador (Cloudflare). Não contornado; sem leitura.

## 16/12/2026 · RS, MS, MG, TO e AL
- RS: leitura direta de nov/2026, R8-N 2.985,45. Cada projeto da tabela é conferido com a composição da página 2 (materiais + mão de obra + despesas + equipamentos = custo).
- MS: leitura direta de nov/2026, R8-N 1.882,98. Links publicados em http no mesmo host são lidos em https; o ano vem da pasta de upload (boletim de novembro publicado em dezembro).
- MG: leitura direta de nov/2026, R8-N 2.575,15 (igual ao valor de referência da missão).
- TO: o site oficial novo exibe só "registro demonstrativo". Nenhum valor foi usado.
- AL: o site passou a exigir verificação de navegador (Cloudflare) para página e PDFs. Em 15/12 a leitura funcionou (nov/2026, R8-N 2.043,76, SHA `c9681aa22c69`), mas o PDF não foi guardado. Uma ponte em São Paulo para AL foi bloqueada pela verificação de permissões da sessão e depende de autorização do responsável.
- Agregadores (Estimei, Buscador SINAPI, MySide etc.) não são usados como fonte.
