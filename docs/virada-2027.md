# Virada 2027 — roteiro do dia da publicação

Proposta 2 do Raio-X de 13/12/2026 (`docs/semanas/2026-12-13.md`), aprovada pelo Paulo no mesmo dia: trocar tabelas,
exemplos e títulos para 2027 **no dia em que cada norma sair**, começando por INSS, salário líquido e IRRF. Hipótese: no
Bing, os 5 primeiros de "calculadora inss" estão com "2026" no título, e o primeiro a mostrar "2027" leva o clique de quem
procura a tabela nova.

**Medição** (em `dados/leituras/acompanhamento.json`): cliques no BWT de INSS, salário líquido e IRRF nas duas semanas
seguintes à publicação. Linha de base: semana de 04/12 no BWT, INSS 1 clique / 153 impressões (7º), IRRF 1 / 146 (9º),
salário líquido 1 / 59 (7º); GA4 de 06–12/12, INSS 11 sessões (10 do Bing); GSC de 13/11–10/12, salário líquido 98
impressões @ 17,7, IRRF 51 @ 38,5. Leitura em 20/01/2027.

## Situação em 13/12/2026

- **Nada publicado.** Decreto do salário mínimo de 2027: ainda não saiu (busca de 13/12). A imprensa fala em R$ 1.741
  (Orçamento) e R$ 1.743–1.744 (depois do INPC de novembro). **Isso é segunda mão: não entra no site** (regra do
  `AGENTS.md`). Serve só para conferir a ordem de grandeza quando o decreto sair.
- **Pronto no motor (v0.50.2):** rescisão, 13º e férias usam a tabela **da data do evento** (seção "Decidido", no fim).
  `getTabelasVigentes()` escolhe a tabela pelo dia de **Brasília** e, entre as que valem,
  a de início mais recente. Ao entrar `TABELAS_2027` com `vigenciaInicio: '2027-01-01'`, os formulários passam a calcular
  com ela à 0h de 01/01, mesmo com o deploy feito em dezembro. Antes, a troca seria às 21h de 31/12 (UTC), e uma
  `TABELAS_2027` acrescentada sem fechar a vigência de 2026 nunca valeria.

## Fontes (só oficiais; linkar na página)

| O quê | Onde | Quando | Como ler daqui |
| --- | --- | --- | --- |
| Salário mínimo 2027 | Decreto no Planalto (`planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/`) e no DOU (`in.gov.br`) | fim de dezembro | `curl -4 --http1.1 -A 'Mozilla/5.0'` (sem `-4 --http1.1` o Planalto dá reset) |
| Faixas e teto do INSS 2027 | Portaria Interministerial MPS/MF no DOU (a de 2026 foi a nº 13, de 09/01/2026) | janeiro, depois do INPC de dezembro (IBGE) | DOU em `in.gov.br`; o gov.br da Previdência pede login |
| IRRF 2027 (faixas, dependente, desconto simplificado, redutor da Lei 15.270/2025) | Receita Federal, tabelas do IRRF | só muda com lei nova; conferir em janeiro | `curl -A 'Mozilla/5.0'` funciona em `gov.br/receitafederal` |
| Pontos facultativos de 2027 | Portaria do MGI no DOU (a de 2026 foi a nº 11.460, de 29/12/2025, DOU de 30/12/2025, seção 1, p. 59) | fim de dezembro | a busca do DOU (`in.gov.br/consulta`) redireciona e não responde daqui; achar o link da portaria (Serper, 1 crédito: `portaria MGI pontos facultativos 2027`) e ler a página `in.gov.br/web/dou/-/portaria-mgi-…` |

## Dia do decreto do salário mínimo

1. `packages/core/src/tabelas/index.ts`: `TABELAS_2026.vigenciaFim = '2026-12-31'`; criar `TABELAS_2027`
   (`vigenciaInicio: '2027-01-01'`, `vigenciaFim: null`, `salarioMinimo` do decreto) e pôr em `TABELAS_HISTORICAS`.
   **INSS e IRRF ficam com as faixas de 2026 até a portaria e a Receita**, com comentário dizendo isso. Efeito colateral
   conhecido: até a portaria, a 1ª faixa do INSS termina em R$ 1.621 e não no mínimo novo (diferença de centavos a poucos
   reais para quem ganha perto do mínimo). A alternativa é segurar `TABELAS_2027` até a portaria; o DAS MEI e o piso de
   contribuição do autônomo ficariam com o mínimo de 2026 em janeiro.
