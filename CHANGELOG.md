# 27/12/2026 • Geral: caminho único, telas curtas e carga mais rápida
- Menu com o caminho principal à vista (Dados, Modelo, Entrega). Mais análises e Custos ficam recolhidos e abrem sozinhos quando a tela atual está neles.
- Botão da próxima etapa no alto de todas as telas (`static/fluxo.js`), também no celular.
- Modelagem ajusta ao abrir, sem alterar o projeto. Checklist primeiro; diagnóstico, norma e estatística completa em seções recolhidas. "Usar este modelo no laudo" guarda e liga à Minuta com um toque.
- Variáveis: uma linha por variável, separadas em No modelo e Fora do modelo; o resto em Detalhes.
- Imóvel avaliando: padrão, itens, documentação e fotos recolhidos.
- Importação de planilha: coluna nova de texto (ex.: estado de conservação) entra como texto, em vez de virar número vazio.
- Arquivos estáticos com versão calculada pelo conteúdo (`app/versoes.py`) e cache longo: na segunda abertura o navegador não consulta mais o servidor para cada um.
- Área construída, área do terreno e estado de conservação agora são variáveis, também nos projetos já criados. Antes eram só colunas e não podiam entrar no modelo.
- Corrigido o aviso amarelo vazio na Modelagem.

# 27/12/2026 • Laboratório que sugere modelos
- Ao abrir, a tela testa as combinações de variáveis e formas da amostra (`static/sugestor.js`, no navegador) e refaz os finalistas no motor do servidor. Até quatro sugestões, comparadas com o modelo de hoje: erro médio em imóveis não vistos, grau pelos números, itens para rever e valor central. Aplicar com um toque, com Desfazer.
- Erro medido por validação cruzada (5 partes, 3 sorteios fixos). Códigos alocados sugeridos pelo preço são refeitos em cada parte, para não parecerem melhores do que são. Ganho menor que 4% não paga uma variável a mais.
- Imóvel sem dado não derruba a busca: fica fora da base comum e aparece em O que mais ajudaria, com botão para completar.
- O que mais ajudaria: anúncios que todas as sugestões erram para o mesmo lado, quantos imóveis faltam para o grau seguinte e variáveis sem dados suficientes.
- Simular o valor: muda as características do avaliando e compara a resposta de cada sugestão, sem alterar o projeto.
- A pesquisa anterior virou Pesquisa manual e testes avançados e também deixa de descartar tudo por falta de dado.

# 27/12/2026 • Ajuste do modelo sem trocar de tela
- Checklist (na Modelagem e na tela própria): tocar num imóvel do gráfico ou da tabela abre a ficha ali mesmo. Dá para corrigir preço, área e variáveis do modelo, ver o anúncio, retirar com motivo e seguir para o próximo desvio.
- Barra de ajuste sempre à vista: variáveis (forma, códigos, incluir, retirar), dados do avaliando e imóveis fora do modelo com o porquê.
- Cada mudança refaz o modelo sozinha, sem perder o lugar na tela nem os gráficos abertos, com antes e depois e Desfazer.
- Na Modelagem, depois do primeiro ajuste, mudar uma variável no quadro do alto também refaz o modelo sem apertar o botão.

# 27/12/2026 • Códigos alocados nas variáveis qualitativas
- Tipo da variável agrupado em Quantitativa e Qualitativa, com Códigos alocados à vista (antes escondido como "ordinal").
- Editor de escala: categorias da amostra com quantidade e preço mediano, código por categoria, sugestão pelo preço, significado de cada código e critério obrigatório. Troca os antigos prompts de texto.
- Bairro (ou outra qualitativa com mais de duas categorias) no modelo abre a escala e entra como uma coluna só. Uma variável por categoria continua possível, por escolha explícita e com a quantidade avisada.
- Motor: texto em Proxy ou Geográfica sem escala não vira mais indicadoras em silêncio; pede a escala. Categoria sem código aparece no motivo da exclusão.
- Proxy por categoria agora também é lido no imóvel avaliando.

