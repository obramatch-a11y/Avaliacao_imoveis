# ObraMatch Avalia V3 · primeira entrega de 13/12/2026

Base publicada 6d85621. Preservados o servidor, a estrutura dos projetos, as fórmulas e as regras normativas. Campos adicionais nos resumos de novos modelos identificam escala, população e diagnósticos. Modelos antigos continuam legíveis. Para retornar à versão anterior, reimplantar a base e preservar os arquivos JSON exportados. Não limpar o navegador.

## Evidência visual

Em cada comparação, a coluna esquerda mostra a base e a direita mostra a revisão. A linha superior mostra projetos e a inferior mostra o curso. No painel de análise, a linha superior contém cartões e diagnóstico. A inferior contém gráfico e simulação. Os dados são sintéticos.

- [Antes e depois em 390 px](antes-depois-390.jpg)
- [Antes e depois em 1366 px](antes-depois-1366.jpg)
- [Análise em 390 px](analise-390.jpg)
- [Análise em 1366 px](analise-1366.jpg)
- [Fontes e decisões de design](REFERENCIAS.md)

## Auditoria

O fluxo principal usa templates/base.html, base.css, obramatch-avalia.css, decisao.css e os scripts de banco, núcleo, gráficos, grade, copiloto, revisão urbana, módulos e nuvem. A Academia usa estudo.html, aulas.js, trilha.js e estudo.js. A residência permanece separada dos registros profissionais. A camada estacao organiza o shell e compartilha os tokens existentes. As duas folhas principais já continham 36 ocorrências de !important. Esta entrega não acrescenta outras.

- P0 potencial. Eventos acumulados em retornos à tela podiam repetir ações ou alterar o projeto errado. Os eventos de projetos, variáveis e grade passaram a ficar associados aos elementos da tela. A seleção do papel de uma variável mantém o foco e substitui o manipulador anterior.
- P1. Clique distante selecionava ponto e a diagonal podia distorcer diferenças. Agora usamos coordenadas de tela, tolerâncias de 10 px e 22 px para toque, e área quadrada com limites iguais nos gráficos de identidade. Resumos de modelos sinalizam bases e escalas incompatíveis ou desconhecidas.
- P2. A tabela de fontes alargava a página de configurações. A rolagem agora fica na tabela. Os campos de especificação e a comparação de cenários mudam de disposição no celular. Há navegação inferior, busca, cartões paginados e acesso ao inspetor.
- P3. Novos exercícios, favoritos da trilha guiada e leitura de dispersão com controle interativo. As notas anteriores permanecem na mesma chave local.

## Matriz de gráficos

| Grupo da solicitação | Estado nesta entrega | Utilidade e condições | Próxima prioridade |
| --- | --- | --- | --- |
| 01–10 | Preservadas dispersão, grupos e análises anteriores. Cobertura parcial | Comparar pares e grupos com observações válidas | P2 verificar matriz de dispersão e séries datadas |
| 11–13 | Observado, ajustado e resíduos interativos | Escala do modelo, identidade com eixos iguais, diferença observado menos ajustado | P1 verificar padrões em amostras externas |
| 14–20 | Q-Q anterior, escala × localização adicionada | Raiz do módulo do studentizado interno contra ajuste. Não é teste de variância | P1 gráficos parciais e resíduos por regressor |
| 21–23 | Cook, alavancagem e visão conjunta | Triagem por 4/n e 2p/n, sem decisão automática | P1 ampliar testes de degenerescência |
| 24–27 | Previsão por retirada e simulação unitária | Reajuste pela API com remoção por ID em uma cópia. Conferir comparabilidade dos regressores | P1 DFFITS, DFBETAS e curva de impacto para todas as retiradas |
| 28–35 | Curvas, elasticidade e IC existentes. Comparação de IC e predição por retirada | Conferir transformação e extrapolações | P2 cenários multivariados |
| 36–40 | Destaca o elemento escolhido na distribuição geográfica existente quando há coordenadas | Geografia exploratória | P2 mapa de resíduos e análise espacial |

## Como reproduzir

Em ambiente isolado com dependências do projeto e Playwright, definir PYTHONPATH=. e CHROME para o executável Chromium. Executar python -m pytest -q e, com Python, os scripts tests/e2e/modulos_v3.py, v3.py, tempo_modelo.py, audit_mobile.py e residencia.py. O diretório /tmp/screens recebe as capturas. TestClient fornece as páginas e a API ao navegador. Os testes não exercitam contas externas ou serviços pagos.

A varredura dos módulos registrados com projeto novo em 320, 360, 375, 390, 393, 412, 430, 768, 1024, 1366, 1440 e 1920 px não registrou exceções de página ou excesso de largura no documento e na área principal. A inspeção visual foi amostral. O teste de interação cobriu importação pelo código CSV, seleção, regressão, área vazia, simulação, ficha, cartões e tema. Em 390 e 1366, cobriu ainda downloads, dois modelos salvos, recuperação, favoritos, as dez questões extras e o exercício gráfico. A validação da residência e da trilha anterior percorreu dez larguras.

## Limites

Permanecem verificações em aparelhos físicos, leitor de tela, contraste de todos os estados, documentos finais, recuperação após falha real de armazenamento, sincronização integral com mapas, seleção múltipla, zoom e panorâmica, currículo completo por aula e validação profissional. A matriz é preliminar. Não há certificado de conformidade ou comparação de superioridade. O catálogo da ABNT não foi confirmado neste incremento. Nenhum grau definitivo novo foi implementado. O plano do Render e métricas reais de usuários dependem de telemetria. Não houve migração.
