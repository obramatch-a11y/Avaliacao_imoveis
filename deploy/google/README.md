# Homologação Google — ObraMatch Avalia (sem corte do Render)
**Preparação técnica, não publicação.** Não criar, habilitar faturamento, conceder IAM, modificar DNS ou desativar Render por este roteiro sem validação explícita de custo e acesso. Nenhum segredo no Git.

## Arquitetura
- Firebase Hosting: publica apenas a pasta estática versionada, encaminha os outros caminhos ao Cloud Run pelo mesmo domínio. As aulas livres ficam acessíveis quando o serviço dinâmico não responde; links/API dependentes do servidor não ficam garantidos.
- Cloud Run: container existente, porta dinâmica PORT (8000 como padrão no Render), /healthz sem I/O. Serviço piloto `obramatch-avalia-homolog`, região us-central1. Não trocar domínio/produção; confirmar origem OAuth da homologação.
- Login e Firestore: manter Google Identity Services e o MESMO projeto Firestore, UID (sub), chaves e esquema existentes. Não migrar cópias nem criar novo banco. `OBRAMATCH_FIREBASE_HOSTING=1` muda apenas o cookie da instalação de homologação para `__session` (exigência do proxy). Login e desembarque na nova origem exigem autenticação novamente. A chave SESSION_SECRET existente também cifra valores: preservar com armazenamento seguro, sem imprimir ou regenerar. Não copiar segredos do Render por chat, arquivos do repositório ou logs. Validar por conta de teste e projeto sintético.
- Progresso local e IndexedDB dependem da origem. Antes do corte, oferecer backup/exportação na URL antiga e testar importação na nova; confirmar sincronização de caderno/projetos antes de apagar qualquer recurso. O banco de exercícios livre é separado/local: exportação existente não significa importação implementada. Não prometer migração automática.
- Trabalhos de coleta mantêm estado em memória e executam asyncio após retorno HTTP. Cloud Run em cobrança por requisição não garante CPU fora de uma requisição e pode substituir instância; usar um único container piloto não garante afinidade/durabilidade. Antes do corte, refatorar/validar uma fila persistente ou execução síncrona apropriada, testar recuperação, limites do proxy Firebase e tarefas longas. Não ativar instâncias mínimas pagas.

## Preparação local
`python deploy/google/preparar_hosting.py` gera `deploy/google/public` apenas a partir de arquivos versionados em static. Não publica. Configuração `deploy/google/firebase.json` é destinada a um serviço piloto já existente; o projeto e site reais devem ser confirmados no console. Não executar Firebase deploy em projeto padrão ou existente sem conferir o alvo; publicar inicialmente em canal de prévia.

## Controle de custo
O Cloud Run tem franquias, mas exige conta de faturamento; limites de instâncias e alertas não formam um teto de gastos. Artifact Registry, build, tráfego, Firestore e Firebase Hosting têm franquias distintas. Verificar quotas compartilhadas no projeto; preferir piloto Free Trial elegível e não converter para conta paga sem autorização. Se custo zero absoluto for obrigatório e não houver faturamento elegível sem cobrança automática, manter execução somente local e não provisionar Cloud Run. Não mudar o plano Firebase de Spark para Blaze sem autorização específica.

## Aceitação antes de qualquer corte
1. Confirmar projeto existente, faturamento, IAM mínimo e ausência de custos adicionais previstos.
2. Validar container, /healthz, /versao e correspondência de commit; não reutilizar segredos de produção para pilotos sem proteção.
3. Implementar mecanismo de migração de armazenamento local com exportação/importação e teste de isolamento.
4. Testar login real por origem autorizada, cookies, dados antigos somente por ação controlada de leitura e conta própria; não expor cofre.
5. Validar tarefas assíncronas, custos/SINAPI, planilhas, regressões, Academia e mobile; testar despertar após 15 min e após mais de 1 hora.
6. Registrar evidências de estabilidade e custos. Só então decidir corte e DNS. Rollback: manter URL Render, projeto original e dados intactos; restaurar encaminhamento anterior se houve corte. Não apagar instâncias/dados.

## Referências oficiais
- https://cloud.google.com/run/pricing
- https://cloud.google.com/run/docs/container-contract
- https://firebase.google.com/docs/hosting/cloud-run
- https://firebase.google.com/docs/hosting/manage-cache
- https://firebase.google.com/docs/hosting/full-config
- https://cloud.google.com/billing/docs/how-to/budgets
