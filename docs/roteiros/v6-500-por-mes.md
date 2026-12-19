# Roteiro de gravação — V6 R$ 500 por mês em 5, 10 e 20 anos

**Página:** https://calculosonline.com.br/calculadora/juros-compostos
**Post associado (regra F93):** `quanto-rende-500-reais-por-mes` (F104, escrito em 18/12)
**Feature:** F91, pauta aprovada em 25/11/2026.
**Escrito em:** 18/12/2026, no molde da V5 | **Status:** ✅ texto aprovado em 18/12/2026; publicado em 19/12/2026

Duas versões: **vídeo normal** (horizontal, ~1:25 + 10 s de tela final) e **Short** (vertical, ~25 s).
O público é quem quer começar a guardar um valor fixo por mês e não sabe aonde isso chega.

---

## Antes de gravar: a taxa em porcentagem

A calculadora de juros compostos pedia a taxa em decimal (`0.008` = 0,8%), e quem digitava `1` recebia 100% ao mês. Corrigido
em 18/12 (v0.58.1), junto com um exemplo errado do texto. **Gravar só depois do deploy da v0.58.1.**

---

## Os números do vídeo

R$ 500 por mês, começando do zero, a 0,8% ao mês (10,03% ao ano). Saem do motor do site:

| Prazo | Você guardou | Juros | Total |
|---|---:|---:|---:|
| 5 anos (60 meses) | R$ 30.000,00 | R$ 8.311,93 | R$ 38.311,93 |
| 10 anos (120 meses) | R$ 60.000,00 | R$ 40.108,73 | R$ 100.108,73 |
| 20 anos (240 meses) | R$ 120.000,00 | R$ 240.565,61 | R$ 360.565,61 |

- De 10 para 20 anos, o total fica 3,6 vezes maior.
- Os juros passam o valor guardado no **mês 159** (13 anos e 3 meses).
- Com inflação de 4,82% ao ano o tempo todo, R$ 360.565,61 daqui a 20 anos compram o que cerca de **R$ 140 mil** compram hoje.

**Por que falar os valores:** a taxa é um exemplo fixo, não a do mercado. A conta não muda quando o Copom muda a Selic.

## Fatos que o roteiro respeita

| Fato | Conferência em 18/12/2026 |
|---|---|
| Totais, juros e mês 159 | ✅ `calcularJurosCompostos`, com depósito no fim de cada mês |
| A calculadora não desconta imposto nem inflação | ✅ O motor só aplica a taxa |
| IPCA de 4,82% em 12 meses | ✅ Referência do site, de 13/12/2026. Conferir de novo no dia de publicar |
| Imposto da renda fixa | ✅ Lei 11.033/2004, art. 1º (conferida na V4) |

**Não falar:** a taxa, o nome de um investimento como recomendação, nome de banco. Nada de "você vai ter": é uma simulação.

---

# 1. VÍDEO NORMAL (~1:25 + tela final)

### Gancho
**Tela:** clipe de IA (1,3 s), depois o topo da página; o cursor desce até o formulário.
> "Quinhentos reais por mês. Quanto isso vira em cinco, dez e vinte anos? Vamos fazer a conta."

> **Abertura de 1 s.**

### A simulação
**Tela:** capital inicial `0`, taxa `0,8`, mensal, aporte `500`.
> "Aqui no Cálculos Online, começo do zero, com quinhentos reais por mês. A taxa na tela é só um exemplo. Troque pela do seu investimento."

### Cinco anos
**Tela:** prazo `60`; **Calcular Montante**; destaque em "Aportes Mensais" e "Montante Final".
> "Em cinco anos, você guardou trinta mil reais. Com os juros, são trinta e oito mil."

### Dez anos
**Tela:** prazo `120`; **Calcular Montante**; mesmos destaques.
> "Em dez anos, saíram do seu bolso sessenta mil. E o total passa de cem mil."

### Vinte anos
**Tela:** prazo `240`; **Calcular Montante**; mesmos destaques.
> "Em vinte anos, você guardou cento e vinte mil. E o total passa de trezentos e sessenta mil. O dobro do tempo deu mais de três vezes o dinheiro."

### Por que cresce assim
**Tela:** tabela mês a mês; parar no mês 159.
> "É o juro sobre juro. No começo, quase tudo é dinheiro seu. Depois, os juros de cada mês também rendem. Nesta conta, com uns treze anos, os juros já somam mais do que você guardou."

### Dois cuidados
**Tela:** volta ao "Montante Final".
> "Agora, dois cuidados. Esta conta não desconta o imposto de renda. E, em vinte anos, os preços sobem. Trezentos e sessenta mil vão comprar bem menos do que compram hoje."

