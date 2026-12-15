# Formato de backup do projeto (versão 3)

Arquivo JSON, UTF-8, gerado em *Exportação → Backup do projeto*. É uma cópia integral do projeto; não é a exportação da matriz estatística (CSV/XLSX).

```json
{
  "formato": "inferencia-estatistica-backup",
  "versao": 3,
  "esquema_projeto": 1,
  "exportado_em": "2026-11-28T16:00:00.000Z",
  "aplicacao": { "commit": "0541a9d" },
  "integridade": { "algoritmo": "SHA-256", "projeto": "<hex do SHA-256 de JSON.stringify(projeto)>" },
  "projeto": { "id", "nome", "params_originais", "meta", "amostras": [ … ], "variaveis": [ … ],
               "matrizes", "visoes", "colecoes", "colunas", "historico_projeto", "..." }
}
```

O objeto `projeto` contém: identificação, parâmetros originais da coleta (imutáveis), base amostral com valores originais (`_orig`) e corrigidos, seleções (`usar`), variáveis personalizadas e codificações, matrizes, observações técnicas, histórico de alterações e URLs/metadados das fotografias. Imagens não são armazenadas no backup.

## Anexo opcional: histórico do CUB (desde 15/12/2026)
Quando o navegador tem histórico CUB guardado (aba Custos → "Guardar no histórico"), o backup leva também
`"anexos": { "cub_historico": { "tipo": "om-cub-historico", "versao": 1, "sha256": "<SHA-256 de JSON.stringify(registros)>", "registros": [ … ] } }`.
O anexo fica fora do hash do projeto e tem soma própria; a versão do formato continua 3 (leitores antigos ignoram a chave).
Na importação o histórico é **mesclado** com o do navegador pelas mesmas regras do painel: registro igual é ignorado, conflito não sobrescreve, registro inválido é rejeitado. Soma divergente ou anexo malformado fazem o anexo ser ignorado, sem impedir a importação do projeto.

## Importação (validações)
- tamanho máximo 50 MB e 20.000 amostras; JSON válido; `formato` e `versao` (2 a 3) reconhecidos;
- a soma SHA-256 deve coincidir (versão 3); a versão 2 (`inferencia-estatistica-projeto`) é aceita sem verificação de integridade;
- cada amostra deve ser objeto com `id`; `variaveis` deve ser lista; chaves `__proto__`, `constructor` e `prototype` são descartadas;
- o projeto é gravado como **cópia nova** ("(importado)"), sem sobrescrever projetos existentes.

## Armazenamento local (IndexedDB `ie2-db`, esquema 1)
`proj` (projetos), `kv` (índice, banco de imóveis, meta) e `foto` (cache descartável de estados de URL, limite de 500). Preferências simples permanecem em localStorage. O armazenamento local pode ser apagado pelo navegador ou pelo usuário: não substitui backups.
