# Handoff ObraMatch Avalia V5.2 · atualizado em 16/12/2026

## Estado real
- `main` publicado automaticamente pelo Render (autoDeploy). Confirmado em produção: `/versao` devolveu o commit do merge; o deploy anterior (`cfb5ca5`) respondeu HTTP 200.
- Consulta de aceite do SINAPI, em produção: `/api/custos/caixa/referencias?competencia=2026-11&uf=PE&regime=SD&tipo=C` → 10.757 composições, 8.550 com preço, SHA-256 `a0cc876c…4969c5` (igual ao ZIP oficial), `origem=espelho_oficial`. André confirmou o resultado no navegador em 16/12.
- Testes: 657 Python aprovados (5 pulados); 90 JavaScript aprovados (1 pulado). Testes de navegador em 320/360/390/430/768/1366 px **não executados**.

## Como o SINAPI chega ao servidor (cadeia de contingência)
1. CAIXA direto (a CDN da CAIXA recusa servidores fora do Brasil; Render e GitHub Actions ficam nos EUA).
2. Ponte em São Paulo: Edge Function `sinapi-sondagem` no Supabase (`sa-east-1`, projeto `sbmqwvalqdhqsslioezk`). Só repassa endereços SINAPI de `www.caixa.gov.br` e trata o desafio 302 com cookie. Usada por 1 h depois de um 401/403. Variáveis `SINAPI_PONTE_URL` e `SINAPI_PONTE_CHAVE` (chave pública publicável). A função `sinapi-ponte` é uma cópia sem uso (IP de saída recusado pela CAIXA) e pode ser apagada.
3. Espelho oficial: ZIPs originais na branch órfã `sinapi-dados` (fora do Docker), com `manifesto.json` e SHA-256 conferido. O workflow `espelhar-sinapi.yml` coleta diariamente (17:41 UTC) e nunca sobrescreve. Origem exibida: `espelho_oficial`.
4. `sinapi_reserva` (`reserva_verificada`).
Nunca se apresenta cópia como dado ao vivo; a origem sempre aparece na resposta.

## Incidente de 16/12 (≈10:40 a 11:15, Recife)
O site ficou fora do ar. A ponte fez a página oficial do SINAPI chegar ao app e a expressão regular quadrática de `parse_catalogo` travou a CPU (0,15) do Render. Corrigido por leitura linear (`_links_zip`, PR/commit `cfb5ca5`) com teste de regressão (`test_catalogo_grande_e_linear`). Lição: o código de fallback só roda quando a fonte responde; testar com páginas grandes. Não confiar em WebFetch para estado de produção (cópia em cache e robots); usar curl.

## Entregas
| Entrega | Classificação |
|---|---|
| SINAPI: ponte SP + espelho + reserva | Implementada e validada em produção |
| Coleta diária do espelho (GitHub Actions) | Implementada e validada (2026-09, 10, 11); 2026-12 ainda não publicada pela CAIXA |
| Correção do travamento (regex quadrática) | Implementada e validada em produção |
| CUB: arquivo histórico com selo de cópia (25 UFs, 28 boletins) | Implementada e validada localmente |
| CUB-RS e CUB-MS diretos, MG direto em nov/2026 | Implementada e validada localmente; em produção após o deploy |
| CUB-SE: leitura direta (19 projetos, parcelas conferidas contra o total) | Implementada e validada localmente; em produção após este deploy |
| Shapiro-Wilk e Anderson-Darling | Implementada e validada localmente (scipy/statsmodels) |
| PNCP, Orça, método evolutivo, Academia, Professor IA, auditoria normativa, redesign | Não iniciados |

## CUB automático
- Robô diário `coletar-cub.yml` (10:23 UTC) roda `scripts/coletar_cub.py`: consulta as 27 UFs no site do Sinduscon e na CBIC, fica com o boletim mais novo, nunca troca por um mais antigo nem apaga em caso de falha, e grava `cub.json` (com histórico de 24 meses) na branch `cub-dados`.
- `/api/custos/cub` entrega primeiro esse dado pronto (resposta imediata). Se a fonte ainda não publicou o mês esperado, a resposta traz `aviso_competencia` (ex.: "Boletim mais recente publicado pela fonte: março/2026") e a tela mostra o aviso. Sem GitHub, usa a reserva `app/cub_arquivo.json`; só então tenta a fonte ao vivo.