### Fechamento
**Tela:** topo da página.
> "Faça a conta com o seu valor e o seu prazo. É grátis, sem cadastro. O link está na descrição."

> **Tela final de 10 s.**

---

# 2. SHORT (~25 s)

| Bloco | Pílula | Fala | Tela |
|---|---|---|---|
| gancho | texto grande `R$ 500|POR MÊS` | "Quinhentos reais por mês. Quanto vira em vinte anos?" | clipe de IA (1,3 s), depois o formulário |
| cinco | `5 ANOS` | "Em cinco anos, trinta e oito mil." | "Montante Final" |
| dez | `10 ANOS` | "Em dez, passa de cem mil." | "Montante Final" |
| vinte | `20 ANOS` | "Em vinte, passa de trezentos e sessenta mil. E só cento e vinte mil saíram do seu bolso." | "Aportes Mensais" e "Montante Final" |
| fecho | — | "É uma taxa de exemplo, sem o imposto. Simule com a sua." | campo da taxa |
| cta | cartão final (`/calculadora/juros-compostos`) | fecho gravado na V1 (`10-cta`), sem crédito | |

---

## Clipe de IA (Higgsfield)

Mesmo formato da V7 do Recibo Fácil (`../recibofacil/docs/roteiros/v7-orcamento.md`): **um clipe só, na abertura dos dois
vídeos**, 1,3 s, por cima da voz. Quem gera é o Paulo; o assistente confere quadro a quadro e escolhe o trecho.

**Na ferramenta:** texto para vídeo, modelo realista, maior resolução, 5 s. Gerar **duas vezes: 16:9 e 9:16**, escolhendo a
proporção no campo da ferramenta. Salvar em `~/Vídeos/calculosonline/calculosonline-v6/ia/` e
`~/Vídeos/calculosonline/calculosonline-v6-short/ia/`.

```
Cinematic, photorealistic 5-second shot. Tight close-up of a clear glass jar on a
wooden kitchen table in a small Brazilian apartment, soft morning light from a
window. The jar is already one third full of coins. Right from the first frame, an
adult hand in a plain light-blue long sleeve drops coins into the jar one after
another; the coins fall and settle on the pile. The coins are small, seen edge-on
and slightly out of focus, with smooth plain faces. Only the hand, sleeve, jar and
table in frame. The camera stays still. Shallow depth of field, natural colors.
No text, no numbers, no logos, no labels. No dialogue, quiet ambient sound only.
```

**Negativo** (se houver o campo): `text, letters, numbers, engraved numbers, banknotes, captions, watermark, logo, label, face,
extra fingers, distorted hands, cartoon, illustration, 3D render`

**Conferir:** cinco dedos; a moeda cai e fica no pote, sem sumir nem atravessar o vidro; nenhum número ou letra legível.

**Resultado (18/12, 1ª geração; conferido a 6 quadros por segundo e em resolução cheia): os dois aprovados.** 5,04 s, 24 fps, áudio
descartado. As moedas têm um relevo leve, sem número nem letra legível. Vieram com as pastas trocadas; já estão nas certas.
- **16:9:** `calculosonline-v6/ia/hf_20261219_021016_5cd232ad-….mp4`, 1280 × 720. Uso: **1,7 a 3,0 s** (a mão desce e solta a moeda).
- **9:16:** `calculosonline-v6-short/ia/hf_20261219_021002_8b272695-….mp4`, 720 × 1280. Uso: **0,7 a 2,0 s** (a moeda cai no pote).

---

## Metadados

### Vídeo normal
- **Título:** `R$ 500 por mês: quanto vira em 5, 10 e 20 anos?`
- **Descrição** (os capítulos entram depois do corte final):
  ```
  Calculadora de juros compostos, grátis e sem cadastro:
  https://calculosonline.com.br/calculadora/juros-compostos?utm_source=youtube&utm_medium=video&utm_campaign=v6-500-por-mes

  Quanto R$ 500 por mês viram em 5, 10 e 20 anos, começando do zero, e por que o total
  cresce mais rápido no fim: os juros de cada mês também rendem.

  Exemplo do vídeo, com taxa de 0,8% ao mês (10,03% ao ano):
  5 anos: guardou R$ 30.000, total de R$ 38.311,93
  10 anos: guardou R$ 60.000, total de R$ 100.108,73
  20 anos: guardou R$ 120.000, total de R$ 360.565,61

  A taxa é um exemplo fixo, não uma promessa de rendimento. Os valores não descontam o
  imposto de renda nem a inflação. Com inflação de 4,82% ao ano (IPCA de 12 meses,
  referência de 13/12/2026), os R$ 360.565,61 daqui a 20 anos comprariam o que cerca de
  R$ 140 mil compram hoje.

  Fontes:
  Imposto de renda na renda fixa (Lei 11.033/2004): https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033.htm
  Calculadora do Cidadão, para conferir a conta (Banco Central): https://www3.bcb.gov.br/CALCIDADAO/publico/exibirFormAplicacaoDepositosRegulares.do?method=exibirFormAplicacaoDepositosRegulares

  Capítulos:
  0:00 R$ 500 por mês
  0:17 Em 5 e em 10 anos
  0:29 Em 20 anos
  0:39 Juro sobre juro
  0:52 O imposto e a inflação
  1:04 Simule com o seu valor

  A cena de abertura foi criada com IA.
  Conteúdo educativo. Não é recomendação de investimento.
  ```
