# V13 · redesenho (23/12/2026)

Arquivo de design: https://www.figma.com/design/KXVYxIZ8VJFVWCrzlVyrWH

- **Folha única de aparência**: `static/avalia-v13.css`. As folhas anteriores entram por `@import ... layer(legado)` no cabeçalho de cada página, então a V13 sempre prevalece. Exceção: declarações `!important` antigas. Novas regras visuais vão na V13.
- **Cor**: azul `#0A3D91` é ação e dado. Laranja `#FF6F00` marca só o imóvel avaliando (e a marca). Verde, âmbar e vermelho indicam situação.
- **Tipografia**: Archivo variável (`static/archivo.woff2`, licença OFL). Títulos com largura 108 a 118%, cabeçalhos de tabela com 90%, numerais tabulares.
- **Navegação**: `IE.ETAPAS` e `IE.etapas()` em `base-core.js` montam o menu lateral a partir de `IE.TABS` e `IE.SUB`. Módulo novo que não esteja em `ETAPAS` aparece em Entrega. Acima de 900 px as abas ficam ocultas; no celular valem o seletor e a barra inferior.
- **Início**: sem gráfico decorativo. Primeiro a ação (Nova avaliação), depois o projeto em andamento com progresso e a lista. Sem projeto, foto e as quatro etapas.
- **Formas**: seções separadas por linha, sem caixa dentro de caixa. Raio 7 em controles e 12 em blocos.
- Relatórios impressos não foram alterados: a V13 vale só em `@media screen`.

# Estação • V4

Usar o roteador IE.registrar, as abas existentes, o seletor móvel e a busca de estacao.js. Componentes novos limitados a .oficina. Ação primária azul #0A3D91, destaque #FF6F00, fundo #F5F7FA, superfície branca, texto #172033, fundo escuro #0B1F3A. Inter com alternativa do sistema. Alertas textuais e formulários rotulados. O contraste e a operação por leitor de tela ainda precisam de auditoria.

Teste de largura de página e conteúdo novo em 320, 360, 375, 390, 393, 412, 430, 768, 1024, 1366, 1440 e 1920 px. Ver evidencias/orca-390.png e evidencias/orca-1366.png. O ensaio não cobre todas as telas legadas, impressão, teclado virtual ou navegadores móveis físicos.