2. Teste em `tabelas.test.ts`: salário mínimo de 2027 = valor do decreto; `getTabelasVigentes` em 31/12 e 01/01.
3. **DAS MEI** (5% do mínimo + ICMS/ISS): `das-mei.mdx` (4 linhas com 2026, 2 valores de tabela), título e FAQ; e a faixa do DAS em
   `margem-lucro.mdx`. **O teto (R$ 110 mil) e o R$ 1,00 de CBS/IBS entram sozinhos em 01/01/2027** (`REGRAS_MEI`, F103),
   sem esperar o decreto; o aviso de mínimo provisório sai sozinho com `TABELAS_2027`. Trocar à mão: o exemplo de "Quanto
   o DAS aumenta em 2027" (R$ 83,05 e R$ 87,05, com o mínimo de 2026), que o `das-mei.spec.ts` compara com a calculadora
   e acusa quando `TABELAS_2027` entrar; a tabela "Composição do DAS" (nova linha de CBS + IBS); e a faixa da
   `margem-lucro.mdx`, que o teste só confere em 2026.
   **Conferir no PGMEI de janeiro** se ICMS e ISS seguem por atividade: a redação nova não traz "caso seja contribuinte"
   e o anexo mostra um total único de R$ 7,00. Se seguirem, tirar o aviso do motor e da página; se não, corrigir o motor.
   Em março, tirar o prazo de 29/01 ("Passei de R$ 81 mil em 2026").
4. **Post "Salário mínimo, INSS e IRRF 2027: o que muda no seu salário"** (possibilidade 1 do Raio-X de 17/12, aprovada):
   escrito em 17/12 e guardado em `docs/rascunhos/salario-2027/`. Seguir a etapa 1 do `LEIA.md` (preencher os `⟦...⟧`
   do decreto e do motor, copiar para `content/blog/`, entrada no `blogRegistry`, e2e). A etapa 2 é no dia da portaria
   do INSS (passo 8 da seção "Dia da portaria do INSS").
5. **Seguro-desemprego (F99):** o piso da parcela é o mínimo em vigor no pagamento e sai de `getTabelasDoDia`, então muda
   sozinho com `TABELAS_2027`. Os textos não: em `seguro-desemprego.mdx`, R$ 1.621, o limite do piso (R$ 2.026,24 =
   mínimo ÷ 0,8 − 1 centavo), as linhas de R$ 1.621 e R$ 2.000 da tabela de referência e o exemplo da Ana; no
   `seguro-desemprego.spec.ts` e no `llms.txt`, os mesmos. Regerar pelo motor.
6. **Abono salarial 2027 (F100):** o motor usa o mínimo do dia do pagamento e tira o aviso de "mínimo provisório"
   sozinho quando `TABELAS_2027` entrar. Os textos não: em `abono-salarial.mdx`, o parágrafo do aviso, a tabela de 1 a
   12 meses (mínimo × meses ÷ 12, arredondado para o real acima), os exemplos e o FAQ; no `abono-salarial.spec.ts` e no
   `llms.txt`, os mesmos. Regerar pelo motor.
7. **Aposentadoria (F101):** o piso e o teto vêm do `getTabelasDoDia` e mudam sozinhos. Os textos não: no
   `aposentadoria.mdx`, o exemplo da Cida e a FAQ do piso (R$ 1.621) e o "salário mínimo (R$ 1.621)"; no
   `aposentadoria.spec.ts`, o caso da Cida e o R$ 972,60 do DAS MEI; no `das-mei.mdx`, o exemplo de "Como o MEI se
   aposenta" (R$ 1.621 e R$ 972,60); no `llms.txt`, nada (o exemplo não usa o mínimo). O teto (R$ 8.475,55) muda
   na portaria do INSS: mesmo arquivo, mesmo spec (caso do teto). As tabelas de pontos e de idade progressiva da página
   trazem 2026 e 2027: em 2027, trocar a coluna de 2026 pela de 2028 (93 → 95 e 103 → 105 pontos; 60 anos e 6 meses e
   65 anos), conferindo na fonte do INSS.

## Dia da tabela do seguro-desemprego (MTE, perto de 11/01)