## CUB: cobertura
- Direto: AP, BA, CE, DF, ES, GO, MG, MS, PB, PE, PR, RJ, RO, RS, SE, SP (16).
- Via CBIC: AC (2026-03), AM, MA, MT, PA, PI (2026-09), RN (2026-08), RR, SC. AC, PI e RN não publicam CUB em site próprio.
- AL: site atrás de verificação de navegador (Cloudflare). Leu em 15/12, hoje 403. Ponte SP para AL aguardando autorização.
- TO: site oficial só com registro demonstrativo; CBIC não lista TO. Sem valor.
- Total: 25 de 27 UFs com boletim oficial (arquivo com 28 boletins).
- Lição do SE: o site recusava o User-Agent genérico da biblioteca (403) e aceita um identificado (`ObraMatchAvalia/5.2 (…)`); o cliente HTTP do CUB agora se identifica assim. Não é imitação de navegador.

## Pendências
1. Conferir em produção `/api/cub/boletins?uf=SE` depois do deploy.
2. Atualizar competências antigas (AC, RN, PI, MG) quando as fontes estiverem acessíveis.
3. AL (ponte SP aguardando autorização) e TO (aguardar publicação real no site oficial).
4. PNCP (API de consulta respondeu 200), Orça, método evolutivo, Academia e Professor IA, auditoria normativa, redesign e testes nos 6 tamanhos de tela.
5. Laboratório: termos de interação não localizados no código.
6. Opcional: apagar a função `sinapi-ponte` no Supabase; religar o coletor quando a CAIXA publicar 2026-12.

## Regras mantidas
Sem dados inventados, sem preço ausente virando zero, sem evasão de bloqueios, sem serviços pagos, sem expor chaves, BYOK e local-first.

## Fechamento (2026-12-16)
Validado em produção (commit 8a0809e): SINAPI via transcrição oficial (4,9 s), CUB automático (25/27 UFs, aviso de competência), PNCP (/api/pncp/uso), guia do laboratório (/api/laboratorio/guia), evolutivo com memória de 10 etapas, 16 lições da Academia, Professor IA (/minhasduvidas, /planodeestudos), matriz normativa V01–V20, auditoria visual 21 módulos × 6 larguras (0 problemas). Workflows CUB, PNCP e espelho SINAPI executaram com sucesso no GitHub.
Parcial: Academia (casos 10 em [~], horas não medidas), Professor IA com provedor real e login não testado.
Bloqueado por terceiros: AL (Cloudflare em sinduscon.fiea.com.br; depende de autorização para relé em SP, que pode continuar bloqueado — hoje fica importação de PDF); TO (site só publica registros demonstrativos; vigia pronto).

## 16/12/2026 · Continuidade V5.3

- AL. A página oficial respondeu sem relé nesta sessão. O índice também reconhece julho, agosto e setembro sem ano no nome. Onze boletins na reserva, janeiro a novembro de 2026, conferidos pelo R8-N da página 4 via pdftotext. Janeiro CSL16-N e agosto R8-A foram omitidos por grafia ambígua no original. Cobertura do arquivo de contingência de 26 UFs, distinta da coleta recorrente. A rota /api/custos/cub entrega a reserva identificada e tenta atualizar AL em segundo plano.
- TO. A página apresentou somente demonstrativos. Vigia preservado.
- Professor. Agora são duas aulas por módulo, 32 no total. A segunda inclui simulação, Excel, interpretação, correção e recuperação. Cronômetro voluntário por aula no caderno cifrado. Usar Parar e salvar antes de sair. Não extrapolar tempo individual para a duração do curso. Ainda faltam piloto, revisão técnica e pedagógica e validação autenticada com o provedor.
- Escritório virtual. Anexos gráficos ligados às quatro variantes de cada um dos dez casos, com roteiro de revisão. Croqui esquemático no terreno. Parecer livre exige avaliação humana.
- Testes locais. 679 Python aprovados e 5 ignorados. Node 110 aprovados e 1 ignorado. Consultar o SHA publicado em /versao antes de atribuir evidências à produção.

