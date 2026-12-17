# Academia ObraMatch V6 · caderno de implementação
17/12/2026 · Entrega parcial em academia/v6-pratica. Curso livre. A carga proposta ainda requer produção, revisão técnica e medição com alunos.

## Auditoria anterior às mudanças

GitHub main e /versao no Render apontavam para 348dd15c8f9eeff5092a0925dd7f78a5f0a23e79 (integração #31). Entre as ramificações listadas estavam v52-academia, avaliacoes/avanco-e-orca-pncp, avaliacoes/revisao-percurso e professor/sync-caderno-google. Base de trabalho escolhida pela coincidência com produção. A clonagem Git não autenticou. A leitura e a gravação usaram o conector de arquivos do GitHub. Sem checkout completo, sem teste dos demais serviços.

| Recurso | Situação | Problema | Melhoria | Prioridade | Critério de aceitação |
|---|---|---|---|---|---|
| Professor em /#academia | 16 pares, 32 aulas, caderno AES-GCM | Rascunho se perde, estado de preenchimento pouco claro | Salvar rascunho cifrado e indicar campos | P0 | Recuperar texto e avançar após 7 seguido de 10 |
| estudo.html e trilha.js | 10 práticas urbanas | Seleção já corrigia e avançava após erro | Corrigir explicitamente e guardar histórico | P0 | Erro bloqueia próxima, consulta livre |
| academia.js | 10 questões estatísticas | Troca manual | Correção e próxima questão | P0 | Chegar a 10/10 |
| estudo.js e decisao.js | 48 ofertas fictícias, 82 m² e gráficos do servidor | Dependência de /api/modelo e possível confusão de especificações | Separar ajuste simples e hipótese multivariada | P1 | Recalcular só área e explicar diferença |
| revisão urbana e copiloto | Apoio profissional separado | Sem rastreio de decisão educacional unificado | Painel de oficinas independente | P1 | Identificar fonte e pendência por item |
| CUB e resíduos | Exercícios existentes | Cobertura limitada | Preservar e vincular | P1 | Subtotal de 327018 para 120 m² e 18000 extras |
| Escritório | 10 demandas casos-v5 e 4 em residencia.js | Progresso fragmentado | Dez roteiros complementares e portfólio local | P1 | Respostas independentes por cliente |
| base.html, base-core, base-modules, base-grid, base-db, base-graficos, base-nuvem | Estação com projeto e nuvem | Risco de misturar treino e trabalho | Não escrever nos projetos | P0 | Chaves separadas, sem migração destrutiva |
| Mobile | Múltiplas áreas na página | Atenção dividida | Painéis por tarefa e navegação por teclado | P1 | Sete larguras sem overflow no documento da biblioteca |

A inspeção de componentes da estação foi dirigida aos pontos de integração. Não é uma auditoria integral dos cálculos da plataforma. Aulas.js, trilha.js e academia.js são percursos complementares. As 32 aulas existentes não equivalem aos 14 módulos planejados. Nenhuma soma de históricos deve ser usada para declarar conclusão.

## Orçamento pedagógico em horas

Hipótese de alocação proporcional por módulo para dimensionamento inicial. T é teoria e leitura normativa, D demonstração, L laboratório acompanhado, C caso independente, B laudo e banca, R revisão. Cada bloco ocupa só uma coluna. Casos recorrentes têm produtos distintos. O orçamento não representa duração medida, créditos ou estimativa verificada de atividades já publicadas.

|Módulo|Caso e produto|T|D|L|C|B|R|Total|
|---|---|---:|---:|---:|---:|---:|---:|---:|
|M01 Fundamentos|1 · Definir objeto e data em proposta|4|3|5|5|2|1|20|
|M02 Ética e norma|9 · Distinguir obrigação e condição contratual|5|3.75|6.25|6.25|2.5|1.25|25|
|M03 Vistoria|3 · Confrontar áreas e documentar restrições|5|3.75|6.25|6.25|2.5|1.25|25|
|M04 Mercado|2 · Segmentar bairros e fontes|6|4.5|7.5|7.5|3|1.5|30|
|M05 Estatística|7 · Investigar dispersão e mediana|7|5.25|8.75|8.75|3.5|1.75|35|
|M06 Inferência|1 · Estimar e interpretar IC|9|6.75|11.25|11.25|4.5|2.25|45|
|M07 Base|7 · Auditar duplicatas e ausências|6|4.5|7.5|7.5|3|1.5|30|
|M08 Modelagem|8 · Evitar vazamento do alvo|8|6|10|10|4|2|40|
|M09 Gráficos|8 · Diagnosticar influência e validar|8|6|10|10|4|2|40|
|M10 Comparativo|4 · Explicitar origem e direção dos fatores|5|3.75|6.25|6.25|2.5|1.25|25|
|M11 Evolutivo|6 · Demonstrar depreciação e FC|7|5.25|8.75|8.75|3.5|1.75|35|
|M12 Involutivo e renda|5 · Descontar fluxos e analisar vacância|4|3|5|5|2|1|20|
|M13 Laudo|9 · Conciliar tabelas e evidências|4|3|5|5|2|1|20|
|M14 Defesa|10 · Justificar limites em caso inédito|6|4.5|7.5|7.5|3|1.5|30|
|Total||84|63|105|105|42|21|420|

Para estimar duração disponível, medir separadamente leitura, execução independente e revisão em piloto. Registrar mediana e dispersão por nível prévio. O cronômetro de foco do Professor mede blocos iniciados e salvos pelo aluno. A biblioteca não comprova tempo cursado.

## Pesquisa e tradução pedagógica

Consultas em 17/12/2026. As páginas de ensino e programas documentam métodos ou exemplos institucionais. Não constituem ensaio de eficácia do produto. Materiais MIT e IES sintetizam evidências educacionais. Não houve experimento com esta turma. Os indicadores abaixo são propostas para validação.

- [HBS · estudo de caso](https://www.hbs.edu/mba/academic-experience/the-case-method) — Assumir uma decisão incompleta e confrontar alternativas. Na auditoria 09 defender a suspensão do grau. Medir premissas justificadas e objeções respondidas.
- [MIT · exemplos resolvidos](https://openlearning.mit.edu/mit-faculty/research-based-learning-findings/worked-and-faded-examples) — Explicitar cada passo antes de reduzir a ajuda. Decompor o desconto no involutivo, trocar a receita e medir erro sem dica.
- [MIT · distribuição da prática](https://openlearning.mit.edu/mit-faculty/research-based-learning-findings/spaced-and-interleaved-practice) — Revisitar em sessões separadas e misturar matérias. Alternar renda e vistoria após regressão. Comparar retenção tardia com a primeira tentativa. Os intervalos escolhidos são experimentais.
- [MIT · recuperação ativa](https://openlearning.mit.edu/mit-faculty/research-based-learning-findings/retrieval-practice-testing-effect) — Tentar recuperar um procedimento antes de abrir a solução. Recalcular a largura do IC. Medir acerto em números inéditos.
- [IES · guia de evidências](https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/20072004.pdf#page=15) — Combinar exemplos e resolução independente. Retirar a ajuda no segundo cálculo. Medir transferência. O guia educacional não mede o desempenho de avaliadores brasileiros.
- [Maastricht · aprendizagem por problemas](https://www.maastrichtuniversity.nl/sites/default/files/2023-03/experience_day_information_booklet_bms_1.pdf#page=5) — Transformar uma lacuna em questão investigável. No anexo fechado de Maceió, formular diligências e revisar hipóteses. Contar conflitos documentais resolvidos.
- [Stanford · experiência aplicada](https://csharp.stanford.edu/funding-opportunities/fy27-c-sharp-experiential-learning-program/fy27-proposal-format) — Referência de projeto institucional. Simular vistoria, registrar limites e revisar decisões após novos dados. Medir retrabalho justificável.
- [CMU OLI · prática com retorno](https://oli.cmu.edu/faq-items/practice-pages/) — Distinguir erros e oferecer nova oportunidade. Detectar inversão do resíduo e reaplicar com sinal oposto. Medir reincidência.
- [Wharton · simulação](https://simulations.wharton.upenn.edu/kerovka/) — Observar consequências da decisão. Recalcular a previsão sem um ponto e defender o tratamento. Comparar impacto previsto e observado.
- [RICS · avaliação de competências](https://www.rics.org/content/dam/ricsglobal/documents/surveying/Counsellor-guide_June-25_021025.pdf#page=5) — Organizar evidências para defesa. Relacionar a pergunta à memória do aluno. Avaliar coerência, limites e sustentação sob objeções.
- [Appraisal Institute · relatório residencial](https://www.appraisalinstitute.org/education-hub/courses-programs/search-courses/residential-report-writing-and-case-studies/389303) — Escrever a cadeia de evidências do comparativo. Conciliar quantidades brutas e efetivas. Medir reprodutibilidade por outro leitor.
- [IBAPE-SP · inferência urbana](https://www.ibape-sp.org.br/noticias/evento/curso-avaliacao-de-imoveis-urbanos-por-tratamento-cientifico-inferencia-estatistica-5/) — Aplicar estatística à leitura de mercado. Comparar especificações para 82 m². Medir erro fora da amostra e justificativa econômica.
- [EEL/USP · ensino por projetos](https://sites.usp.br/engprod_eel/aprendizagem-baseada-em-projetos-piep/) — Construir entregas encadeadas. Confrontar proposta, vistoria e conclusão. Medir inconsistências entre versões.
- [Pelli · referência de produto](https://pellisistemas.com/produto/software-sisdea-avaliacao-de-imoveis-urbanos-rurais-e-de-maquinas-e-equipamentos-assinatura-anual/) — Documentação de escopo. Não foi comprovada equivalência de menus. Não se atribuem comandos.
- [SPU · instruções](https://www.gov.br/gestao/pt-br/assuntos/patrimonio-da-uniao/avaliacao-de-imoveis-da-uniao/instrucoes-normativas) — Consultar o instrumento aplicável a cada demanda pública antes de classificar uma regra institucional.
- [CAIXA · SINAPI](https://www.caixa.gov.br/Downloads/sinapi-metodologia/Livro_SINAPI_Calculos_Parametros.pdf#page=3) — Conferir metodologia, data, referência geográfica e componentes de custo.
- [IBGE · SINAPI](https://www.ibge.gov.br/estatisticas/economicas/precos-e-custos/9270-sistema-nacional-de-pesquisa-de-custos-e-novoportal/economicas/precos-e-custos/9270-sistema-nacional-de-pesquisa-de-custos-e-indices-da-construcao-civil.html) — Distinguir série estatística de composição analítica. Conferir unidade e competência.
- [CBIC · custos](https://cbic.org.br/hubdedados/custo-construcao/) — Verificar padrão e origem do boletim antes de usar CUB. Não inferir custo completo.

## Rastreabilidade e limitações

Foram consultadas as cópias pessoais da Parte 1 de 2019, Parte 2 de 2011 e Parte 3 de 2019. Não se distribuem os PDFs. A consulta ao catálogo não confirmou consolidação vigente nem erratas. Referências indicam as edições consultadas. Não transferir referências internas à Parte 1 de 2001 automaticamente para a versão 2019. Validar antes de uso profissional.

- Exigência e exceção · Parte 1, 6.3.1 e 6.3.1.1. Documentar impossibilidade de vistoria e verificar condições de acordo e explicitação, além das regras específicas. A recomendação sobre o responsável técnico em 6.3.3 é distinta da exigência de vistoria.
- Parte 2, 7, 8.2.1 a 8.2.4, 9, 10 e anexos A e B. Conferência ordinal das tabelas 1–4 e 6–11. A tabela 5 incide sobre o IC de 80% dos métodos pertinentes. Os graus individuais são declarações do aluno. A aplicação não lê documentos para validar cada evidência. Regressão nula, exceção de 9.5.2.1, restrições de amostra pequena e demais condições específicas exigem conferência manual. A avaliação intervalar de A.10 não é automatizada.
- Parte 3, 7.2 e 7.3 · exercício documental separado. Trilha rural integral pendente.
- Convenção estatística · Cook, DFFITS, DFBETAS e validação por retirada são auxiliares. O modelo simples só usa área e preço. Não aplicar sua previsão a um laudo.
- Critério didático · nota estritamente superior a sete, intervalos configuráveis e rubrica proposta. Aprovação por alternativa diz respeito ao exercício. A rubrica de sete dimensões é simulação, sem certificação.

|Conceito|Excel|ObraMatch|SisDEA|
|---|---|---|---|
|Resíduo|=B2-C2 com observado e estimado|Clínica, resíduos|Operação não confirmada|
|Amplitude|=(C2-B2)/A2, formatar em %|Intervalos|Operação não confirmada|
|PRESS individual|=(A2/(1-B2))^2 com resíduo e alavancagem|Prática PRESS|Operação não confirmada|
|CUB parcial|=ARRED(2575,15*A2+B2;2)|Oficina CUB|Operação não confirmada|

## Evidências por fase e trabalho restante

|Fase e arquivos|Alteração e evidência local|Limite e pendência|
|---|---|---|
|1 · static/professor.js, trilha.js, academia.js|Correção, recuperação, rascunho cifrado no Professor. Exercícios de cálculo e escolha em todas as 32 aulas, encerramento e reabertura do caderno local. Dez questões urbanas e dez estatísticas.|Sem Google ou sincronização entre aparelhos no ensaio. As justificativas não recebem avaliação semântica. O menu continua permitindo consulta livre.|
|2 · static/estudo.html, academia-v6.css, academia-v6.js, oficina.js, templates/base.html|Navegação por atividade, currículo, vínculos da estação. Verificação de largura nas oito áreas da biblioteca.|Faltam estudo de usabilidade com alunos e auditoria de leitor de tela. Não foi montada a estação completa no teste.|
|3 · static/motor-v6.js e academia-v6.js|Nove oficinas com exemplo, ajuda, cálculo, auditoria e defesa escrita. Cinco cenários de fundamentação. Testes de mínimos, ausência de evidência, limiares de 30%, 40% e 50%.|Faltam fichas de cada requisito e validação profissional das exceções. Não usar para classificar laudos reais.|
|4 · static/estudo.js e academia-v6.js|Clínica com seleção de oferta, Q-Q, resíduos, sensibilidade, matriz, histograma, boxplot e IC. SciPy linregress confere a estimativa e as 48 retiradas. Exercício 82 → 90 m² com resposta controlada do servidor e oficina CUB.|Os 14 tópicos do Anexo A são orientações e tarefas, não laboratórios completos. Sem coordenadas geográficas, sem integração educacional de todas as ferramentas, sem execução do Excel ou comparação com Statsmodels e R.|
|5 · static/academia-v6.js|Dez dossiês breves e dez campos por caso, verificação da pergunta contextual em cada cliente.|Faltam peças documentais completas, ilustrações, bases extensas e correção técnica de cada produto. Os dez casos adicionais não substituem os acervos anteriores.|
|6 · static/motor-v6.js e academia-v6.js|Tutor determinístico de cálculo, histórico, cartões e fila de revisão com retorno ao primeiro intervalo em erro. Teste do agendamento e da reabertura.|Não interpreta raciocínio livre, não há domínio individual validado nos seis níveis nem histórico unificado. Biblioteca local sem cifra, separada do Professor. Usar só dados simulados.|
|7 · static/academia-v6.js, tests/academia_v6.cjs e tests/academia_v6_browser.py|Banca escrita com quatro papéis, exportação JSON e rubrica de sete pesos. Testes locais de fronteira, persistência e navegação.|Sem banca oral, correção de mérito independente, importação do JSON ou validação de 420 horas. Não há garantia de reabertura offline sem cache. Não houve deploy.|

### Reprodução

Na raiz, execute `node --test tests/academia_v6.cjs` e `python tests/academia_v6_browser.py`. O teste de navegador requer Python, NumPy, SciPy, Playwright e Chromium. A variável CHROMIUM pode apontar para o executável. A página é servida por interceptação local, sem tráfego real de alunos. Para o exercício de área, a rota de cálculo é simulada e o gráfico profissional é isolado. O Professor roda em corpo HTML isolado, com função de escape de teste, módulos reais e autenticação remota indisponível. Cada largura verifica a navegação da biblioteca e os gráficos. O fluxo longo roda em 390 px. Resolver com respostas conhecidas verifica o fluxo, não a aprendizagem.

Antes da publicação, repetir com servidor, autenticação, dados de teste, integração da estação e revisão normativa qualificada. Validar regressões do restante do repositório.