1. Nova entrada em `TABELAS_SEGURO_DESEMPREGO` (`packages/core/src/trabalhista/seguro-desemprego.ts`) com a vigência, as
   duas faixas, a parcela no limite da faixa 1 e o teto publicados, e o link da notícia do MTE. Até ela entrar, o motor
   segue com as faixas de 2026 (que valem até a vigência da nova), com o piso do mínimo de 2027.
2. Testes do core (`seguro-desemprego.test.ts`): a tabela de 2027 como a publicada; as faixas fecham.
3. Regerar pelo motor o `seguro-desemprego.mdx` (tabela, tabela de referência, exemplos, FAQ), o `llms.txt` e o
   `seguro-desemprego.spec.ts`; "2026" → "2027" no título e nos textos; `dataAtualizacao`.

## Dia da portaria do INSS

1. `TABELAS_2027.inss` com as faixas da portaria; o teste do teto confere a **contribuição máxima publicada** (como o
   R$ 988,09 de 2026). As faixas são contíguas pelo valor exato (ver "Faixas do INSS" no `AGENTS.md`).
   Na `inss.mdx`, a seção "Tabela do INSS 2027: o que já se sabe" e as perguntas "A tabela do INSS de 2027 já saiu?" e
   "O desconto do INSS vai aumentar em 2027?" (F106, 19/12/2026) dão lugar aos valores; no `llms.txt`, a linha do INSS; no
   `inss-2027.spec.ts`, o teste da seção. No dia do decreto do mínimo, só a linha "Limite da 1ª faixa" muda.
   **Link da portaria: a notícia do site do INSS passou a pedir login** (visto em 19/12/2026). Usar a do Ministério da
   Previdência (`gov.br/previdencia/pt-br/noticias`), que traz a tabela e o link do Diário Oficial.
2. **Regerar pelo motor os números dos textos** (disciplina do F64; nada de conta à mão). Ordem da proposta:
   - `inss.mdx` (10 linhas com 2026, 17 valores de tabela), `salario-liquido.mdx` (9 e 31), `irrf.mdx` (8 e 11).
   - Depois: `decimo-terceiro.mdx` (16 e 21), `ferias.mdx`, `hora-extra.mdx`, `fgts.mdx`, `ferias-e-decimo-terceiro.mdx`,
     o hub (`content/hub/trabalhista-completa.mdx`) e os posts do 13º, do salário depois das férias, do acordo, do
     acerto e dos direitos na demissão.
   - Inventário de novo antes de começar: `grep -c 2026 apps/web/content/calculadoras/*.mdx`.
3. **Registry** (`apps/web/src/lib/calculators.ts`): `tituloLongo`, descrição, `palavrasChave`, `sinonimos` e o `dataset`
   (`nome`, `descricao`, `vigenciaInicio`) de INSS, salário líquido e IRRF; depois as outras trabalhistas.
   **IRPF não vira:** "IRPF 2026" é o ano-calendário da declaração 2027 e continua certo até a declaração de 2028.
4. **Título:** `buildCalculatorTitle` (`apps/web/src/lib/seo.ts`) tira e põe "2026" por regex e literal; trocar para 2027
   com cuidado com o IRPF (acima). Calculadoras `atemporal` não levam ano.
5. **Selos gerais** ("atualizadas para 2026"), só quando INSS, salário líquido e IRRF já estiverem em 2027: `layout.tsx`
   (título padrão), `opengraph-image.tsx`, `schema.ts` ("está atualizada para 2026?"), `public/llms.txt` (selo, nota
   "tabelas de 2026" e os exemplos sem data: 13º, férias + 13º e salário líquido; a rescisão tem data e fica), componentes da
   home (`Hero`, `FAQ`, `Stats`, `SeoContent`…; `grep -rn 2026 apps/web/src/components/home`).
6. `dataAtualizacao` de cada calculadora e post mexido = data da entrega; IndexNow depois do deploy.
7. **Testes que travam números de tabela** (o Paulo roda): core `tabelas.test.ts` e os de cada motor; e2e
   `salario-liquido.spec.ts`, `salario-liquido.mobile.spec.ts`, `irrf-outras-deducoes.spec.ts`, `irrf-aluguel-geo.spec.ts`,
   `ferias-liquido.spec.ts`, `blog-salario-pos-ferias.spec.ts`, `vocabulario-ferias-salario.spec.ts`,
   `seo-metadata.spec.ts` (o `rescisao-exemplo-completo.spec.ts` tem data em 2026 e não muda). Os exemplos oficiais da Receita em `tabelas.test.ts` passam
   o INSS explícito e não dependem do ano.