# 26/12/2026 • Decisões e contas e mais casos para normalizar
- Decidir, Decisões e contas: 52 tipos de exercício em seis temas (dados e amostra, variáveis e equação, resíduos, precisão e grau, valor final, outros métodos). Números novos a cada vez, correção com a conta passo a passo e explicação do erro cometido. Rodada de 10 misturadas e treino por tema.
- `tests/test_pratica.py` refaz 13 mil respostas com fórmulas escritas à parte (e com app/nbr14653.py e app/custos.py), confere se todo número da conta está no enunciado e se há uma só opção certa.
- Normalizar o modelo: de 12 para 40 casos, agora também com casas, lotes, salas, lojas, galpões e aluguel. 320 bases conferidas com o motor do app. A forma de qualquer variável contínua pode ser mudada, não só a da área.
- Faixa da normalidade estourada por um único imóvel: a leitura do aluno é aceita dos dois jeitos e a tolerância aparece escrita depois da resposta.
- Conteúdo ainda sem revisão de avaliador experiente e sem ensaio com alunos.

# 26/12/2026 • Correção do treino e dos gráficos do checklist
- Gabaritos dos exercícios refeitos: a resposta sai do que está desenhado, casos de fronteira não são sorteados e um teste refaz cada resposta com regras à parte.
- Homocedasticidade não passa mais com ponto além de 3 erros padrão nem com arco nos resíduos, que Breusch-Pagan e White não acusam. Cook pede atenção quando um imóvel se destaca, mesmo abaixo de 1.
- Máximos e mínimos no formato do relatório da aula: Total e Unitário (central preta, IC azul, IP laranja), tabela com Id, área, estimado e limites, e quadro de valores com arbítrio. Gráficos das variáveis na mesma escala.
- Dados dos resíduos listados imóvel a imóvel, ligados aos pontos do gráfico, em cinco itens e nos exercícios.
- Significância explicada corretamente: não é a chance de o efeito ser acaso. Leitura de gráficos não aponta mais ln como única saída nem descarta bairro só pelo gráfico de caixas.

# 26/12/2026 • Checklist do modelo e treino para normalizar
- Checklist de 16 itens, com situação, gráfico, dados e o que tentar: no alto da Modelagem, em tela própria (Análise, Checklist do modelo) e como tabela no relatório. Cálculo em `app/checklist.py`, dentro da resposta de `/api/modelo`.
- Cada item diz se o critério é da NBR 14653-2 ou referência prática (R² > 0,75, F > 20, Cook < 1, erro relativo < 40%, aderência, máximos e mínimos).
- Normalidade: diferença de até um imóvel não reprova quando Jarque-Bera e Shapiro-Wilk não rejeitam. Simulação com erros normais e n = 30: só 40% dos modelos cumprem as três faixas à risca.
- Convenções conferidas com o relatório exibido em aula: resíduo ÷ erro padrão nas faixas da normalidade e correlação com influência descontando também o preço. Esta não reprova sozinha, porque sobe quando o modelo explica muito.
- Do e-book do curso: margem de negociação das ofertas, matrícula × área real, fotos mínimas e situação paradigma na conferência do laudo.
- Novos no app: correlação com influência (parcial), erro relativo na unidade original, curva do valor total por área e equação na forma direta.
- Testar caminhos (`POST /api/checklist/caminhos`): refaz o modelo com outras formas do preço e da área, sem a variável mais fraca e, só para diagnóstico, sem pontos extremos.
- Conferência do laudo: observações e erros comuns, com verificação automática onde há dado.
- Academia, Decidir, Normalizar o modelo: 12 casos com leitura, ajuste e entrega, mais exercícios por gráfico. 96 bases conferidas com o motor do app. O treino precisa de internet.
- Conteúdo ainda sem revisão de avaliador experiente e sem ensaio com alunos.

# 24/12/2026 • Decidir: novos gráficos, números e laboratório
- Leitura de gráficos: de 14 para 36 situações, em 14 tipos (histograma, caixas, Cook, efeito das variáveis, data da coleta, preço por m², correlação, R² × R² ajustado, observado × estimado). Filtro por tipo.
- Depois da resposta, o gráfico volta com marcas numeradas do que perceber e, depois da decisão, com os passos para ajustar. As marcas nunca aparecem antes da resposta.
- Olho nos números: 12 quadros de regressão e 11 planilhas. O aluno toca no número ou na linha suspeita (ou diz que está em ordem), decide e vê o antes e depois.
- Laboratório: 8 simuladores (R², R² ajustado, t, p-valor, F, erro padrão e intervalo, VIF, Cook).
- Alternativas de todos os treinos equilibradas em tamanho, com teste.
- Conteúdo ainda sem revisão de avaliador experiente e sem ensaio com alunos.