- **Tags:** `500 reais por mês`, `quanto rende 500 por mês`, `juros compostos`, `calculadora de juros compostos`, `investir todo mês`, `guardar dinheiro`, `aporte mensal`
- **Thumbnail:** fundo escuro, `R$ 500 POR MÊS`, três barras (5, 10 e 20 anos) com o valor; selo `20 ANOS: R$ 360 MIL`.
- **Categoria:** Educação. **Público:** não é para crianças.
- **Conteúdo alterado ou sintético: Sim**, por causa do clipe de abertura (sem o clipe, seria "Não").
- **Tela final no Studio:** de **1:11** até o fim (1:21), no lado direito: o vídeo da V5 (R$ 10 mil na poupança) e o botão de inscrição.

### Short
- **Título:** `R$ 500 por mês: quanto vira em 20 anos? #jurosCompostos #investimentos`
- **Descrição:** `R$ 500 por mês em 5, 10 e 20 anos, com taxa de exemplo de 0,8% ao mês, sem descontar o imposto. A cena de abertura foi criada com IA.` + `https://calculosonline.com.br/calculadora/juros-compostos?utm_source=youtube&utm_medium=short&utm_campaign=v6-500-por-mes`
- **Comentário fixado:** `Simule o seu em https://calculosonline.com.br/calculadora/juros-compostos?utm_source=youtube&utm_medium=short&utm_campaign=v6-500-por-mes`
- **Vídeo relacionado:** a V6 normal. **Conteúdo alterado ou sintético: Sim.**

---

## Andamento

- 18/12: texto, números e prompt escritos. Texto aprovado (*"textos aprovados"*), voz gerada (normal 972
  caracteres, 8 falas, ~64 s; Short 257, 5 falas, ~17 s) e taxa em porcentagem pronta (v0.58.1). Post escrito (F104) e
  clipes aprovados. Deploy feito em 18/12. Voz aprovada em 19/12.
- 19/12, **gravação em produção** (v0.59.0, analytics bloqueados): sondas 11:35 e 12:03; normal 12:04–12:05 e, a final, 12:21–12:23; Short
  12:05–12:06 e, a final, 12:16–12:17.
  - **Normal:** `ferramentas/v6/` → `~/Vídeos/calculosonline/calculosonline-v6/v6-final-voz.mp4` (1920×1080, **1:21**, −15,8 LUFS).
  - **Short:** `ferramentas/v6-short/` → `~/Vídeos/calculosonline/calculosonline-v6-short/v6-short-final-voz.mp4` (1080×1920, **24 s**, 10 legendas).
  - **Thumbnail:** `~/Vídeos/calculosonline/calculosonline-v6/v6-thumbnail.png`.
  - Quadros conferidos: valores iguais aos do roteiro, nenhum nome de banco. Links com UTM: 200 e `canonical` limpo.
  - **Falha do site vista na gravação:** na "Evolução mês a mês", ao rolar, o título "Mês" some atrás dos números da 1ª coluna (o
    `thead` fixo não tem `z-index`; `packages/ui/src/CalculatorResult/index.tsx:397`). Aparece de 0:44 a 0:52. Corrigida na v0.59.1
    (o Short não mostra a tabela).
  - **Normal regravada na v0.59.1, 19/12, 13:32–13:33** (1.301 quadros; a tomada das 13:24 saiu com 593, por testes de outra sessão, e
    foi descartada). Mesma duração, voz e capítulos; −15,8 LUFS. Título "Mês" visível em toda a rolagem. A versão anterior está em
    `calculosonline-v6/anterior-titulo-sumindo/`.
  - **Publicado pelo Paulo em 19/12:** normal https://youtu.be/aC4voGhk6CQ (16:18:01), Short
    https://youtube.com/shorts/02y_llA-sr4 (16:29:36). Conferidos na página pública: títulos, descrição e tags; tela final com a V4
    (CDB ou Tesouro Selic), no lugar da V5 do roteiro. Vídeo no post e em `videos.ts` na v0.59.3.