8. **Post do salário de 2027:** etapa 2 do `docs/rascunhos/salario-2027/LEIA.md` (tabela do INSS, salário líquido de
   2026 × 2027 pelo motor, resposta do FAQ do INSS).

## Dia da portaria dos pontos facultativos

Situação em 13/12/2026: **não publicada** (busca de 13/12; o Correio Braziliense de 26/11 diz que sai "no fim do ano
anterior"). Tribunais e prefeituras já publicaram os calendários próprios de 2027; **não servem de fonte** para o
calendário federal.

Pronto desde 13/12 (v0.50.4): a página `/feriados/2027` já diz que a portaria ainda não saiu e lista só os facultativos
que dependem da Páscoa (Carnaval 08 e 09/02, Corpus Christi 27/05); a fonte de cada facultativo calculado é a portaria
**do próprio ano** (antes, 2027 citava a de 2026), e sem portaria fica sem link.

1. **Transcrever do DOU** em `PORTARIAS_ANUAIS` (`packages/core/src/tempo/feriados.ts`), no molde de 2026: `titulo`,
   `publicacao` (DOU, seção, página), `url` e `facultativos` como a portaria lista, com `observacao` para meio
   expediente ("até as 14h", "a partir das 13h"). Nada de data presumida (pontes, vésperas): só o que está escrito.
2. **Conferir os 10 feriados nacionais** da portaria contra `listarFeriados(2027)`. Divergência = lei nova; parar e
   ler a lei no Planalto antes de mexer.
3. **Testes:** core `feriados.test.ts`, no molde do "os facultativos calculados de 2026 estão todos na portaria"
   (repetir para 2027) e o de "ano sem portaria", que passa a usar outro ano sozinho; e2e `feriados.spec.ts`, o teste
   "2026 cita a portaria do DOU; 2027 diz que ela ainda não saiu" vira "2027 cita a portaria" (link `in.gov.br`, número
   da portaria, sem o "sai no fim de dezembro").
4. **Textos:** `public/llms.txt` (linha dos feriados cita só a portaria de 2026), `FERIADOS_DATA_ATUALIZACAO`
   (`apps/web/src/lib/feriados.ts`, selo e lastmod das páginas de cada ano) = data da entrega.
5. CHANGELOG, deploy, conferir `/feriados/2027` em produção e `pnpm --filter web indexnow /feriados/2027 /feriados`.
   "feriados 2027" tem 22,2K buscas/mês com KD 16 (Semrush de 21/09): é a página que mais ganha com a portaria.

## Decidido (Paulo, 13/12/2026): tabela pela data do evento

Opção (a). `getTabelasDoDia(iso)` (`packages/core/src/tabelas/index.ts`) devolve as tabelas de um dia do calendário, e
os motores passam a data do evento em vez de usar a de hoje:

| Cálculo | Data que escolhe a tabela | De onde vem |
| --- | --- | --- |
| Rescisão (e o hub, que chama a rescisão) | data da saída | formulário (`dataRescisao`) |
| 13º | 20/12 do ano do 13º (prazo da 2ª parcela, Lei 4.749/1965, art. 1º) | `anoReferencia`; o formulário não pede, então é o ano corrente |
| Férias | data do pagamento (CLT art. 145) | `dataPagamento`; o formulário não pede, então é hoje |
| Salário líquido, INSS, IRRF, hora extra | hoje | é o salário do mês corrente |

Efeito: o exemplo completo da rescisão (F92, saída em 30/06/2026, líquido R$ 13.774,88) e os exemplos datados dos posts
continuam batendo com a calculadora em 2027, e o `rescisao-exemplo-completo.spec.ts` não quebra na virada. **Exemplo
sem data nos textos (13º, férias, salário líquido) segue a regra antiga: regerar no dia da portaria.**

Limite conhecido: a rescisão usa a data da saída também para o IRRF, que é por regime de caixa; uma saída no fim de
dezembro paga em janeiro (até 10 dias, CLT art. 477, §6º) teria, na folha real, o IRRF pela tabela do ano seguinte. Data
anterior a 2026 cai na tabela mais antiga que o site tem (2026), como antes.

Possível depois: campo "data do pagamento" no formulário de férias (hoje a tabela é a do dia em que a pessoa calcula).
