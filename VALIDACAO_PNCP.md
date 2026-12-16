# PNCP · uso de códigos SINAPI em contratações públicas

## Endpoints (manual do PNCP)
| Uso | Endpoint | Tipo |
|---|---|---|
| Listar contratações publicadas | `https://pncp.gov.br/api/consulta/v1/contratacoes/publicacao` | API de consulta |
| Listar anexos da contratação | `https://pncp.gov.br/api/pncp/v1/orgaos/{cnpj}/compras/{ano}/{seq}/arquivos` | API PNCP (arquivos) |
| Baixar o documento | campo `url` devolvido pela lista de anexos | Download de documento |

## Regras de extração (scripts/pncp_coleta_anexos.py)
- A linha precisa dizer SINAPI e não citar outro banco (ORSE, SICRO, SEINFRA, EMOP, próprio etc.).
- O código precisa existir no catálogo oficial (espelho do ZIP da CAIXA, SHA-256 conferido).
- A unidade da linha tem de ser a do catálogo; a linha precisa ter quantidade e preço (exclui catálogos anexados).
- Documento com muitas linhas SINAPI e quase nenhuma quantidade é tratado como banco de custos e ignorado.
- Cada contratação conta uma vez por código; contratação já processada nunca é recontada.

## Automação
- `pncp-indicadores.yml` roda todo dia e grava só números agregados em `pncp.json` (branch `pncp-dados`). Nenhum documento é copiado.
- `/api/pncp/uso?uf=PE` e `/api/pncp/uso?codigo=87878`. Na busca SINAPI, cada código mostra em quantas licitações aparece e a lista é ordenada por uso.

## Primeira coleta (16/12/2026, janela 15/12)
50 contratações vistas, 25 triadas pelo objeto, 94 arquivos lidos, 9 contratações com planilha SINAPI válida (PE, MS, CE, SP, PR, RS, SC), 241 códigos. Descartes: 415 por unidade divergente, 81 sem quantidade, 19 código fora do catálogo, 5 outro banco.

## Limitações
- Amostra em formação; não representa o universo do PNCP. Tendência regional só fica confiável com meses de coleta.
- A triagem pelo objeto pode deixar passar contratações de engenharia com objeto genérico.
- Planilhas escaneadas (imagem) não são lidas.
