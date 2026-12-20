# AGENTS.md — calculosonline.com.br

> Memória do projeto para assistentes de IA (Claude Code, Codex, Cursor, Aider, etc.).
> Mantenha este arquivo atualizado quando decisões arquiteturais ou de escopo mudarem.

## Projeto
Plataforma de calculadoras online para o mercado brasileiro.
Stack: **Next.js + TypeScript** em monorepo **Turborepo**, com aplicativos **Tauri** (desktop), **TWA** (Android) e plugin **Google Apps Script** (Sheets).

## Arquivos-chave (documentação)
- [docs/Plano_Negocios_CalculosOnline.md](docs/Plano_Negocios_CalculosOnline.md) — plano de negócios completo
- [docs/PLANO_IMPLEMENTACAO.md](docs/PLANO_IMPLEMENTACAO.md) — fases, checklists e loops de retroalimentação
- [docs/IDENTIDADE_VISUAL.md](docs/IDENTIDADE_VISUAL.md) — espelho do Recibo Fácil + tokens + estrutura de pastas
- [prompts/](prompts/) — `sprint-*.md`: prompts de IA por sprint (0.1 a 2.4)
- [CHANGELOG.md](CHANGELOG.md) — funcionalidades entregues em produção, versionado por app (mesmo padrão do Recibo Fácil)
- [FEATURES.md](FEATURES.md) — lista numerada de features (`F1`, `F2`, ...), histórico + backlog, mesmo padrão do Recibo Fácil
- [dados/README.md](dados/README.md) — leituras de GSC, GA4, Clarity e concorrência (Serper) por API (F89); boletins em `docs/semanas/`
- [docs/roteiros/README.md](docs/roteiros/README.md) — canal "Calculos Online" no YouTube (F91): formato, regras dos vídeos (voz clonada do Paulo, **nunca rosto nem nome**; taxa e tabela fora da fala; sem nome de instituição) e pauta. Molde: `../recibofacil/docs/roteiros/README.md`
- [MEMORY.md](MEMORY.md) — diário de decisões/growth (o "porquê" por trás do Changelog/Features), mesmo padrão do Recibo Fácil. **Ao encerrar uma sessão com decisão de growth/negócio ou feature nova, atualizar `FEATURES.md`/`MEMORY.md` em vez de só crescer a seção "Estado atual das sprints" abaixo.**

## Projeto irmão — Recibo Fácil
- Localização: `/home/paulo/projects/next/recibofacil` (em produção em recibofacil.com.br)
- Stack visual: Next.js 16 + React 19 + Tailwind 3 + Inter Variable + Heroicons + Headless UI
- O calculosonline **reaproveita ~70% do sistema visual** do Recibo Fácil. Componentes a portar:
  `Header`, `Footer`, `Button`, `Input` (com máscaras), `Modal`, `Loading`, `Hero`, `HowItWorks`,
  `Features`, `Stats`, `Testimonials`, `FAQ`, `FinalCta`, `PageSeo`, `JsonLd`, `MicrosoftClarity`, `ErrorLogger`.
- **Não portar** (específicos de geração de PDF/login): `AuthContext`, `ExpirationBanner`,
  `A4Container`, `DocumentForm`, `SignatureField`, `WatermarkToggle`.
- **Decisão:** usar **Tailwind 3** (não 4) por compatibilidade com a base já existente do Recibo Fácil.

## Estrutura de pastas (definida no plano)
```
calculosonline/
├── packages/core/      — funções de cálculo TypeScript puras
├── packages/ui/        — componentes React reutilizáveis
├── apps/web/           — Next.js (site principal)
├── apps/android/       — TWA (bubblewrap)
├── apps/desktop/       — Tauri
├── apps/sheets-plugin/ — Google Apps Script
└── content/            — conteúdo editorial MDX
    ├── calculadoras/   — corpo de cada uma das 22 calculadoras
    ├── blog/           — posts do blog (F22); registry em `src/lib/blog.ts`
    └── hub/            — conteúdo do hub trabalhista (F58); registry em `src/lib/hubTrabalhista.ts`
```

## Fases do roadmap
- **Fase 0** (Sem 1–2): Setup monorepo + core engine + 5 calculadoras trabalhistas
- **Fase 1** (Sem 3–12): 20 calculadoras + SEO + PWA + Android + AdSense
- **Fase 2** (Sem 9–24): +30 calculadoras + Desktop Tauri + Plugin Sheets + afiliados
- **Fase 3** (Sem 25–52): 100+ calculadoras + API pública + liderança de nicho

## Stack técnica
- **Web:** Next.js 14+ App Router, SSG/ISR, Tailwind CSS 3
- **Core Engine:** TypeScript puro, funções exportadas, testado com Vitest
- **Android:** TWA via bubblewrap
- **Desktop:** Tauri (binário ~5–10MB)
- **Plugin Sheets:** Google Apps Script + clasp

