# Professor — prática de competências profissionais

## Escopo e matriz
Complemento autoral às 32 lições, 14 provas finais e laboratório existentes, não substituto do currículo. A matriz abaixo registra os blocos novos efetivamente disponíveis, não horas planejadas. Cada tema contém duas atividades de cada um dos seis níveis: compreensão, cálculo guiado, cálculo independente, interpretação, diagnóstico e decisão profissional. Todas as situações e valores são simulados.

| Tema | Módulos | Evidência observável | Atividades |
|---|---|---|---:|
| Amostra e estatística descritiva | AV04, AV05, AV07 | VU, medidas e dispersão, duplicatas, comparabilidade | 12 |
| Regressão e R² | AV06, AV08 | Previsão, R² ajustado, função, escolha preliminar de modelo | 12 |
| Inferência | AV06, AV08 | t, F, graus de liberdade, significado de p | 12 |
| Intervalos | AV06, AV13 | Limites e amplitude, confiança versus predição | 12 |
| Diagnóstico | AV09 | Resíduos, VIF, influência, investigação | 12 |
| Validação | AV09 | Erro fora da amostra, pressupostos, domínio | 12 |
| Normas | AV02, AV07, AV13 | Enquadramento parcial, documentação, limites | 12 |
| Custos | AV11 | Evolutivo, depreciação, consistência de fontes | 12 |
| Vistoria | AV01, AV03 | Data-base, área, divergências, pendências | 12 |
| Fatores | AV10 | Homogeneização, justificativa e sensibilidade | 12 |
| Renda e involutivo | AV12 | Capitalização, vacância, hipótese de aproveitamento | 12 |
| Defesa | AV13, AV14 | Memória, rastreabilidade, resposta ao revisor | 12 |
| Total | 14 módulos cobertos entre os temas | 48 cálculos, 72 escolhas, 24 discursivas | 144 |

Cada cálculo contém fórmula, solução e tolerância explícita; as escolhas têm correção contextual. Cada discursiva possui três critérios observáveis e exemplo comentado, sem classificação automática do texto. A resposta escrita não é persistida. O conjunto é de 12 atividades **por tema**, não por cada termo estatístico individual. Não implica domínio de todas as competências profissionais.

## Aplicação e fontes
- Exemplo, transferência e retirada gradual da ajuda: a orientação inicial precede a prática, questões numéricas com dicas graduais e questões independentes, seguidas de interpretação e decisão. Acessível em `/static/competencias.html`, na aula livre, no caderno Professor e na base Academia.
- Recuperação e revisão: registro separado de erro, acerto assistido, acerto independente e autoavaliação; intervalos de 1, 3, 7, 14 e 30 dias, condicionados ao desempenho. Repetição de item conhecido não constitui certificação. Não altera os critérios 9/12 das provas finais.
- [Penn State STAT 501](https://online.stat.psu.edu/stat501/): regressão, inferência e intervalos; aplicar os conceitos aos enunciados e comparar gabaritos.
- [NIST EDA](https://www.itl.nist.gov/div898/handbook/eda/eda.htm): dispersão, investigação e diagnóstico; não usar um indicador isolado para exclusão ou aceitação. [NIST PMD](https://www.itl.nist.gov/div898/handbook/pmd/section4/pmd44.htm): diagnóstico.
- [CAIXA SINAPI](https://www.caixa.gov.br/poder-publico/modernizacao-gestao/sinapi/Paginas/default.aspx): conferir local, competência e regime; exemplos não utilizam custos ao vivo.
- ABNT NBR 14653-2:2011, cópia fornecida pelo responsável, consultada nos itens 8.2.1.5, 10.1, A.2 e nas tabelas 1 e 5. Não redistribuída; verificar vigência pelo [catálogo oficial](https://www.abntcatalogo.com.br/). Revisão por especialista humano continua pendente. Convenções e critérios didáticos não são requisitos normativos.
- Vídeos: triagem pública em `static/triagem-videos.json`, capítulos indicados pelos canais e duração confirmada quando disponível; nenhuma aprovação audiovisual fictícia. A aula funciona sem vídeo e não carrega player externo automaticamente.

## Carga horária
A meta histórica de 420 h é **planejada**, não produzida ou aferida. Inventário: 144 novas atividades, 32 aulas com planilhas iniciais/resolvidas, 20 experimentos e 10 casos profissionais existentes, 14 provas de 12 itens. Não somar novamente versões ou links para o mesmo material. O catálogo aprovado contém 13 trechos distintos, total deduplicado de 984 s (16 min 24 s), por metadados de início e fim; isso não equivale a tempo de aprendizagem. Novos vídeos pendentes não entram nessa conta. Não há dados de tempo ativo de alunos humanos; aferição de duração e eficácia, além de matriz por conceito individual, seguem pendentes.

## Persistência e rollback
Chave versionada `obramatch.academia.competencias.v1`, restrita ao navegador, exportação voluntária; não migra nem sobrescreve notas, projetos, cadernos ou outras chaves. Para rollback criar PR revertendo o merge correspondente (`git revert -m 1 SHA_DO_MERGE`), sem excluir armazenamento, testar e confirmar `/versao` após o deploy. Não usar reset ou force push.
