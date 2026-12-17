# Roteiro de gravação — V4 CDB ou Tesouro Selic

**Páginas:** https://calculosonline.com.br/calculadora/tesouro-direto e https://calculosonline.com.br/calculadora/cdb
**Feature:** F91. Pauta V1–V10 aprovada pelo Paulo em 25/11; a V4 estava marcada para 01/12.
**Escrito em:** 01/12/2026, no molde da V3 | **Status:** ✅ texto aprovado pelo Paulo em 01/12/2026; normal e Short prontos

Duas versões: **vídeo normal** (horizontal, ~1:45 + 10 s de tela final) e **Short** (vertical, ~30 s), que também vira
Reel. O público é quem tem dinheiro parado e está escolhendo entre os dois investimentos mais comuns de renda fixa.

---

## A pauta mudou depois da conta

A pauta de 25/11 dizia *"Acima de R$ 10 mil, o CDB de 100% do CDI passa na frente, por causa da custódia"*. **O motor
não confirma.** A Selic fica 0,10 ponto acima do CDI, e essa vantagem do Tesouro cobre a custódia até perto de
R$ 20 mil:

| Valor, 12 meses | Tesouro Selic | CDB 100% do CDI | Quem leva |
|---|---:|---:|---|
| R$ 10.000 | R$ 11.134,37 (custódia isenta) | R$ 11.126,12 | Tesouro, + R$ 8,25 |
| R$ 15.000 | R$ 16.691,56 (custódia R$ 10) | R$ 16.689,19 | Tesouro, + R$ 2,37 |
| R$ 18.000 | R$ 20.025,87 (custódia R$ 16) | R$ 20.027,02 | CDB, + R$ 1,15 |
| R$ 20.000 | R$ 22.248,75 (custódia R$ 20) | R$ 22.252,25 | CDB, + R$ 3,50 |
| R$ 50.000 | R$ 55.591,87 (custódia R$ 80) | R$ 55.630,62 | CDB, + R$ 38,75 |
| R$ 100.000 | R$ 111.163,75 (custódia R$ 180) | R$ 111.261,25 | CDB, + R$ 97,50 |

Em 24 meses a virada fica perto de R$ 20 mil (R$ 19.000: Tesouro + R$ 0,73; R$ 20.000: CDB + R$ 1,34). E a diferença
entre os dois é pequena perto da diferença que o **percentual do CDI** faz:

| CDB, 12 meses | R$ 10.000 | R$ 50.000 |
|---|---:|---:|
| 90% do CDI | R$ 11.013,51 | R$ 55.067,56 (perde do Tesouro por R$ 524,31) |
| 100% do CDI | R$ 11.126,12 | R$ 55.630,62 |
| 110% do CDI | R$ 11.238,74 (ganha do Tesouro por R$ 104,37) | R$ 56.193,69 |

**Então o gancho virou:** quem decide é o valor (custódia acima de R$ 10 mil, virada perto de R$ 20 mil) e, mais do
que o valor, o percentual do CDI.

---

## Fatos que o roteiro respeita

Conferidos em 01/12/2026. Conferir de novo antes de gravar:

| Fato | Onde |
|---|---|
| Selic 13,75% e CDI 13,65% ao ano (SGS 432 e 4389, consultados em 01/12/2026: iguais aos de `referencias.ts`, de 26/10) | Banco Central |
| Custódia da B3: 0,20% a.a.; *"Para o Tesouro Selic, não haverá taxa de custódia para valores até R$ 10.000,00 por CPF. Acima desse valor, a taxa será cobrada apenas sobre o excedente."* | [B3, tarifas do Tesouro Direto](https://www.b3.com.br/pt_br/produtos-e-servicos/tarifas/tarifas-de-tesouro-direto/), lida em 01/12/2026 |
| IR regressivo igual nos dois (22,5% → 15%); 12 meses = 17,5% | Lei 11.033/2004, art. 1º |
| CDB coberto pelo FGC até R$ 250 mil por CPF e instituição; Tesouro garantido pelo Tesouro Nacional | páginas de CDB e Tesouro Direto, com as fontes |
| Formulário do Tesouro: **Valor inicial**, **Tipo de título** (padrão "Tesouro SELIC (LFT)"), **Selic ao ano** (pré-preenchida), **Prazo (meses)**; botão **Calcular Tesouro Direto**. Resultado: Capital Inicial, Montante Bruto, Rendimento Bruto, "(-) Custódia B3 (isenta)" ou "(-) Custódia B3 (0,20% a.a. sobre o que passa de R$ 10.000)", "(-) IR 17,5% (de 361 a 720 dias)", **Montante Líquido** | `TesouroDiretoForm.tsx`, `tesouro-direto.ts` |
| Formulário do CDB: **Valor inicial**, **Tipo de remuneração** (padrão "% do CDI (pós-fixado)"), **Percentual do CDI** (padrão 100), **CDI ao ano** (pré-preenchido), **Prazo (meses)**; botão **Calcular CDB**. Resultado com as mesmas linhas, sem custódia | `CDBForm.tsx`, `cdb.ts` |

**Não fale no vídeo:** as taxas (Selic, CDI, 0,20%), os valores do resultado e o limite do FGC (vão na tela e na
descrição; mudam). Sem nome de banco ou corretora. "CDB", "CDI" e "B3" escritos na voz como na V1 ("cê dê bê", "cê dê
í", "bê três"), que já saíram certos. "FGC" falado por extenso ("Fundo Garantidor de Créditos").

**A virada "perto de vinte mil reais" é falada** porque depende da distância entre a Selic e o CDI (0,10 ponto há anos), não
do nível dos juros. Mudando essa distância, a fala fica errada: conferir a cada atualização de `referencias.ts`.

**Na gravação:** Tesouro com `1000000` (R$ 10.000) e prazo `12`; CDB com o mesmo valor e prazo, percentual no padrão
(100); depois `5000000` (R$ 50.000) nos dois; depois o CDB com 50 mil a `90`. A Selic e o CDI ficam pré-preenchidos.

---

# 1. VÍDEO NORMAL (~1:45 + tela final)

### Gancho  ·  30 palavras ≈ 10,5 s
**Tela:** topo da página do Tesouro Direto, H1 visível; o cursor desce até o formulário.
> "Cê dê bê ou Tesouro Selic? Os dois rendem quase a mesma coisa. Quem decide é quanto você vai aplicar e o percentual do cê dê í. Vamos fazer a conta."

> **Abertura de 1 s.**

### Tesouro com dez mil  ·  34 palavras ≈ 12 s
**Tela:** valor `10000`, tipo no padrão (Tesouro SELIC), prazo `12`; **Calcular Tesouro Direto**; destaque em "(-) Custódia B3 (isenta)", depois em "Montante Líquido".
> "Aqui no Cálculos Online, primeiro o Tesouro Selic: dez mil reais, doze meses. Até dez mil reais, não tem taxa de custódia. Sai só o imposto de renda, e este é o valor líquido."

### CDB com dez mil  ·  38 palavras ≈ 13,5 s
**Tela:** página do CDB; valor `10000`, percentual no padrão (100), prazo `12`; **Calcular CDB**; destaque em "Montante Líquido".
> "Agora um cê dê bê de cem por cento do cê dê í, com o mesmo valor e o mesmo prazo. O imposto é o mesmo. E o Tesouro Selic sai um pouco na frente, porque a Selic fica um pouco acima do cê dê í."

### Com cinquenta mil  ·  37 palavras ≈ 13 s
**Tela:** CDB com `50000`, Calcular, destaque em "Montante Líquido"; volta ao Tesouro com `50000`, Calcular, destaque em "(-) Custódia B3 (0,20% a.a. sobre o que passa de R$ 10.000)", depois em "Montante Líquido".
> "Com cinquenta mil reais, a conta vira. No Tesouro Selic, a bê três cobra a taxa de custódia sobre o que passa de dez mil. E aí o cê dê bê de cem por cento passa na frente."

### A virada  ·  25 palavras ≈ 9 s
**Tela:** rolagem até "Tesouro Direto vs. CDB: comparativo"; destaque na linha "Custódia B3".
> "A virada fica perto de vinte mil reais. Abaixo disso, o Tesouro Selic leva. Acima, o cê dê bê de cem por cento do cê dê í."

### O percentual  ·  36 palavras ≈ 12,5 s
**Tela:** CDB com `50000` e percentual `90`, Calcular; destaque em "Montante Líquido" (R$ 55.067,56, abaixo dos R$ 55.591,87 do Tesouro).
> "Mas o que pesa mais é o percentual. Um cê dê bê de noventa por cento do cê dê í perde para o Tesouro Selic, mesmo com cinquenta mil. Por isso, compare sempre o percentual."

### A garantia  ·  33 palavras ≈ 11,5 s
**Tela:** de volta ao comparativo da página do Tesouro; destaque em "Quem garante", depois em "Liquidez".
> "E tem a garantia. O Tesouro Selic é garantido pelo Tesouro Nacional. O cê dê bê, pelo Fundo Garantidor de Créditos, até um limite por banco. Para a reserva de emergência, só com liquidez diária."

### Fechamento  ·  22 palavras ≈ 8 s
**Tela:** volta ao topo da página do Tesouro; H1.
> "Então, antes de escolher, simule os dois com o seu valor e o seu prazo. É grátis, sem cadastro. Os links estão na descrição."

> **Tela final de 10 s.**

**Total da fala:** 255 palavras, ~1.430 caracteres, ~90 s.

---

# 2. SHORT (~30 s)

Celular emulado, como o da V3: resultado logo abaixo da pílula e da legenda, nada importante abaixo de ~500 px CSS.

| Bloco | Pílula | Fala | Tela |
|---|---|---|---|
| gancho | texto grande `CDB OU|TESOURO SELIC?` | "Cê dê bê ou Tesouro Selic? Depende de quanto você vai aplicar." | o formulário do Tesouro |
| dez | `R$ 10 MIL` | "Com dez mil reais, o Tesouro Selic leva: não paga custódia." | Tesouro 10 mil, "(-) Custódia B3 (isenta)" e "Montante Líquido" |
| cinquenta | `R$ 50 MIL` | "Com cinquenta mil, entra a custódia, e o cê dê bê de cem por cento do cê dê í passa na frente." | Tesouro 50 mil, a linha da custódia |
| percentual | `% DO CDI` | "Mas um cê dê bê de noventa por cento perde nos dois casos." | CDB 50 mil a 90%, "Montante Líquido" |
| fecho | — | "Simule com o seu valor." | o resultado |
| cta | cartão final (`/calculadora/tesouro-direto`) | o fecho gravado na V1 (`10-cta`), sem crédito | |

**Total da fala:** ~260 caracteres.

---

## Metadados

### Vídeo normal
- **Título:** `CDB ou Tesouro Selic: qual rende mais com R$ 10 mil e com R$ 50 mil`
- **Descrição:**
  ```
  Simulador do Tesouro Selic, grátis e sem cadastro:
  https://calculosonline.com.br/calculadora/tesouro-direto?utm_source=youtube&utm_medium=video&utm_campaign=v4-cdb-ou-tesouro-selic

  Simulador de CDB:
  https://calculosonline.com.br/calculadora/cdb?utm_source=youtube&utm_medium=video&utm_campaign=v4-cdb-ou-tesouro-selic

  CDB de 100% do CDI e Tesouro Selic rendem quase igual, e o imposto de renda é o mesmo
  (tabela regressiva). O que muda a conta: a Selic fica um pouco acima do CDI, e o Tesouro
  Selic paga taxa de custódia da B3 (0,20% ao ano) sobre o que passa de R$ 10 mil por CPF.
  Até perto de R$ 20 mil, o Tesouro Selic leva; acima disso, o CDB de 100% do CDI passa na
  frente. Mas a diferença é pequena perto do percentual do CDI: um CDB de 90% perde do
  Tesouro Selic mesmo com R$ 50 mil.

  Exemplo do vídeo, 12 meses, com Selic de 13,75% e CDI de 13,65% ao ano (Banco Central,
  01/12/2026; os simuladores usam a taxa atual):
  R$ 10 mil: Tesouro Selic R$ 11.134,37 · CDB 100% do CDI R$ 11.126,12
  R$ 50 mil: Tesouro Selic R$ 55.591,87 · CDB 100% do CDI R$ 55.630,62 · CDB 90% R$ 55.067,56

  Garantia: o Tesouro Selic é garantido pelo Tesouro Nacional; o CDB, pelo FGC, até
  R$ 250 mil por CPF e por instituição.

  0:00 CDB ou Tesouro Selic?
  0:11 Tesouro Selic com R$ 10 mil
  0:24 CDB de 100% do CDI com R$ 10 mil
  0:36 Com R$ 50 mil: a custódia e a virada
  0:56 O percentual do CDI pesa mais
  1:07 A garantia e a liquidez
  1:19 Simule o seu

  Fontes:
  Taxa de custódia (B3): https://www.b3.com.br/pt_br/produtos-e-servicos/tarifas/tarifas-de-tesouro-direto/
  IR regressivo (Lei 11.033/2004): https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033.htm
  Selic e CDI (Banco Central): https://www.bcb.gov.br/controleinflacao/historicotaxasjuros
  Garantia do FGC: https://www.fgc.org.br/sobre-garantia-fgc

  Conteúdo educativo. Não é recomendação de investimento.
  ```
- **Tags:** `cdb ou tesouro selic`, `tesouro selic`, `cdb 100% do cdi`, `taxa de custódia`, `renda fixa`, `onde investir`, `reserva de emergência`
- **Thumbnail:** fundo escuro, `CDB OU TESOURO SELIC?`, os dois "Montante Líquido" de R$ 50 mil lado a lado; selo `A CUSTÓDIA DECIDE`.
- **Categoria:** Educação. **Uso de IA:** Não. **Público:** não é para crianças.
- **Tela final no Studio:** a partir de 1:29 (a cena da tela final começa em 88,7 s; o vídeo tem 1:38,9).

### Short
- **Título:** `CDB ou Tesouro Selic? Depende do valor #cdb #tesourodireto`
- **Descrição:** `CDB de 100% do CDI ou Tesouro Selic: com R$ 10 mil e com R$ 50 mil, quem rende mais.` + link (`utm_campaign=v4-cdb-ou-tesouro-selic`)
- **Comentário fixado:** `Simule o seu em https://calculosonline.com.br/calculadora/tesouro-direto`
- **Vídeo relacionado:** a V4 normal.

---

## Andamento

- 01/12: roteiro escrito; números do motor e regra da custódia conferidos (B3 e SGS). **Falta:** aprovação do texto →
  voz (~1.430 + ~260 caracteres; saldo 19.961 de 40.000) → gravação → montagem → thumbnail.

## Andamento (01/12/2026): normal e Short prontos

- **Texto aprovado** pelo Paulo (*"aprovado e faça o opcional tbm"*). O opcional virou a v0.47.1 (bloco "Onde a conta vira"
  na página do Tesouro Direto e parágrafo na do CDB), publicada antes da gravação para a tela já mostrar o texto novo.
- **Voz** (`voz/v4.json`, `voz/v4-short.json`): normal 1.303 caracteres, 8 falas, ~82 s de fala; Short 300 caracteres, 5
  falas, com o fecho `10-cta` da V1 reaproveitado. Contador 20.039 → ~21.640 de 40.000. **O Paulo ainda não ouviu.**
  Siglas na grafia da V1 ("cê dê bê", "cê dê í", "bê três"); a legenda do Short converte para CDB, CDI e B3 (`GRAFIA` do
  `short-voz.py` ganhou "Cê dê bê", com maiúscula, para o começo de frase).
- **Gravação em produção** (analytics bloqueados): sondas e tomadas de teste 21:57–22:13 (antes do deploy da v0.47.1);
  normal `ferramentas/v4/gravar-v4.cjs`, tomada final 22:46–22:48; Short `ferramentas/v4-short/gravar-v4-short.cjs`,
  23:02–23:03. A troca entre as duas calculadoras usa `window.next.router.push` (sem recarregar). Atrasos de até 1,4 s
  em três ações do normal (CDB com R$ 10 mil e com R$ 50 mil), dentro da fala de cada cena.
- **Normal:** `ferramentas/v4/montar-v4.py` + `mixar.py` → **`~/Vídeos/calculosonline/calculosonline-v4/v4-final-voz.mp4`**
  (1920×1080, **1:38,9** com a tela final; voz −14 LUFS, final −15,6 LUFS, pico −3,7 dBTP).
- **Short:** `ferramentas/v4-short/` (`short.json`, `sobreposicoes.json`) + `montar-short.py` + `short-voz.py` →
  **`~/Vídeos/calculosonline/calculosonline-v4-short/v4-short-final-voz.mp4`** (1080×1920, **25,7 s**, 10 legendas, −15,0 LUFS).
- **Thumbnail:** `ferramentas/v4/thumbnail-v4.cjs` → `~/Vídeos/calculosonline/calculosonline-v4/v4-thumbnail.png`.
- **Links com UTM** conferidos em 01/12: 200, `canonical` limpo.

## Publicado (01/12/2026)

- **Normal:** https://youtu.be/UkTZi0jeLqY · **Short:** https://youtube.com/shorts/0S5-nrmfx6k (os dois públicos, títulos
  conferidos pelo oEmbed em 01/12, sem o nome do canal grudado).
- IDs em `dados/leituras/videos.json`; campanha `v4-cdb-ou-tesouro-selic` em `acompanhamento.json`, leitura em 29/12.

## Post associado (17/12/2026)

- **F98, v0.52.0:** [`/blog/cdb-ou-tesouro-selic-qual-rende-mais`](../../apps/web/content/blog/cdb-ou-tesouro-selic-qual-rende-mais.mdx),
  com o vídeo normal no texto (`UkTZi0jeLqY` em `apps/web/src/lib/videos.ts`). Responde pelo percentual do CDI que empata
  (101% ou mais: CDB; 98% ou menos: Tesouro; 100%: decide o valor) e linka as duas calculadoras.
- **Correção de precisão sobre a fala:** "a virada fica perto de vinte mil reais" vale para 2 anos (R$ 19.400); em 1 ano, o
  prazo do vídeo, ela fica em ~R$ 17.100, e em 6 meses em ~R$ 16 mil. O post dá os três. O vídeo continua certo no sentido
  (com R$ 10 mil o Tesouro leva, com R$ 50 mil o CDB). As páginas do Tesouro Direto e do CDB passaram a dizer "entre R$ 16 mil e
  R$ 20 mil, conforme o prazo" no mesmo dia.
