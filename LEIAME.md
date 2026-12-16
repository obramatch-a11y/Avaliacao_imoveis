# Dados do CUB/m² (coleta automática)

`cub.json` é gerado diariamente pelo workflow `coletar-cub.yml` (branch `main`).

- Só fontes oficiais: site do Sinduscon de cada UF ou portal da CBIC (cub.org.br).
- `ufs`: boletim mais recente publicado por UF, com competência (`mes`), fonte, URL e SHA-256.
- `historico`: até 24 competências por UF.
- `falhas`: UFs cuja consulta falhou na última rodada; o boletim anterior é mantido.
- Um boletim nunca é trocado por outro mais antigo.