# 23/12/2026 • Decidir: mais simulações
- Cinco encomendas novas na Mesa do avaliador, oito no total: aluguel de sala (contrato anual misturado com mensal), divórcio (anúncio × venda), galpão (uso correto do campo de arbítrio), lote em desapropriação e loja com poucos dados para o grau II.
- Situações do dia a dia: 24 decisões curtas (vistoria, pesquisa, modelo, valor e laudo, ética, audiência). Cada escolha mostra a consequência, inclusive a das outras opções.
- Alternativas das defesas reescritas: a certa deixou de ser sempre a mais comprida, e um teste cobre isso nas situações.
- Conteúdo ainda sem revisão de avaliador experiente e sem ensaio com alunos.

# 23/12/2026 • Decidir: selecionar o imóvel no gráfico do modelo
- Na etapa Modelo, tocar numa bolinha identifica o imóvel, abre a ficha e permite manter, corrigir ou excluir ali mesmo. O toque vale para o ponto mais próximo. O que o aluno tirou fica listado e pode voltar.
- O app não aponta quem destoa: descobrir é parte do exercício. A linha de Cook e a explicação dizem só como ler.
- Corrige fichas incoerentes nas armadilhas: área total menor que a privativa e quartos incompatíveis com a área.

# 23/12/2026 • Nova tela inicial
- Sai o bloco azul com gráfico. Sem projeto: convite, foto e as quatro etapas. Com projeto: "Continue de onde parou" com progresso e próximo passo, e a lista logo abaixo.
- Lista: Abrir em destaque; duplicar, arquivar e remover em "Mais". A busca aparece com mais de três projetos, e "Incluir arquivados" só quando há arquivados. Dados e histórico do projeto ficam recolhidos.
- Cabeçalho com login: nome legível no computador e inicial no celular (antes ficava invisível no fundo claro).

# 23/12/2026 • Licitações dentro de Orçamentos
- A tela saiu do menu lateral, do menu do celular e da tela inicial. O acesso fica em Orçamentos, no botão "Serviços mais usados em obras públicas", e na busca (Ctrl+K). O endereço `#licitacoes` continua funcionando.
- Título e texto explicam a finalidade, e a tela abre na lista de serviços. Coleta do PNCP e ordenação da busca SINAPI não mudaram.

# 23/12/2026 • V14 · Academia: área Decidir
- Leitura de gráficos: 14 situações (9 com problema e 5 saudáveis), com dados sorteados e calculados a cada rodada. Diagnóstico, decisão, gráfico anotado e comparação. Domínio com duas leituras certas seguidas.
- Mesa do avaliador: três encomendas (apartamento, casa, terreno) com armadilhas na base, modelo ao vivo, valor sob pressão do cliente, defesa e o efeito em R$ de cada decisão errada.
- Motor em `static/decidir-motor.js`, conferido com `app/estatistica.py` em `tests/test_decidir.py`; correção em `tests/decidir.cjs`. Progresso só no navegador (`obramatch.academia.decidir.v1`), incluído no portfólio.
- Conteúdo e critérios ainda sem revisão de avaliador experiente e sem ensaio com alunos.

# 23/12/2026 • V13 · redesenho da interface
- Navegação única por etapas no menu lateral (Dados, Análise, Vistoria e custos, Entrega) no lugar das abas e subabas em telas acima de 900 px.
- Início com a dispersão área × preço das amostras em uso. Planilha sem caixas, com cabeçalhos condensados e numerais tabulares.
- Nova folha `static/avalia-v13.css` e fonte Archivo. Folhas anteriores em `@layer legado`. Ver DESIGN_SYSTEM.md.
- Sem mudança em cálculos, dados salvos, rotas ou relatórios impressos.

# 15/12/2026 • V5.1 · Entrega 1 · laboratório e auditoria
- Novo: `validacao_cruzada` (k-fold repetido) e `bootstrap_coeficientes`, com rotas `POST /api/laboratorio/validacao-cruzada` e `/bootstrap`.
- Auditoria matemática independente com `fractions.Fraction`: BDI, Ross/Heidecke, evolutivo e planilha do Orça.
- P03: reordenação semântica LSA testada e **não incorporada** (sem ganho acima do ruído). Sem migração.

