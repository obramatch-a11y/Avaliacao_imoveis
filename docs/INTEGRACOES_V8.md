# Integrações — revisão V8 (17/12/2026)

Escopo: Google (login), IA e Licitações (PNCP). SINAPI e CUB já estão resolvidos e ficaram fora desta revisão.
Nenhuma credencial foi usada, criada ou exposta. Nenhuma chamada paga ao provedor de IA foi feita.

## Verificado de verdade (produção, somente leitura)
| Verificação | Resultado |
|---|---|
| `GET /auth/config` | login Google configurado, cofre disponível, IA da plataforma ativa, sem usuário na sessão |
| `POST /auth/google` com credencial falsa | 401 "Não foi possível confirmar o login com o Google." (não cria sessão) |
| `GET /auth/ia` sem sessão | 401 |
| `POST /api/ia/extrair` sem sessão | 401 (pedido recusado antes de qualquer chamada ao provedor) |
| `POST /api/ia/texto` tipo inválido | 422; tipo válido sem sessão: 401 |
| `GET /api/pncp/painel` | 200, ~1 s; tela Licitações carrega "42 contratações · 1208 códigos SINAPI", base identificada e com data (SHA-256) |
| PNCP, consulta pública direta | 200 |

## Simulado (pytest, com monkeypatch/fixtures; não conta como integração validada)
- Login Google completo (verificação do token), cofre e chave de IA do usuário, limites por pessoa e global, reserva de provedor: `test_conta_ia`, `test_ia_plataforma`, `test_ia_reserva`, `test_ia_extras` (respostas simuladas do provedor).
- PNCP coleta, anexos, indicadores e vínculos: `test_pncp_*` (fixtures gravadas, sem rede).

## Não testado (exige conta, custo ou consentimento)
- Login real com uma conta Google e a criação de sessão.
- Resposta real do provedor de IA (consome cota) e a gravação real de chave no cofre.
- Sincronização com o Google Drive.

## Privacidade das fotos
- As fotografias do imóvel avaliando ficam só no navegador (IndexedDB) e nunca vão ao servidor nem a IA.
- `POST /api/ia/fotos` aceita apenas URLs públicas `https` de fotos de anúncios de amostras, até 3, e só por ação do usuário na amostra.
