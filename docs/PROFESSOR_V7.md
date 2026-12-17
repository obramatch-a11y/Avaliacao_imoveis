# Professor V7 • evidências de 17/12/2026

## Escopo da revisão

Acesse /base#academia, abra um caderno local e use “Estudar por etapas” ou “Regressão e R²”. Em /static/estudo.html#casosIntegrais, abra “Escritório Virtual de Avaliações”. O primeiro fluxo registra no caderno cifrado. O segundo grava texto de simulação no armazenamento local do navegador, sem sigilo. Não inserir dados identificáveis.

[Matriz gerada das 32 lições](MATRIZ_PROFESSOR_V7.md). As 420 horas vêm de curriculo.js. Ainda não há estimativa confiável por atividade ou validação de duração com alunos. A matriz identifica 20 lições para expansão por extensão reduzida do exemplo ou da teoria. É um indicador de triagem, sem equivalência com a nota editorial. A rubrica de 100 pontos, o corte de 90 e a eficácia da formação continuam sem avaliação integral. Abertura, tempo, rascunho e autoavaliação não aprovam alunos.

## Aplicação da pesquisa

|Fonte e evidência pública|Problema e decisão|Local e critério|
|---|---|---|
|[IES](https://ies.ed.gov/ncee/wwc/Docs/PracticeGuide/20072004.pdf) • alternância de exemplos e problemas, recuperação e estudo espaçado|Evitar cobrança antes de explicar. Separar exemplo, teste e retomada.|professor-v7.js e professor.js. Dar cinco dicas, propor cálculo diferente e manter revisão futura ao repetir cedo.|
|[PhET](https://phet.colorado.edu/en/simulations/least-squares-regression/about) • manipulação de dados de regressão|Distinguir estimativa, observado e resíduo pela resposta à alteração de preço.|oficina-v7.js. Alteração recalcula a reta e a tabela. Comparar com NumPy.|
|[Harvard Business School](https://www.hbs.edu/case-method-project/about/Pages/case-method-teaching.aspx) • deliberação sobre decisões de casos|Reduzir a busca por resposta única diante de dados insuficientes.|casos-integrais.js. Registrar uma decisão e responder ao revisor. Reabrir a etapa 18 em cada caso.|
|[Penn State STAT 501](https://online.stat.psu.edu/stat501/Lesson01) • regressão simples e decomposição da variação|Distinguir ajuste de precisão individual.|professor-v7.js. Separar 15%, 0,85 e 85% na questão guiada.|
|[NIST](https://itl.nist.gov/div898/handbook/pmd/section4/pmd44.htm) • diagnóstico gráfico além do R²|Mostrar ajustes que exigem investigação.|Experimentos 13 a 20. Conferir resíduos, influência e validação com vendas omitidas.|
|[Microsoft](https://support.microsoft.com/pt-br/excel/functions/rsq-function) • RQUAD|Reproduzir a medida com duas colunas e intercepto livre.|CSV da aula e lab-professor.html. Comparar com o motor da Academia. Excel desktop não executado.|
|[SPU](https://www.gov.br/gestao/pt-br/assuntos/patrimonio-da-uniao/avaliacao-de-imoveis-da-uniao/manual-de-avaliacao-de-imoveis-2024-r3-final.pdf) • orientação institucional de avaliação|Separar terreno, reedição e mercado.|m10 e revisão 7. Explicar a sensibilidade de R$ 5.300 por 0,01 no FC simulado.|

## Conferência documental

Cópia disponibilizada da ABNT NBR 14653-2:2011. M02, Tabelas 1 e 2 e 9.2.1.1, distingue requisito da amostra, pontuação e condições adicionais. M10, 8.2.4, separa as fontes do terreno, das benfeitorias e do FC. M15, 8.2.1.5.4 e 9.2.3, diferencia campo de arbítrio, IC e classificação da precisão. Esses pontos não validam as demais referências nem confirmam vigência ou atendimento integral do laudo. Sem homologação humana. Regras de revisão e notas de prova são internas.

## Testes reproduzíveis

- Ambiente Python com requirements.txt, statsmodels, NumPy, openpyxl, socksio e LibreOffice headless. PYTHONPATH=. python3 -m pytest -q -rs • 1694 passaram, 5 ignorados, 24 avisos. Nova execução isolada de testes do Professor, do glossário Excel e da oficina • 7 passaram. Não somar reexecuções. A suíte completa começou antes da revisão final de textos e do parser.
- Base 9c272de • 1690 passaram, 3 falharam e 5 foram ignorados com statsmodels. Faltava socksio nos dois testes CUB. O processo de 30 XLSX retornou 137 e houve timeout de 240 s em outra execução. Corrigidos ambiente e divisão do lote em 5 × 6 sem remover asserções. Antes de instalar as dependências houve 21 erros de coleta. Uma execução paralela parcial também encontrou saída 137 no glossário, aprovado isoladamente.
- Fonte opcional SINAPI • origin/sinapi-dados, SINAPI-2026-11-a0cc876c6a20.zip, SHA-256 a0cc876c6a202f5fa7d8ab9e0ab4aaaa0b3efe54fc74242ce0389eacaf4969c5 conferido no manifesto. SINAPI_ZIP apontando para esse ZIP, pytest -q tests/test_sinapi_arredondamento.py • 67 passaram, inclusive 27 UFs × 3 regimes. Com esda, pytest -q tests/test_boxcox_moran.py • 5 passaram. Esses testes incluem os cinco ignorados acima.
- node --test tests/*.cjs • 160 passaram, 1 ignorado (ranking top-1/top-5 com referências reais). Base 157 e 1 ignorado. Teste de 500 variantes. Verificação via NumPy de 40 ajustes. Um índice errado no teste independente selecionava Z indevidamente e foi corrigido antes da bateria aprovada.
- Chromium headless 158 emulado. Servidor local python3 -m uvicorn app.main:app --port 8765. Executar env -u CHROMIUM PYTHONPATH=. python3 tests/NOME_browser.py. Passaram academia_v6, avaliacao_pratica, avaliacao_guiada, normas_etica, glossario, excel_passos, lab_livre, casos_integrais, professor_pratica, prova_final, oficina_v7 e escritorio_v7. O teste professor_pratica lia o banco durante a troca. Agora aguarda o fim da gravação e o registro do banco da aula. Executado de novo nas quatro larguras. O Chromium padrão estava ausente. Produção usou proxy e verificação de certificado desativada apenas no navegador descartável, sem contas ou dados reais.
- /base#academia local • larguras 320, 360, 390, 412, 768, 1024, 1366 e 1920. Largura interna/rolável do componente igual em cada tela, respectivamente 258, 298, 328, 350, 692, 830, 830 e 830 px. Nenhum erro de página. Sem teste físico, login Google ou validação humana.
- PNCP • origin/pncp-dados 3cac14f, scripts/auditar_pncp.py. 41 de 42 listas, lacuna SP 46694139000183-1-001104/2026. vincular_antigas reproduziu os 11 vínculos em memória. Sem alteração do painel ou do branch de dados.
- Cinco candidatos em triagem-videos.json tiveram página, título, canal e duração verificados. As legendas retornaram vazias. Sem novo trecho aprovado.

## Triagem adicional

Links localizados em resultados de busca. Não equivalem a leitura integral, recomendação, validação de software ou exigência normativa. Wiki Pelli indisponível na consulta. Inferix e TEGoVA sem evidência suficiente nesta rodada.

- [appraisalinstitute.org](<https://www.appraisalinstitute.org/education-hub/courses-programs/search-courses/valuation-in-challenging-markets>) · valuation education
- [bb.com.br](<https://www.bb.com.br/docs/portal/disec/GUIAR-202400940-VER02.pdf#page=4>) · credenciamento avaliação imóveis engenharia
- [brilliant.org](<https://brilliant.org/help/using-brilliant/how-do-i-get-started-on-brilliant/>) · interactive learning
- [caixa.gov.br](<https://www.caixa.gov.br/poder-publico/modernizacao-gestao/sinapi/Paginas/default.aspx/1000>) · sinapi metodologia
- [cam.ac.uk](<https://www.maths.cam.ac.uk/undergrad/node/19>) · examples sheets mathematics
- [cbic.org.br](<https://cbic.org.br/hubdedados/custo-da-construcao/159-2/>) · cub projeto padrão
- [cmu.edu](<https://www.cs.cmu.edu/~neil/example_worked.html>) · worked examples learning
- [confea.org.br](<https://www.confea.org.br/confea-em-defesa-dos-engenheiros-de-avaliacoes-e-pericias>) · avaliações imóveis engenharia
- [coursera.org](<https://www.coursera.org/collections/software-development-projects-beginners>) · guided projects
- [datacamp.com](<https://instructor-support.datacamp.com/en/articles/6933377-multiple-choice-multiple-answers-exercises>) · exercises feedback
- [desmos.com](<https://help.desmos.com/hc/en-us/articles/4406972958733-Regressions>) · regression residuals
- [docs.scipy.org](<https://docs.scipy.org/doc/scipy/tutorial/stats/hypothesis_shapiro.html>) · shapiro
- [edx.org](<https://www.edx.org/school/ai>) · interactive labs
- [ethz.ch](<https://ethz.ch/content/dam/ethz/special-interest/mavt/robotics-n-intelligent-systems/asl-dam/documents/lectures/focus_projects/2018-2019/Basistraining_HS18_Teil%202.pdf#page=19>) · engineering learning feedback
- [geodacenter.github.io](<https://geodacenter.github.io/glossary/>) · spatial autocorrelation
- [geogebra.org](<https://www.geogebra.org/m/szpd8NSp>) · regression line
- [iaao.org](<https://www.iaao.org/wp-content/uploads/Standard_on_Mass_Appraisal.pdf#page=2>) · mass appraisal standard
- [ibape-nacional.com.br](<https://ibape-nacional.com.br/site/wp-content/uploads/2021/05/05-0305-IBAPEBA-CARTILHA.pdf#page=4>) · avaliações imóveis
- [ibape-sp.org.br](<https://www.ibape-sp.org.br/noticias/avaliacao-de-imoveis-e-atribuicao-exclusiva-de-arquitetos-e-urbanistas-e-engenheiros/>) · avaliação imóveis urbanos
- [ibge.gov.br](<https://www.ibge.gov.br/estatisticas/economicas/servicos/9270-pnadc.html>) · sinapi
- [ivsc.org](<https://ivsc.org/standards/>) · valuation standards
- [jamovi.org](<https://www.jamovi.org/>) · linear regression
- [jasp-stats.org](<https://www.jasp-stats.org/wp-content/uploads/2019/06/Statistical-Analysis-in-JASP-v0.9.2-A-Students-Guide.pdf#page=57>) · regression
- [khanacademy.org](<https://www.khanacademy.org/khan-for-educators/khan-for-educators-advanced-course/x2e5750eab575b791%3Akhan-for-educators-advanced/x2e5750eab575b791%3Amastery-learning-on-khan-academy/a/mastery-learning-on-khan-academy?qa_expand_type=question>) · mastery learning
- [ocw.mit.edu](<https://ocw.mit.edu/courses/18-05-introduction-to-probability-and-statistics-spring-2022/mit18_05_s22_pset06_sol.pdf#page=3>) · linear regression problem set
- [oli.cmu.edu](<https://oli.cmu.edu/courses/probability-statistics-open-free/>) · statistics feedback
- [online.stat.psu.edu/stat501](<https://online.stat.psu.edu/stat501/Lesson01>) · adjusted R squared
- [open.edu](<https://www.open.edu/openlearn/science-maths-technology/mathematics-statistics/diagrams-charts-and-graphs/content-section-0?active-tab=description-tab%2Fcontent-section-3.3>) · statistics activities graphs
- [openintro.org](<https://www.openintro.org/book/statlabs/>) · regression labs
- [ox.ac.uk](<https://english.web.ox.ac.uk/article/what-happens-in-an-english-tutorial>) · tutorials students
- [pellisistemas.com](<https://pellisistemas.com/produto/software-sisdea/>) · sisdea regressão
- [pysal.org](<https://pysal.org/esda/dev/generated/esda.Moran.html>) · moran
- [repositorio.ufpe.br](<https://repositorio.ufpe.br/bitstream/123456789/10722/1/DISSERTA%C3%87%C3%83O%20Ana%20Maria%20Cavalcanti%20Nery.pdf#page=21>) · avaliação imóveis regressão
- [rics.org](<https://www.rics.org/profession-standards/rics-standards-and-guidance/sector-standards/valuation-standards/red-book/red-book-global/red-book-50>) · red book valuation
- [stat.ethz.ch](<https://stat.ethz.ch/R-manual/R-devel/library/stats/help/lm.html>) · lm R
- [statquest.org](<https://statquest.org/contact.html>) · R squared
- [stats.oarc.ucla.edu](<https://stats.oarc.ucla.edu/spss/seminars/introduction-to-regression-with-spss/introreg-lesson2/>) · regression diagnostics
- [statsmodels.org](<https://www.statsmodels.org/dev/generated/statsmodels.regression.linear_model.WLSResults.get_influence.html>) · OLSInfluence
- [support.microsoft.com](<https://support.microsoft.com/pt-br/excel/functions/rsq-function>) · função RQUAD
- [support.minitab.com](<https://support.minitab.com/pt-br/minitab/help-and-how-to/statistical-modeling/regression/how-to/partial-least-squares/methods-and-formulas/model-selection/>) · R squared predicted
- [teachingcommons.stanford.edu](<https://teachingcommons.stanford.edu/sites/g/files/sbiybj27001/files/media/file/teach_stanford_session_slides_-_synchronous_collaborative_learning_0.pdf#page=6>) · active learning
- [tudelft.nl](<https://microelectronics.tudelft.nl/eee/Education/coursedetail.php?mi=124>) · engineering project education
- [ucl.ac.uk](<https://blogs.ucl.ac.uk/che/2023/06/12/an-introduction-to-problem-based-learning-in-the-humanities/>) · case based learning
- [uwaterloo.ca](<https://uwaterloo.ca/legacy-leadership-lab/sites/default/files/uploads/documents/teaching_case_development_guide_final.pdf#page=3>) · teaching case studies