# 15/12/2026 • V5.1 · Entrega 1 · P03, P04 e P05 (parcial)
- P03: base ouro derivada (425 pares sobre CSD PE nov/2026), `scripts/base_ouro_busca.py` e `scripts/avaliar_busca_ouro.cjs`. Medição antes/depois: top-1 89,4% → 89,4%, top-5 97,9% → 98,4%. Ajuste em `static/correspondencia.js`: especificações do pedido contidas na referência pesam 0,9 em vez de 0,55.
- P04: `POST /api/orca/xlsx` gera Excel com fórmulas vivas (BDI multiplicativo, totais, peso, curva S) a partir de modelos fixos. Custo ausente não vira zero. `static/cotacoes.js` analisa cotações (descarta inválidas, avisa menos de 3, frete misturado e preço muito abaixo da mediana).
- P05: o evolutivo ganhou `origem_custo` (novo | ja_depreciado) com bloqueio de dupla depreciação (422), aviso quando não declarada, e `sensibilidade` (±10% e ±20% por parâmetro). Tela: seletor com nota ⓘ e barras de sensibilidade. Sem migração. Projetos salvos continuam abrindo; o aviso aparece até declararem a origem.

# 15/12/2026 • V5.1 · Entrega 1 · P02 CUB (parcial)
- Interface `AdaptadorCUB.buscar(uf, competencia) -> BoletimCUB`, registro por UF e leitores de PDF (por coordenadas), HTML e XLSX.
- O padrão B/N/A deixa de ser deduzido pela ordem dos preços: vem do rótulo ou da coluna BAIXO/NORMAL/ALTO. Sem rótulo, o projeto fica em `nao_identificados`. `padroes_inferidos` passa a ser sempre vazio. Três testes que afirmavam a inferência foram reescritos de propósito.
- Tela de CUB avisa os projetos sem rótulo. Sem migração. `requirements-dev.txt` com reportlab e respx (não vai ao Docker).

# 15/12/2026 • V5.1 · Entrega 1 · P01 SINAPI (parcial)
- Download da CAIXA com retentativa contra o auto-302 do CDN: até 6 tentativas, cada uma em conexão nova, backoff de 0,5 a 8 s com jitter, sonda `Range: bytes=0-3` antes do ZIP. O redirecionamento nunca é seguido.
- Catálogo de competências lido da página oficial (`parse_catalogo`), retificações `_RetificacaoNN` (maior vence), padrão `SINAPI-AAAA-MM-formato-xlsx.zip` só como último recurso. Rotas novas: `GET /api/sinapi/ultima`, `GET /api/custos/caixa/diagnostico`, `GET /api/custos/caixa/comparar`. Resposta de `/referencias` ganhou `retificacao`, `origem`, `publicado`, `link_oficial`.
- Competência inexistente responde 404 semântico com o link oficial para o upload manual. Rede e 5xx seguem 503.
- Estatística de arredondamento (truncar parcela = 100% em PE, SP e BA, nov/2026 SD) e varredura das 27 UFs × 3 regimes com pico de ~210 MiB.
- Sem migração. Para voltar, reverter o commit.

# 13/12/2026 • incremento de confiabilidade
- Projeto correto na gravação adiada e invalidação de cache ao abrir ou salvar. Ajustes e relatórios verificam revisão. Desfazer restaura uso e justificativa. Retiradas manuais pedem motivo.
- Intervalos de referência e selecionado separados. Rejeição de resposta constante, não finitos e nível inválido. Inclusão de 99%, métricas preditivas e avisos de triagem.
- Copiloto local em Análise exploratória. Estudo sintético de Jaboatão em Projetos, com 48 ofertas, cenários, omissão temporária e impressão.
- Sem alteração de esquema ou migração. Versão anterior 788a1f7. Para voltar, reverter o commit e preservar backups JSON de cada navegador.

## Conferência urbana v0.2
Adicionado painel de revisão na modelagem. Inclui itens manuais, pontos por item, verificações mínimas, condições de grau III, registro de evidências e pendências. Corrigidas contagens de categorias, bloqueadas combinações incompatíveis e evitada conversão silenciosa de categoria inédita em referência. Extrapolação superior permanece condicional.

