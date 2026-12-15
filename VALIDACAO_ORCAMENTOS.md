# Reproduzir a verificação local

Instalar requirements.txt e, no ambiente de testes, numpy, scipy e playwright com Chromium. Usar Node 24. Executar na raiz.

~~~sh
python -m pytest tests/test_custos.py tests/test_v4_oficina.py -q
node --test tests/oficina.test.cjs
python -m uvicorn app.main:app --port 8835
~~~

Em outro terminal executar PYTHONPATH=. python tests/e2e/oficina_v4.py. CHROMIUM pode apontar para um executável local. Usar contexto descartável. As capturas em evidencias são de testes locais, sem dados profissionais.

Resultados de 15/12/2026 incluem 38 testes Python e 18 Node aprovados. Chromium percorreu 4 telas em 12 larguras. Testou XLSX, aceite, fórmula da planilha baixada, recarga, transferência, nota 7 e 10, registro de foto e bloqueio de transferência de recuperação.

## Contrato de importação

- Serviços usam Etapa, Código, Descrição, Unidade e Quantidade. Etapa e código são opcionais.
- Referências usam Código, Descrição, Unidade, Preço e Situação. Situação é opcional. Quando presentes, UF, Competência e Regime devem coincidir com os campos informados.
- CSV UTF-8 separado por ponto e vírgula, tabulação do Excel ou XLSX de uma aba sem fórmulas. Vírgula decimal. Códigos como texto. Recortes de até 3 MB, 500 serviços e até 300 mil pares de comparação. Não suporta separadores embutidos nem XLS binário.
- Subtotais identificados bloqueiam o lote. Revisar manualmente títulos, duplicatas e especificações. Preços ausentes não viram zero. Sem conversão dimensional. Aceite individual apenas para descrição normalizada coincidente e unidade compatível. Similaridade simples por termos, sem modelo generativo.
- Excel envia linhas ao servidor para geração em memória. CSV é local. BDI informado é cenário separado. Não há decomposição analítica, tratamento de ciclos auxiliares ou homologação de arredondamento contábil. A impressão usa o navegador.
