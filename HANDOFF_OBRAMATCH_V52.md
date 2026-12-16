# Handoff ObraMatch Avalia V5.2 · 15/12/2026

## Estado
- `main`: PR #5 integrado (d0b254b) e, depois, o PR com este arquivo.
- Produção: `/versao` ainda mostrava 3b409df cerca de 30 min após o merge do PR #5. Verificar o deploy no painel do Render.
- CI `Validar estação profissional`: aprovada em d0b254b.

## Entregas
| Entrega | Classificação |
|---|---|
| Espelho SINAPI (app/sinapi_espelho.py) | Implementada parcialmente. Release `sinapi-espelho` sem arquivos |
| Coleta automática pelo GitHub | Bloqueada: CAIXA responde 403 ao executor (run 49686927354) |
| CUB arquivo histórico (BA, CE, GO, PE, PR, SP, nov/2026) | Implementada e validada localmente |
| Shapiro-Wilk e Anderson-Darling | Implementada e validada localmente |

Testes: 642 Python aprovados e 5 pulados; 90 JavaScript aprovados e 1 pulado. Testes de navegador não executados.

## Pendências e bloqueios
1. Deploy no Render e teste de `/versao` e da consulta SINAPI 2026-11 PE/SD/C.
2. Anexar à release `sinapi-espelho` os ZIPs 2026-09, 10, 11 e `manifesto.json` (upload binário bloqueado na sessão). Gerar com `python -m scripts.espelhar_sinapi PASTA` numa rede que a CAIXA atenda. Subir os ZIPs antes do manifesto.
3. CUB: AL, AP, DF, ES, PB, RJ, RO, SE, MG e CBIC exigem liberar os hosts na rede da sessão. AC, AM, MA, MT, MS, PA, PI, RN, RR, RS, SC, TO sem adaptador direto.
4. Laboratório: termos de interação não localizados no código.
5. Não iniciados nesta rodada: PNCP (API de consulta respondeu 200), Orça, método evolutivo, Academia, Professor, auditoria normativa, redesign.

## Fontes
CAIXA (SINAPI) e Sinduscons de BA, CE, GO, PE, PR e SP.

## Próxima ação
Confirmar o deploy e anexar os arquivos à release.

## Atualização 16/12/2026
PR #6 integrado (2d64cd4). Arquivo CUB ampliado para 22 UFs (VALIDACAO_CUB.md); faltam AL, SE, MS, RS, TO. Produção seguia em 3b409df: o Render não está publicando os merges sozinho.

## Produção confirmada · 16/12/2026 01:10 (Recife)
`/versao` = 6e0d1533 (captura de tela do André). O Render publica os merges. A nota anterior de que não publicava estava errada: a leitura vinha de cópia guardada. A release `sinapi-espelho` seguia sem arquivos. Falta testar em produção a consulta SINAPI e o CUB arquivado.