## Gráficos para investigar o modelo
Painel interativo em Modelagem e no estudo de Jaboatão. Efeito condicionado com intervalos pontuais e elasticidade local, influência por alavancagem e resíduos, validação por retirada individual. R² ajustado passa a ter apresentação neutra. O painel é exploratório e não atribui grau normativo.

## Treinamento autodidata • 13/12/2026
Dez aulas sobre o caso urbano, com decisões comentadas, navegação livre, caderno local exportável e ligação com cenários de treinamento. A memória do laboratório mostra coeficientes, graus de liberdade, significância e amplitude do IC de 80%. O treino não grava em projetos profissionais.

## 13/12/2026 — Residência prática
Acesso pela estação e pela aba de estudo. Quatro casos fictícios com correções por questão, autoavaliação escrita, impressão e caderno em TXT. Preserva as aulas anteriores e os projetos.

## V3 · 13/12/2026
Busca, navegação móvel, próxima ação, cartões, gráficos interativos, exportação de figuras, diagnóstico, simulação por ID e Academia. Evidências em docs/v3.

## V3.1 · 13/12/2026
Adicionados gráficos de DFFITS, DFBETAS e resíduos studentizados externos em Modelagem e no laboratório da Academia. O inspetor permite consultar a variação padronizada de cada coeficiente por imóvel.

## V3.2 · 14/12/2026
Cenários multivariados temporários com IC e predição. Gráficos de regressão parcial, impacto sobre o avaliando e distribuição geográfica de resíduos. A conversão de preço unitário para total usa a área privativa do respectivo perfil.

## 14/12/2026 • V3.3
Modelagem permite selecionar versões A e B e investigar a observação de maior impacto absoluto na estimativa. Salvar o resumo ou a revisão documental preserva o ajuste ativo. Editar a especificação exige novo ajuste. Evidências em docs/v3/decisao-390.jpg e decisao-1366.jpg.

## V4 • incremento de 15/12/2026

Adicionados Orça, Diagnóstico, pesquisa por competência, investigação de FC e prática PRESS na estação principal. Incluídos alertas no Copiloto, tolerância no motor, validação de entradas do evolutivo e fórmulas restritas na exportação. Entrega em branch de desenvolvimento sem alteração da produção.

## V5 · desenvolvimento

Laboratório de regressão, busca lexical, leitura seletiva SINAPI, boletins CUB, orçamento analítico e ABC, cenários de BDI, tutor local e casos simulados. Revisão normativa dirigida. Sem publicação.

### V5 · conferência de custos e acesso ao ensino

Incorporados %AS, origens dos dados e novas abas de Excel, navegação de atividades e modos de orientação. A classificação ABC é configurável. A exportação não autoriza substituir o custo publicado pelo resultado de uma decomposição.

## 15/12/2026 · Soluções para pendências (PR #4)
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

## 15/12/2026 · Conferência com as normas fornecidas
- Tratamento por fatores corrigido contra a NBR 14653-2:2011 (Anexo B.3, Tabela 3 itens 2 e 4, B.2.2, Tabela 5). A citação '±30 % (8.2.1.4)' não existia na norma.
- Novo app/nbr14653_3.py (rural, 14653-3:2019), testado com o exemplo resolvido da própria norma.
- Detalhes em VALIDACAO_NORMAS.md. Nenhum PDF de norma versionado.

## 15/12/2026 · NBR 12721 no evolutivo
- Avisos do CUB sem as parcelas do 8.3.5 e do coeficiente fora do 5.7.3; assistente de projeto-padrão; fórmula 8.3.1.1.3 da 14653-2 (API). Ver VALIDACAO_NORMAS.md.

## 15/12/2026 · Tela do custo a partir do CUB
- Evolutivo ganhou o bloco 'Montar o custo por m² a partir do CUB' (NBR 14653-2, 8.3.1.1.3): calcula, mostra a memória e leva o valor para a benfeitoria escolhida, marcando base CUB, parcelas incluídas (só se alguma parcela foi informada) e anexando a memória à justificativa. Com só o CUB, alerta que os itens do 8.3.5 continuam faltando.
- e2e tests/e2e/evolutivo_cub_formula.py (320/390/1366 px) sem falhas; evolutivo_12721.py e evolutivo_v51.py seguem sem falhas.