## Preferências de colaboração
- **Idioma:** comunicação em **português (pt-BR)**.
- **Commits e PRs:** mensagens em pt-BR; seguir convenção `feat:`, `fix:`, `chore:` etc.
- **Quem commita/dá push é o Paulo.** Assistente deixa o working tree pronto
  (código + `FEATURES.md`/`CHANGELOG.md`/`MEMORY.md` atualizados, testes
  escritos) e para aí — não roda `git commit`/`git push` por conta própria,
  mesmo quando o pedido foi "implementar"/"vamos fazer". Confirmado
  explicitamente em 2026-08-13 e de novo em 2026-11-27 (*"Deixe registrado
  que commit só eu faço"*): também não oferecer "faço o commit?" no fim do
  trabalho; basta dizer que o working tree está pronto.
- **Resumir e pedir confirmação antes de executar qualquer pedido** (2026-12-13:
  *"antes de fazer qq pedido meu resuma o que é e peça confirmação"*). Vale até
  para itens com nome curto ("faça a proposta 2", "possibilidade 1"): explicar o
  que é, o que será feito, custo/esforço e decisões em aberto (com recomendação),
  e só começar depois do ok. Leitura e checagem para montar o resumo podem ser
  feitas antes; nenhum arquivo muda antes da confirmação.
- **Quem roda os testes é o Paulo** (2026-11-18: *"deixe registrado que os
  testes sou eu quem roda"*). Detalhe em "Regras de trabalho" abaixo.
- **Vídeo pronto: TODAS as informações de publicação vão na resposta do chat**
  (2026-12-01: *"deixe registrado SEMPRE coloque TODA as infos dos videos aqui"*).
  Nunca só "está no roteiro". Para o normal e para o Short, colar prontos para
  copiar: caminho do arquivo e da thumbnail, título, descrição **completa** (já
  com os capítulos do corte final e o link com UTM), tags, categoria/público/
  "Uso de IA", início da tela final no Studio, comentário fixado, vídeo
  relacionado e a ordem de publicação. O roteiro continua guardando tudo também.
- **Todo vídeo tem um post associado no site** (2026-12-01: *"Pensando em sempre
  ter um post associado ao vídeo"*): um post que já responde à mesma pergunta
  ou um novo. O roteiro nomeia o post no cabeçalho; no dia da publicação, o
  vídeo entra no post com `<VideoYouTube id="…" />` (F93) e no registro
  `apps/web/src/lib/videos.ts`. Post novo não repete a calculadora: responde à
  pergunta do vídeo e linka a calculadora. Exceção decidida pelo Paulo caso a caso: o vídeo
  na própria página da calculadora, com o mesmo `<VideoYouTube>` (V1 no Tesouro
  Reserva, 17/12/2026).
- **Código:** identificadores e comentários em inglês quando técnicos; comentários de domínio (regras CLT, INSS, IRRF) podem ficar em pt-BR.

## Regras de trabalho para assistentes (memória de IA)

> **Nenhum registro de IA fica fora do repositório** (decisão do Paulo, 26/10/2026).
> Toda regra, preferência ou aprendizado sobre como trabalhar neste projeto vai
> **aqui**; fatos e diagnósticos de growth vão no `MEMORY.md`. Nada em memória
> pessoal do assistente (`~/.claude/...`, memórias do Codex/Cursor etc.). O que
> existia lá foi trazido para esta seção em 26/10/2026 e apagado.

**Projeto base.** O Recibo Fácil (`../recibofacil`) é o projeto base deste:
antes de implementar qualquer coisa (UI, fluxo, SEO, analytics, processo),
ver como já foi feito lá e replicar o padrão. "Como fiz no Recibo Fácil" é
instrução literal de ir ler o código de lá. Onde procurar: `frontend/src/lib/seo.ts`
(`buildMetadata`), `frontend/src/components/seo/JsonLd.tsx`,
`frontend/src/app/sitemap.ts`, `frontend/public/llms.txt`,
`frontend/src/lib/faq.ts` e o `MEMORY.md` de lá. **Não copiar** o billing
(Mercado Pago): lá é freemium pago, aqui é gratuito com AdSense.

**Controles de processo.** `FEATURES.md` (o quê), `CHANGELOG.md` (como),
`MEMORY.md` (porquê), no mesmo formato do Recibo Fácil. Em projeto irmão novo,
oferecer o mesmo trio sem esperar pedido.

**Testes: quem roda é o Paulo** (18/11/2026, depois de uma suíte e2e completa
que o assistente deixou rodando em segundo plano na F70). O assistente
**escreve e atualiza** os testes (Vitest no `packages/core`, Playwright em
`apps/web/tests/e2e/`), mas **não executa** `pnpm test`, `test:e2e`,
`npx playwright test` nem `vitest`. Ao entregar, diz quais specs cobrem a
mudança e o comando exato, por exemplo
`pnpm --filter web exec playwright test tests/e2e/cliques-mortos.spec.ts`, e
lembra de apagar `apps/web/.next` antes quando for o caso (ver "Cache local do
Next" em Decisões técnicas). Typecheck e lint não são teste e continuam com o
assistente (rápidos, sem servidor). Se o Paulo mandar o resultado de um teste
que falhou, aí sim o assistente lê, corrige e devolve para ele rodar de novo.

**Commits.** Quem commita é o Paulo. Sugerir **um commit por feature**
(`feat: F<n> - <descrição>`); o agregado F38-F42 (20/08) foi exceção. O
`FEATURES.md` é montado cruzando `git log` com o `CHANGELOG.md`, e commit
agregado estraga essa fonte e impede reverter só uma entrega de motor.

**Toda informação factual se confere na fonte, e a página sempre linka a
origem** (pedido do Paulo, reforçado em 26/10/2026: "sempre linkar nas páginas a
origem da informação"). Vale para lei, tabela, prazo e feriado, e também para
taxa de mercado (Selic, CDI, IPCA → Banco Central), regra de produto (custódia →
B3, Tesouro Reserva → Tesouro Direto, garantia → FGC) e calendário da Receita.
Fonte de segunda mão (blog, notícia, banco) não serve. Antes de escrever,
ler o texto oficial e publicar o link. Origem:
na F72 os feriados escritos de memória tinham três erros; na F80 o INSS dizia
"100 pontos em 2026" (são 93/103); na F81 a tabela do IRPF não existia. Como
acessar daqui: o `WebFetch` no Planalto dá ECONNRESET e o gov.br (INSS,
Previdência, Fazenda) pede login, mas **`curl -A 'Mozilla/5.0'` funciona no
`planalto.gov.br` e no `gov.br/receitafederal`**, inclusive nos PDFs de
Perguntas e Respostas do IRPF (`pdftotext -layout`). Em 16/12/2026 o Planalto
passou a fechar a conexão também no `curl` comum e só respondeu com
`curl --http1.1 -A 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130'`. O
`tesourodireto.com.br` devolve 403 a qualquer acesso automático (curl e
WebFetch): o que só ele confirma não entra no texto sem o Paulo colar o trecho.
Dizer ao Paulo de onde veio o dado, sem esperar ele perguntar.

**Textos e FAQs com exemplo simples** (premissa de 26/10/2026). Toda resposta
que envolve valor leva um exemplo com número saído do motor ("R$ 1.000 por 12
meses viram R$ 1.113,44"), em frases curtas e sem jargão. Em 26/10 eram 205
perguntas, 109 sem exemplo (revisão em andamento, ver `MEMORY.md`).

**Foco em investimentos, com uma restrição** (26/10/2026). Paulo trabalha no
Bradesco, na área de investimentos, e por ora **não pode aparecer** no site
(planeja aparecer depois, como autor). Por isso: nenhuma página cita banco,
corretora ou fintech pelo nome em contexto de comparação ou recomendação (um
e2e trava isso nas páginas de investimento; "Caixa" na FAQ da poupança fica
porque é o termo da busca, não recomendação); o conteúdo é educativo, com o
aviso de que não recomenda produto; nada de autoria, foto ou cargo dele até ele
decidir.

**Referências de mercado** (Selic, CDI, IPCA) moram só em
`packages/core/src/investimentos/referencias.ts`, com a data da consulta. Para
atualizar: `curl "https://api.bcb.gov.br/dados/serie/bcdata.sgs.<432|4389|13522>/dados/ultimos/1?formato=json"`
(a TR, desde a F94, sai da série 226, período do dia 1º ao dia 1º, e se confere com a 195),
trocar valores e data, e regerar pelo motor os exemplos dos MDX de CDB, poupança
e Tesouro (os e2e de `investimentos-referencias.spec.ts` comparam texto e
calculadora) **e os do `apps/web/public/llms.txt`** (desde 13/12/2026 ele traz o
exemplo de cada página, que é o que a IA cita, e nenhum teste o confere). Fazer depois de cada reunião do Copom em que a Selic mudar.

**`dataAtualizacao` sempre atualizada** (Paulo, 27/11/2026: *"sempre
atualize"*). Toda entrega que muda uma calculadora (formulário, texto, motor,
relacionados, FAQ) leva, no mesmo trabalho, `dataAtualizacao` daquela
calculadora em `apps/web/src/lib/calculators.ts` para a data da entrega. É o
`<lastmod>` do sitemap (sinal de recrawl para o Google, que o IndexNow não
atende) e o selo de atualização na página. Origem: a F84 subiu com o lastmod de
26/10 nas três páginas que mudou, e precisou de um segundo deploy só para isso.
Post do blog: o mesmo, no `dataAtualizacao` do `blogRegistry`.

**IndexNow.** `pnpm --filter web indexnow [slugs ou /caminhos...]` (slug = calculadora; `/feriados`, `/blog/<post>` = caminho exato, desde 27/11/2026) (script
`apps/web/scripts/indexnow.mjs`, segredo em `apps/web/.env.local`). Nada dispara
sozinho, e só se roda **depois do deploy** (conferir em produção antes), senão
o Bing relê o conteúdo antigo. Atende Bing/Yandex, **não o Google**. A chave é
constante em `route.ts` de propósito (é pública por protocolo); o segredo é
`INTERNAL_API_KEY` na Vercel.

**Depois de todo deploy, avisar também o Google Search Console, e tudo pela API**
(Paulo, 17/12/2026: *"Avise tbm o Google Search Console"*, *"Deixe registrado"*
e *"No search console vc faz tudo pela api"*). O IndexNow não chega ao Google.
O assistente faz, logo depois do IndexNow: `node dados/sitemap-gsc.mjs` (reenvia
o sitemap; escopo `webmasters`, token próprio do projeto gravado pelo
`dados/autorizar.mjs`) e a **Inspeção de URL pela API** das páginas que mudaram
(`urlInspection/index:inspect`: indexada ou não, último rastreio), para dizer
ao Paulo em que pé cada uma está. Nada de passo manual no painel para o Paulo.
**"Solicitar indexação" não existe na API** para páginas comuns (a Indexing API
é só para vagas e transmissões ao vivo, e usá-la fora disso fere as regras do
Google): o sitemap reenviado com o `<lastmod>` novo é o sinal, e a inspeção
nos deploys seguintes mostra quando o Google leu.

**GSC, GA4 e Clarity: a leitura sai da API** (F89, 17/11/2026, porte do F284
do Recibo Fácil; comandos em [`dados/README.md`](dados/README.md)). Eu mesmo rodo
`node dados/semana.mjs` (boletim em `docs/semanas/<dia>.md`), `dados/gsc.mjs`,
`dados/ga4.mjs <leitura.json>` e `dados/clarity-dias.mjs`, **sem pedir export
ao Paulo**. Leitura nova vira um JSON em `dados/leituras/`. Validado contra o
export de 25/10 (GA4 3/3, GSC total e páginas iguais). Chaves só em
`~/.config/calculosonline/` (o OAuth e o Serper vêm do `~/.config/recibofacil/`,
porque são da conta, não do site); o Clarity tem token próprio e coleta diária
no servidor do Recibo Fácil (cron 00:10, desde 17/11/2026). Serper gasta
crédito dividido com o Recibo Fácil: rodar `dados/serp.mjs` ou
`semana.mjs --serp` só quando a análise de concorrência pedir. **Continuam
manuais:** BWT (é de onde vem o tráfego, ~60% das sessões em nov/2026), Semrush
(volume e KD) e o mapa de calor do Clarity.

**Raio-X semanal** (nome e escopo do Paulo, 27/11/2026: *"Inclua os outros itens no
Raio-X semanal e execute"*). Pedido como "faça o Raio-X" (ou "avaliação semanal"):
1. `node dados/semana.mjs --serp` → `docs/semanas/<dia>.md`, com 10 seções: (1) site
   no GA4, com robôs separados (Direct Brasil × exterior, "sessões de gente"); (2) IA
   e vídeo (sessões de assistentes; visualizações e sessões de cada vídeo de
   `dados/leituras/videos.json`); (3) Search Console; (4) indexação no Google
   (inspeção de URL de todo o sitemap, comparando com a rodada anterior); (5) Bing pela API
   do BWT (tráfego, páginas, consultas, rastreio; só o Desempenho de IA é export manual); (6) concorrência e
   posição no Google (Serper); (7) saúde, Clarity e velocidade (PageSpeed, 1×/mês,
   precisa de `PAGESPEED_CHAVE`); (8) acompanhamento das entregas
   (`dados/leituras/acompanhamento.json`); (9) calendário das próximas 6 semanas
   (`dados/leituras/calendario.json`); (10) leitura e propostas, escrita na sessão.
2. Ler junto o que for manual: Desempenho de IA do BWT e mapa de calor do Clarity em
   `gsc/`. Faltando, pedir ao Paulo com o passo a passo (está no próprio boletim).
3. Entrar nos concorrentes que estão acima (seção 6) para entender o que fazem
   bem, validar e pensar em melhorias (pedido do Paulo, 01/12/2026).
4. Escrever a seção 10: o que os números dizem, **até 5 mudanças** (hipótese,
   métrica, linha de base, data de leitura), a manutenção da vez e 1 a 5
   possibilidades novas. Mudança aprovada entra em `acompanhamento.json`.
5. Registrar no Diário do `MEMORY.md` **com os números brutos** e uma linha no
   "Ao voltar". Descontar as gravações e testes em produção listados no `MEMORY.md`.
O prompt para replicar o Raio-X nos outros projetos está em
[`docs/raio-x-semanal-prompt.md`](docs/raio-x-semanal-prompt.md).

**Raio-X ampliado: dois canais, palavras propostas, concorrentes e backlinks**
(19/12/2026). Pedido do Paulo (pelo chat do Claude, fora deste repositório, para
todos os projetos com Raio-X), com a regra *"preferência de custo mais baixo"*.
Detalha o passo 3 acima e não muda os limites do passo 4:
1. **Os dois canais (computador e celular).** A nossa posição sai do GSC separada
   por aparelho (dimensão `device`), por página e por consulta: é grátis e é a API
   que o boletim já usa. Quem aparece acima: o Serper só devolve computador; para
   o celular, conferência manual do Paulo ou uma API de SERP que aceite aparelho.
   No Bing (de onde vem a maior parte do tráfego), a leitura segue a do BWT.
2. **Palavras-chave propostas.** Palavra nova (calculadora, página ou ideia da
   seção 10) só vira proposta depois de três checagens: volume e dificuldade
   (Semrush, export do Paulo), quem está no top 10 (Serper) e se o site já aparece
   para ela no GSC e no BWT. Sem volume medido, dizer que a demanda não foi
   validada.
3. **Entrar nos concorrentes.** Em quem está acima: o que a página tem que a nossa
   não tem (campos da calculadora, memória de cálculo, tabela do ano, perguntas
   respondidas, dados estruturados, anúncios). Fica em `docs/concorrentes/`, nunca
   no site.
4. **Backlinks e links pagos.** Para os mesmos concorrentes: de quais domínios vêm
   os links, com qual âncora e para qual página; e os **indícios** de link pago
   (`rel="sponsored"`, seção de publieditorial, portal que vende pacote, a mesma
   âncora em vários portais na mesma época). Nenhuma fonte marca um link como
   pago: escrever "indício", com o motivo. Fonte de hoje: export de backlinks do
   Semrush, que o Paulo põe em `gsc/`. Registrar em `docs/concorrentes/`.
5. **Propor e monitorar.** As propostas seguem a seção 10 (hipótese, métrica, linha
   de base, data de leitura) e entram no `acompanhamento.json`; a posição por
   aparelho das palavras mexidas entra na leitura.

**Custo, nesta ordem:** (a) o que é grátis e já está ligado (GSC, BWT, ler a página
do concorrente); (b) o que já está pago (crédito do Serper, Semrush do Paulo por
export); (c) pago por uso, por último: DataForSEO (SERP com `device: mobile`,
volume de palavras e backlinks; sem mensalidade, recarga mínima de US$ 50). Conta
aberta pelo Paulo em 19/12/2026, com saldo dividido entre os projetos;
`node dados/dataforseo.mjs` mostra o saldo sem gastar. Assinatura nova (conector do Semrush,
Ahrefs) não entra sem decisão dele.
**No código:** o bloco 1 sai na seção 3 do `dados/semana.mjs` ("Computador ×
celular", F105, 19/12/2026). **Limite do GSC:** o total por aparelho é completo, mas
por página e por consulta as buscas anonimizadas somem (sobram ~10% das impressões
do site); com "Visível %" baixo, a posição por aparelho não representa a página.
**Ainda falta (cadastrar como F quando o Paulo pedir):** backlinks e SERP de celular;
da DataForSEO só há o acesso e o saldo. Até lá, o bloco 4 sai por export manual.

**Ciclo "avalie / leia a pasta gsc".** Desde o F89, começa pelo boletim da API
(acima), e a pasta `gsc/` fica para o que a API não cobre. Paulo põe exports de
BWT, Semrush e mapas de calor do Clarity (e, antes do F89, de GSC e GA4) em `gsc/`
(no `.gitignore`, sobrescrita a cada rodada; às vezes
em partes, em subpastas como `gsc/pasta-01/`, no meio da conversa). Ele espera:
diagnóstico cruzando as fontes, comparação com o estado anterior do
`MEMORY.md`, recomendações priorizadas (ele escolhe itens e manda executar) e
registro no Diário do `MEMORY.md` **com os números brutos**, porque o export
anterior não existe mais na rodada seguinte. Se faltar fonte, analisar o que
veio e pedir o resto numa linha. Cuidados de leitura:
- A janela de datas muda entre exports sem aviso: ler o cabeçalho
  `# Data de início` de cada CSV e preferir séries semanais.
- Posição média do GSC é média da janela (3 meses); para medir feature recente,
  pedir GSC filtrado por data.
- Clarity: datas vêm em **MM/DD** mesmo com rótulo em português; export logo
  depois de deploy costuma ser o Paulo testando; o painel Share of Authority
  (queries citadas por IA, ciclo de 7 dias) é keyword research real, ler sempre;
  o resumo de sessões do Copilot é qualitativo (números no fim são IDs).
- BWT → AI Performance é a mesma fonte do Share of Authority do Clarity, com
  série diária: preferir para medir IA.
- **Número idêntico no export geral de keywords do BWT em duas rodadas não prova
  zero impressão no intervalo** (erro de 25/10): para datar, só o relatório
  filtrado por página ou por data.
- Paulo não domina o BWT: ao pedir export, dar o passo a passo (menu → aba →
  período → Exportar). No Semrush ele se vira sozinho (Domain Overview, SERP,
  volume/KD) e manda print ou colagem.

- **"Confira este cálculo na sua calculadora" (F107, 19/12/2026):** calculadora nova já nasce com o passo a passo (`conferencia` no
  resultado do motor, montado com `conta()` de `packages/core/src/utils/conferencia.ts`). As regras estão no topo
  desse arquivo: sem parênteses, nunca × ou ÷ depois de + ou −, potência (`^`) só no começo, nada de arredondar no meio, e número com
  reticências só no começo da conta (é o que já está no visor). INSS e IRRF saem de `tabelas/conferencia.ts`; montante e juros, de
  `financeiro/conferencia.ts`; renda fixa, de `investimentos/conferencia.ts`. O teste `conferencia.test.ts` refaz cada conta lendo o
  texto: incluir a calculadora nova em `utils/__tests__/casos-conferencia.ts` e em `apps/web/tests/e2e/entradas.ts`.

---

## Estado atual das sprints (atualizado em 2026-07-19)

### ✅ Sprint 0.1 — Setup do monorepo
Turborepo + pnpm workspaces configurados. Pacotes `@calculosonline/core` e `@calculosonline/ui` criados.

### ✅ Sprint 0.2 — Core engine
Funções de cálculo TypeScript puras em `packages/core/src/`. Cobertura de testes com Vitest.
Módulos: `trabalhista/`, `impostos/`, `financeiro/`, `investimentos/`, `saude/`, `negocios/`
e `tempo/` (F68 — aritmética de datas; único módulo sem legislação a manter).

### ✅ Sprint 1.1 — 20 calculadoras (forms + lógica)
Formulários em `apps/web/src/components/calculadoras/forms/`. Registry canônico em
`apps/web/src/lib/calculators.ts` (`calculatorRegistry`).

Calculadoras implementadas:
`rescisao-trabalhista`, `ferias`, `decimo-terceiro`, `hora-extra`, `fgts`, `salario-liquido`,
`inss`, `irrf`, `irpf`, `das-mei`, `juros-compostos`, `porcentagem`, `emprestimo`,
`financiamento`, `cdb`, `poupanca`, `tesouro-direto`, `imc`, `calorias`, `margem-lucro`

### ✅ Sprint 1.2 — Componentes UI
Pacote `@calculosonline/ui` com: `CalculatorLayout`, `CalculatorForm`, `CalculatorResult`,
`Breadcrumb`, `AdSlot`, `LegalBadge`, `RelatedCalculators`, `UpdatedBadge`.

### ✅ Sprint 1.3 — Páginas web
Todas as rotas do site implementadas:
- `/` — home com Hero, Features, Stats, Calculadoras em destaque, FAQ, CTA
- `/calculadora/[slug]` — SSG com ISR, 20 paths gerados
- `/categorias` e `/categoria/[categoria]` — listagem por categoria
- `/sobre`, `/contato`
- `/politica-de-privacidade`, `/termos-de-uso`, `/privacidade` (redirect)

Componentes globais: `Header`, `Footer`, `PageSeo`, `JsonLd`.

### ✅ Sprint 1.4 — SEO + Conteúdo editorial
- **20 arquivos MDX** criados em `apps/web/content/calculadoras/[slug].mdx` com conteúdo
  editorial rico (fórmulas, tabelas legais atualizadas para 2026, FAQ).
- **ContentLoader** (`apps/web/src/components/ContentLoader.tsx`) renderiza MDX dinamicamente
  por slug abaixo do formulário de cada calculadora.
- **MDX configurado** em `next.config.ts` com remark-gfm, rehype-slug, rehype-autolink-headings.
- **`@tailwindcss/typography`** configurado — classe `prose` usada no ContentLoader.
- ~~next-sitemap configurado em `apps/web/next-sitemap.config.js`~~ — substituído na Sprint 1.4.2
  por `app/sitemap.ts` nativo (ver abaixo).
- **IndexNow** — rota `apps/web/src/app/api/indexnow/route.ts` (POST autenticado por `INTERNAL_API_KEY`).

### ✅ Sprint 1.4.1 — Memória de cálculo + identidade visual
- Prompt documentado em `prompts/sprint-1.4.1-memoria-calculo-identidade.md`.
- Tipografia numérica dos resultados corrigida: valores usam Inter com `tabular-nums`; `font-mono`
  fica reservado para fórmulas.
- `ResultadoCalculo` aceita `memoriaCalculo?: MemoriaCalculo`; tipos `PassoCalculo`,
  `MemoriaCalculo` e `TipoPassoCalculo` criados em `packages/core/src/types.ts`.
- Módulo `packages/core/src/explainability/` cria memória de cálculo a partir do detalhamento,
  com IDs estáveis para futura API pública.
- `CalculatorResult` voltou a exibir o detalhamento compacto linha a linha (“Ver detalhamento
  do cálculo”), pois ficou mais claro na prática. O contrato `MemoriaCalculo` permanece no core
  para futura API pública/auditoria, mas não é a UI principal do MVP.
- Formatos de resultado por calculadora adicionados ao registry (`currency`, `number`,
  `percent`, `integer`, `kcal`) para evitar `R$` em IMC, calorias e porcentagem.
- Logo e favicon próprios criados em `apps/web/public/images/`, `apps/web/public/favicon*.svg`
  e PNGs em `apps/web/public/icons/`, seguindo o padrão visual do Recibo Fácil.
- Componente `apps/web/src/components/common/CalculatorIcon.tsx` criado; emojis removidos dos
  cards/listas e substituídos por ícones vetoriais estilizados por calculadora/categoria.
- Hero da home usa stack descentralizado de cards de calculadora com animação contínua em fases
  diferentes e suporte a `prefers-reduced-motion`.
- Validação executada: `pnpm --filter @calculosonline/core test`, `pnpm --filter @calculosonline/core typecheck`,
  `pnpm --filter @calculosonline/ui typecheck`, `pnpm --filter web typecheck` e `pnpm --filter web build`.

### ✅ Sprint 1.4.2 — Correções de SEO (diagnóstico GSC) + sitemap nativo + Playwright E2E
- **Diagnóstico:** export do Search Console (`gsc/`, 2026-07-17, últimos 3 meses) mostrou
  ~1.120 impressões e apenas 2 cliques — CTR ~0% inclusive em páginas já na 1ª página
  (`margem-lucro` pos. 9.6, `porcentagem` pos. 9.1, `das-mei` pos. 10.3). Causa raiz: title
  genérico e FAQPage com perguntas idênticas em todas as calculadoras.
- **Title por calculadora** — `buildCalculatorTitle()` em `apps/web/src/lib/seo.ts` substitui o
  padrão fixo `"... Online e Gratuita 2026"` por `"... 2026 — Grátis, sem Cadastro"`. Corrige de
  quebra um bug real: `inss`, `irpf` e `das-mei` já tinham "2026" no `tituloLongo`, duplicando o
  ano no title final.
- **FAQPage real** — `apps/web/src/lib/faq.ts` (novo) faz parsing da seção "Perguntas
  frequentes" de cada MDX em `content/calculadoras/[slug].mdx` (101 perguntas nas 20
  calculadoras) e alimenta o schema em `lib/schema.ts`, no lugar das 3 perguntas genéricas
  fixas. Fallback genérico mantido só para calculadora futura sem MDX ainda.
- **Sitemap/robots nativos** — `next-sitemap` removido (dependência, `next-sitemap.config.js`,
  script `postbuild`, `public/sitemap.xml` e `public/robots.txt` estáticos). Substituído por
  `apps/web/src/app/sitemap.ts` e `apps/web/src/app/robots.ts` (`MetadataRoute`), no mesmo
  padrão usado no Recibo Fácil: `lastModified` real por calculadora (`calc.dataAtualizacao` do
  registry, não data de build) e prioridade maior (0.95) para calculadoras `featured`. Também
  corrige um bug do sitemap antigo: incluía `/privacidade` (rota que só redireciona) em vez da
  canônica `/politica-de-privacidade`.
- **Playwright E2E** — `apps/web/playwright.config.ts` + `apps/web/tests/e2e/` (mesmo padrão do
  Recibo Fácil: `testDir: ./tests/e2e`, `webServer` reaproveitando o dev server, projeto único
  `chromium`). Specs: `calculadora-margem-lucro.spec.ts` (fluxo completo do form ao resultado,
  como referência para as demais calculadoras), `seo-metadata.spec.ts` (trava o fix de title e
  FAQPage acima), `sitemap-robots.spec.ts` (trava o sitemap/robots nativos acima),
  `categorias-navegacao.spec.ts`. Scripts `test:e2e`/`test:e2e:ui` em `apps/web/package.json`.

### ✅ Sprint 1.4.3 — Fix lastmod do sitemap + schema HowTo + chips de valor rápido
- **Fix do sitemap:** `dataAtualizacao` (data de revisão das tabelas legislativas, fixa em
  2026-01-01 em todas as 20 calculadoras) estava sendo usada sozinha como `lastmod`, então a
  mudança de title/FAQ da Sprint 1.4.2 não movia o sinal de freshness no sitemap de produção
  (reportado pelo Paulo direto no `calculosonline.com.br/sitemap.xml`). Fix em
  `apps/web/src/app/sitemap.ts`: nova constante `seoRefreshDate`, bumpada manualmente a cada
  mudança de SEO relevante — `lastmod` de cada calculadora usa a mais recente entre as duas
  datas, sem alterar o que é mostrado ao usuário como data de revisão legislativa.
- **Schema `HowTo`** adicionado em `apps/web/src/lib/schema.ts` (3 passos genéricos: preencher,
  calcular, ver detalhamento) — fecha a lacuna do plano de negócios (seção 3.1) que pedia
  `HowTo`/`FAQPage` para rich snippets.
- **Chips de valor rápido** — portado o `CurrencyInputWithQuickAdd` do Recibo Fácil (mesmas
  classes Tailwind: chip cinza "Zerar" + chips azuis "+N") como opção `quickAdd` em `FieldMeta`
  do `CalculatorForm` compartilhado (`packages/ui/src/CalculatorForm/index.tsx`): "Zerar" zera o
  campo, cada chip soma ao valor atual (não substitui, arredondado a 2 casas). Aplicado no campo
  de valor principal de 16 formulários / 17 calculadoras com campo R$ (todas exceto
  IMC/Calorias/Porcentagem), com 3 presets por escala em
  `apps/web/src/lib/quickAddPresets.ts` (`QUICK_ADD_SALARIO`, `QUICK_ADD_INVESTIMENTO`,
  `QUICK_ADD_VALOR_GRANDE`).
- Validação: `pnpm typecheck` + `pnpm lint` + `pnpm build` limpos, 22/22 e2e verdes (17 da
  Sprint 1.4.2 + 5 novos em `quick-add-chips.spec.ts`). Web app versionado 0.3.0. Ver
  [CHANGELOG.md](CHANGELOG.md).

### ⏭️ Sprint 1.5 — PWA + Android (próxima)

---

## Decisões técnicas registradas

- **Ordem do cálculo do IRRF mensal (2026)** — `deduções legais (INSS +
  dependentes + pensão + outras)` **ou** `desconto simplificado de R$ 607,20`, o
  que for maior (Lei 9.250/1995 art. 4º, IX) → tabela progressiva → **redutor da
  Lei 15.270/2025** sobre o **rendimento tributável bruto** (não sobre a base
  líquida de INSS), limitado ao imposto apurado. Implementado em
  `packages/core/src/tabelas/index.ts` (`calcularIRRFMensal`,
  `calcularRedutorIRRF`) e validado contra os 5 exemplos oficiais da Receita
  Federal, que são teste. **Pular o desconto simplificado quebra o redutor:** o
  máximo de R$ 312,89 é exatamente `(5.000 − 607,20) × 22,5% − 675,49`, e sem
  ele um 13º de R$ 5.000 sobra com R$ 23,78 de imposto (F64).
- **Faixas do INSS são contíguas pelo valor exato, não `limite + 0,01`** — o
  campo `de` de `FaixaINSS` guarda o teto da faixa anterior, porque a tabela
  oficial trata as faixas como intervalos contínuos; somar um centavo em cada
  piso encurta as faixas e fecha o teto em R$ 988,10 em vez dos R$ 988,09 da
  Portaria MPS/MF nº 13/2026. E o INSS arredonda o **acumulado**, não cada
  faixa: cada linha do detalhamento recebe a diferença entre dois acumulados já
  arredondados, o que preserva a invariante do F57 (as linhas exibidas somam
  exatamente o total exibido) (F64).
- **Sem gate de cobertura 100% no CI** (2026-07-20) — `packages/core/vitest.config.ts` tinha
  `thresholds: { lines/functions/branches/statements: 100 }`, e o CI rodava
  `test:coverage` (falhava a cada branch não coberto, ex.: `explainability/index.ts`).
  Removido (thresholds do vitest.config.ts + step do CI trocado para `test` sem `--coverage`) a
  pedido do Paulo — o Recibo Fácil não usa esse tipo de gate de cobertura, e aqui também não.
  `test:coverage` continua disponível localmente como relatório informativo, só não falha mais.
- **Tabelas legais por vigência, no dia de Brasília** (13/12/2026) — `getTabelasVigentes()` escolhe, entre as tabelas
  de `TABELAS_HISTORICAS` que valem no dia de Brasília, a de `vigenciaInicio` mais recente. Ano novo = acrescentar
  `TABELAS_<ano>` e fechar a `vigenciaFim` da anterior; os formulários trocam sozinhos à 0h de 01/01. Os textos, títulos e
  exemplos não trocam sozinhos: roteiro em [`docs/virada-2027.md`](docs/virada-2027.md). **Rescisão, 13º e férias usam a
  tabela da data do evento** (`getTabelasDoDia`: saída, 20/12 do ano do 13º, pagamento das férias), decisão do Paulo em
  13/12/2026; salário líquido, INSS, IRRF e hora extra usam a de hoje. Motor novo com data de evento segue a mesma regra.
- **Feriados locais só das 27 capitais, só com fonte oficial** (F97, 13/12/2026) — `feriados-capitais.ts` guarda regra de
  data, fundamento e fonte de cada feriado estadual/municipal: decreto ou calendário da prefeitura, decreto do estado ou
  calendário de tribunal que cita a lei local; nunca agregador (feriadosapi, feriados.com.br etc.). O que não se confirmou
  vai em `pendencia` e aparece na página. Fora: datas que já são feriado nacional, feriados de categoria, transferências
  de um ano só e pontos facultativos. A calculadora de datas continua descontando só os nacionais. Uma página
  (`/feriados/capitais`); páginas por capital só se a busca por cidade aparecer no GSC/BWT. Revisão anual em janeiro
  (evento em `dados/leituras/calendario.json`).
- **Tailwind 3** (não v4) — compatibilidade com Recibo Fácil.
- **`exactOptionalPropertyTypes: true`** no TypeScript — não passar `undefined` para props
  opcionais; construir objetos condicionalmente antes de chamar funções do core.
- **MDX em `apps/web/content/`** (não na raiz `content/`) — necessário para o import
  dinâmico do webpack funcionar a partir de `apps/web/src/components/ContentLoader.tsx`.
  **Um loader por diretório de conteúdo** (`ContentLoader`, `BlogContentLoader`,
  `HubContentLoader`): o `import()` do webpack agrupa por diretório literal, então um loader
  genérico com o diretório em variável juntaria os chunks e carregaria os 20 MDX de
  calculadora em toda página de post ou do hub.
- **Datas rodam inteiramente em UTC** (`packages/core/src/tempo/datas.ts`, F68) —
  `new Date('2026-09-23')` é meia-noite **UTC**, e lê como o dia anterior no
  Brasil (UTC-3). É a mesma classe de bug que fez o FGTS exibir uma data no
  futuro e que obrigou a criar `Utils.hojeISO` — só que ali a data era um
  rótulo e na calculadora de datas **ela é o resultado**. Todo acesso usa
  `getUTC*` e toda construção passa por `Date.UTC`; como UTC não tem horário de
  verão, a diferença entre duas meia-noites é múltiplo exato de 86.400.000 ms.
  **Somar meses faz clamp no fim do mês** (31/01 + 1 mês = 28/02) e a
  decomposição de um intervalo em anos/meses/dias **usa a mesma primitiva** —
  decompor componente a componente produz "1 mês e −2 dias" entre 31/01 e
  01/03. **Dias úteis são seg-sex menos os feriados** de `calendarioFeriados`
  (F72: `nenhum` no motor, `nacionais` no formulário) e da lista avulsa
  `feriados`. As primitivas UTC moram em `tempo/calendario.ts`, compartilhadas
  por `datas.ts` e `feriados.ts`.
- **Feriados seguem a lei, e a lei tem fonte** (F72). `tempo/feriados.ts`
  separa feriado nacional (lei federal) de ponto facultativo (Carnaval e
  Corpus Christi, portaria anual), e cada feriado carrega `fundamento` e
  `fonteUrl` para o texto oficial. **Lei nova de feriado, ou a portaria do ano
  seguinte (sai no fim de dezembro), obriga a revisar `feriados.ts` e
  `PORTARIAS_ANUAIS`**; o teste de 2026 compara a lista com a Portaria MGI nº
  11.460/2025 transcrita do DOU. Ano novo com busca entra em `ANOS_FERIADOS`
  (`apps/web/src/lib/feriados.ts`).
- **Resultado que não é dinheiro usa `valorTexto`/`resultadoTexto`** (F68) — a
  `CalculatorResult` infere o formato de cada linha pela descrição e **assume
  moeda quando não reconhece**, então uma linha "Dias corridos: 265" sairia
  como "R$ 265,00". `ItemDetalhamento.valorTexto` troca a apresentação da linha
  e `ResultadoCalculo.resultadoTexto` a do headline (que é `number` e não
  comporta uma data). Os dois são opcionais e aditivos: `valor`/`resultado`
  continuam sendo o que histórico, compartilhamento e futura API leem.
- **Categoria ou calculadora nova exige `grep` por lista literal** (F68) — o
  typecheck garante os `Record<CategoriaCalc, …>`, mas **não** vê array nem
  string literal. Ao acrescentar a categoria Tempo, ficaram para trás o
  `Footer` (seis categorias em literal, e ele aparece em **toda** página, então
  a nova nasceria sem link interno), o `SeoContent`, o `HowItWorks` e o
  `/sobre`. Todos passaram a derivar de `CATEGORIAS_ORDEM`,
  `IDENTIDADE_CATEGORIA` e `calculatorRegistry.length` — mas o padrão se
  repete, então vale varrer antes de fechar.
- **Calculadora sem base legal manda `fonteJuridica` vazia** (F68) — string
  vazia esconde o `LegalBadge`, a linha "Base legal" do resultado e o rótulo
  "Tabelas:", em vez de inventar uma fonte para aritmética de calendário. Vale
  para a categoria Tempo inteira.
- **Nem toda página de cálculo entra no `calculatorRegistry`** — o registry casa 1-para-1 com
  um formulário em `components/calculadoras/forms/` e um MDX em `content/calculadoras/`, e
  alimenta a contagem de calculadoras declarada em home, `/sobre`, FAQ e og-image — que desde o F69 sai de `calculatorRegistry.length`, e não mais de um literal.
  O hub trabalhista (F58) agrega quatro delas e por isso mora em `lib/hubTrabalhista.ts`,
  fora do registry.
- **Sitemap via `app/sitemap.ts` nativo, não `next-sitemap`** — evita o problema de o config
  CommonJS do next-sitemap não conseguir importar `lib/calculators.ts` (TS) diretamente; o
  sitemap nativo roda no mesmo runtime do app e importa o registry sem fricção.
- **Memória de cálculo como contrato de API** — cada cálculo pode retornar `memoriaCalculo`;
  quando ausente, a UI gera uma versão compatível a partir de `detalhamento` via
  `Explainability.criarMemoriaCalculo`.
- **Ícones do registry são chaves tipadas, não emojis** — `calculatorRegistry[].icone` usa
  `IconeCalculadora`; a renderização visual fica centralizada em `CalculatorIcon.tsx`.
- **Cache local do Next** — erro em dev como `Cannot find module './vendor-chunks/zod@...'`
  normalmente indica `.next` corrompido/misturado entre `next dev` e `next build`; parar o
  servidor antigo e recriar `apps/web/.next` resolve. Em 2026-05-11, o cache quebrado foi movido
  para `/tmp/calculosonline-next-cache-broken-20260511-2301`. **Reincidiu 2x em 2026-07-25/26**
  durante e2e (Playwright, `reuseExistingServer: true`, roda `next dev`): 1ª vez por rodar
  `pnpm build` (produção) antes do `test:e2e` no mesmo `.next`; 2ª vez por matar servidores `next
  dev` concorrentes com `kill -9`/`fuser -k` em vez de deixar encerrar sozinho. Sintoma nos dois
  casos: página renderiza sem CSS nenhum e sem JSON-LD, causando falhas de e2e espalhadas e sem
  relação aparente com o código alterado. **Antes de rodar `test:e2e` depois de um `build` de
  produção, ou depois de matar um `next dev` à força, apagar `apps/web/.next` primeiro.**

---

## Deploy — Vercel

- **Root Directory:** `apps/web`
- **Build Command:** `cd ../.. && pnpm --filter web build`
- **Install Command:** `pnpm install --frozen-lockfile`
- **Variáveis de ambiente necessárias:**
  - `INDEXNOW_KEY` — chave de 32 chars (gerar em bing.com/indexnow/getstarted)
  - `INTERNAL_API_KEY` — senha aleatória para proteger `/api/indexnow`
- Criar `apps/web/public/<INDEXNOW_KEY>.txt` com o conteúdo da chave para verificação.