## Professor · continuidade e sincronização

O login Google abre o caderno automaticamente. O provedor respondeu em produção no teste de data-base da versão 324f4de. A frase original continua necessária para cadernos antigos, que permanecem locais.

O caderno Google guarda o envelope AES-GCM em chaves_usuario/{sub}/academia/professor no Firestore, com cópia local e controle de versão por updateTime. A chave depende de SESSION_SECRET. Planejar migração antes de alterar esse segredo. O servidor pode derivar a chave. Bloquear acesso direto pelo cliente ao Firestore. O limite de requisição é de 950.000 bytes. O botão de remoção local preserva a nuvem.

A sincronização ocorre ao abrir a Academia e salvar o caderno. Após falha, usar Sincronizar agora ou reabrir. A retomada da rede tenta sincronizar quando possível. Em conflito, exportar antes de escolher uma das versões. O escopo exclui projetos, prática PRESS separada e Escritório virtual.

## Projetos e bases amostrais · sincronização

Após o login, o app usa um IndexedDB por conta. Os bancos de teste anteriores ficam na área local anônima, sem migração. Ao trocar de conta a página recarrega. A Academia também abre sem projeto.

Projetos novos, cópias, importações, edições e arquivamentos sincronizam o JSON completo da avaliação, inclusive amostras. O banco de referências no dispositivo é alimentado pelos projetos recebidos. O cache de fotos, o histórico independente do CUB e as coleções avulsas do banco local não fazem parte desse JSON. Manter os backups exportados.

O navegador comprime com gzip e cifra com AES-GCM. A chave depende de SESSION_SECRET e do sub Google. Planejar migração antes de trocar o segredo. O servidor deriva a chave. A cópia local do projeto permanece em IndexedDB sem cifra. O limite de envio é 8 milhões de bytes em base64, cerca de 6 MB comprimidos. Gravação atômica em chaves_usuario/{sub}/avaliacoes/{id} e blocos com precondição de versão do Firestore. Bloquear acesso direto de clientes a essas coleções.

A seção Projetos mostra pendências, atualização manual e conflitos. Manter as duas versões cria uma cópia da edição local antes de carregar a remota. Remover do dispositivo não apaga da nuvem. Para recuperar, usar Recuperar cópias da nuvem. A retomada de alterações pendentes ocorre na abertura ou reconexão. Antes de sair do dispositivo, verificar a confirmação na tela Projetos.

## 16/12/2026 · Conferência urbana, Academia e Orça

- Conferência urbana. O painel separa valor adotado, arredondamento e arbítrio. Calcula intervalos simulados por objetivo em escala original e exporta a ficha TXT. A auditoria integral segue pendente. Ver AUDITORIA_NORMATIVA.md.
- Academia. Roteiro de entrega para cada um dos 16 módulos, com acesso aos dez casos. O Professor prioriza recuperação e revisões e adapta a ênfase conforme os erros. Carga prevista de 420 h sem validação por turma. Ver CURRICULO_ACADEMIA.md.
- Orça. A planilha XLSX atualiza o aviso de custo ausente e evita divisão por zero no peso de serviços. O buscador distingue ambiente e ação. Resultados em VALIDACAO_BUSCA.md.
- Laboratório. I de Moran comparado com matriz NumPy em três vizinhanças. Adicionados controles sobre índices inválidos, coordenadas e permutações.
- Revisão visual. O teste anterior tentava abrir um projeto antes de salvá-lo. Agora cria um projeto pelo botão e exige o módulo ativo. Em 21 módulos e seis larguras, as verificações de rolagem horizontal, controles com altura inferior a 32 px e luminância do fundo passaram. Isso não substitui teste de acessibilidade ou uso em aparelhos físicos.
