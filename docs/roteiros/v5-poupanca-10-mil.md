# Roteiro de gravação — V5 R$ 10 mil parados na poupança

**Páginas:** https://calculosonline.com.br/calculadora/poupanca, `/calculadora/tesouro-direto` e `/calculadora/cdb`
**Post associado (regra F93):** `quanto-rende-10-mil-na-poupanca` (F95, escrito em 02/12); vídeo no post na v0.49.2
**Feature:** F91, pauta aprovada em 25/11/2026. Marcada para 03/12.
**Escrito em:** 02/12/2026, no molde da V4 | **Status:** ✅ texto aprovado em 02/12/2026; publicado em 03/12: [normal](https://youtu.be/Ec3WmirIR6o) · [Short](https://youtube.com/shorts/a1b_4DFpsj0)

Duas versões: **vídeo normal** (horizontal, ~1:30 + 10 s de tela final) e **Short** (vertical, ~30 s).
O público é quem deixa o dinheiro na poupança e nunca fez a conta.

---

## A calculadora foi corrigida antes (F94)

Ela usava TR zero e mostrava R$ 10.616,78. Com a taxa do Banco Central, mostra **R$ 10.836,11**. **Gravar só depois do
deploy da v0.49.0.** No V1, já publicado, a tela mostra o valor antigo; a frase falada continua certa.

---

## Os números do vídeo

R$ 10 mil por 12 meses, com Selic de 13,75% e CDI de 13,65% ao ano:

| Onde | Valor final, sem imposto a pagar | Diferença para a poupança |
|---|---:|---:|
| Poupança (com a TR atual) | R$ 10.836,11 | — |
| Tesouro Selic | R$ 11.134,37 | + R$ 298,26 |
| CDB de 100% do CDI | R$ 11.126,12 | + R$ 290,01 |
| CDB de 70% do CDI | R$ 10.788,29 | **− R$ 47,82** |

Os quatro saem do motor do site. O CDB só passa a poupança a partir de 75% do CDI (com 74%, perde).

## Fatos que o roteiro respeita

| Fato | Conferência em 02/12/2026 |
|---|---|
| Selic 13,75% e CDI 13,65% | ✅ Banco Central, séries 432 e 4389 |
| Poupança 0,6714% e TR 0,1705%, de 01/12/2026 a 01/01/2027 | ✅ Banco Central, séries 195 e 226 |
| Poupança paga 0,5% ao mês + TR quando a Selic passa de 8,5% | ✅ Lei 8.177/1991, art. 12, com a redação da Lei 12.703/2012 (texto da Câmara) |
| Poupança não paga imposto de renda | ✅ Lei 8.981/1995, art. 68, III (texto da Câmara). A Lei 11.033/2004, que o site citava, não trata de poupança |
| Rende só na data de aniversário | ✅ Lei 8.177/1991, art. 12, §§ 2º a 4º |
| O FGC cobre poupança e CDB até R$ 250 mil por CPF e instituição | ✅ Página do FGC |
| Imposto de 17,5% em 12 meses no Tesouro e no CDB | ✅ Conferido na V4, em 01/12 |

**Copom:** a série 432 traz a Selic atual até 09/12, sinal de que a próxima decisão é nessa data. Confirmar no Banco
Central. Se a taxa mudar, atualizar a descrição; a fala continua valendo se a ordem entre os quatro não mudar.

**Não falar:** taxas, valores finais, limite do FGC e nome de banco. O número do CDB (70%) é falado com "com os juros de hoje".

**Cuidado na tela:** o texto da página da poupança cita um banco no começo e no fim. Ir para "Data de aniversário" com corte
seco, sem rolar por esses trechos.

---

# 1. VÍDEO NORMAL (~1:30 + tela final)

### Gancho
**Tela:** topo da página da poupança; o cursor desce até o formulário.
> "Dez mil reais parados na poupança. Quanto você deixa de ganhar em um ano? Vamos fazer a conta."

> **Abertura de 1 s.**

### A poupança
**Tela:** valor `10000`, prazo `12`; **Calcular Poupança**; destaque em "Montante Final".
> "Aqui no Cálculos Online, dez mil reais, doze meses, sem nenhum depósito novo. A poupança não paga imposto de renda. Então, este é o valor que fica com você."

### O Tesouro Selic
**Tela:** página do Tesouro; valor `10000`, prazo `12`; **Calcular Tesouro Direto**; destaque na linha do IR, depois em "Montante Líquido".
> "Agora, o mesmo dinheiro no Tesouro Selic, pelo mesmo tempo. Aqui tem imposto de renda. E mesmo depois do imposto, sobra mais do que na poupança."

### O CDB
**Tela:** página do CDB; valor `10000`, percentual `100`, prazo `12`; **Calcular CDB**; destaque em "Montante Líquido".
> "Num cê dê bê de cem por cento do cê dê í, o resultado fica bem perto do Tesouro Selic. E também passa na frente da poupança."

### Quando a poupança ganha
**Tela:** percentual `70`; **Calcular CDB**; destaque em "Montante Líquido".
> "Mas cuidado: nem todo cê dê bê ganha. Com os juros de hoje, um cê dê bê de setenta por cento do cê dê í rende menos que a poupança, porque paga imposto. Confira sempre o percentual."

### O aniversário
**Tela:** corte seco para "Data de aniversário" na página da poupança.
> "E tem mais um detalhe. A poupança rende uma vez por mês, na data de aniversário. Quem saca um dia antes perde o rendimento daquele mês."

### A garantia
**Tela:** corte seco para "Garantia do FGC na poupança".
> "E a segurança? O cê dê bê e a poupança têm a mesma proteção, do Fundo Garantidor de Créditos, até um limite por pessoa em cada banco. O Tesouro Selic é garantido pelo Tesouro Nacional."

### Fechamento
**Tela:** topo da página da poupança.
> "Antes de deixar parado, simule com o seu valor e o seu prazo. É grátis, sem cadastro. Os links estão na descrição."

> **Tela final de 10 s.**

---

# 2. SHORT (~30 s)

| Bloco | Pílula | Fala | Tela |
|---|---|---|---|
| gancho | texto grande `R$ 10 MIL|NA POUPANÇA` | "Dez mil reais na poupança. Quanto você deixa de ganhar em um ano?" | formulário da poupança |
| poupança | `POUPANÇA` | "Na poupança, sem imposto, você fica com este valor." | "Montante Final" |
| tesouro | `TESOURO SELIC` | "No Tesouro Selic, mesmo pagando imposto, sobra mais." | "Montante Líquido" |
| cdb | `CDB 70%` | "Mas, com os juros de hoje, um cê dê bê de setenta por cento do cê dê í perde da poupança." | CDB a 70%, "Montante Líquido" |
| fecho | — | "Simule com o seu valor." | resultado |
| cta | cartão final (`/calculadora/poupanca`) | fecho gravado na V1 (`10-cta`), sem crédito | |

---

## Metadados

### Vídeo normal
- **Título:** `R$ 10 mil na poupança: quanto você deixa de ganhar em 1 ano`
- **Descrição** (os capítulos entram depois do corte final):
  ```
  Simulador da poupança, grátis e sem cadastro:
  https://calculosonline.com.br/calculadora/poupanca?utm_source=youtube&utm_medium=video&utm_campaign=v5-poupanca-10-mil

  Simulador do Tesouro Selic:
  https://calculosonline.com.br/calculadora/tesouro-direto?utm_source=youtube&utm_medium=video&utm_campaign=v5-poupanca-10-mil

  Simulador de CDB:
  https://calculosonline.com.br/calculadora/cdb?utm_source=youtube&utm_medium=video&utm_campaign=v5-poupanca-10-mil

  A poupança não paga imposto de renda, mas rende menos. Com R$ 10 mil por 12 meses, o
  Tesouro Selic e um CDB de 100% do CDI deixam mais dinheiro, mesmo com o imposto. Já um
  CDB de 70% do CDI perde da poupança. Com os juros de hoje, o CDB só passa a poupança a partir de 75%.

  Exemplo do vídeo, R$ 10 mil por 12 meses:
  Poupança: R$ 10.836,11
  Tesouro Selic: R$ 11.134,37
  CDB de 100% do CDI: R$ 11.126,12
  CDB de 70% do CDI: R$ 10.788,29

  Taxas do Banco Central em 02/12/2026: Selic de 13,75% ao ano, CDI de 13,65% ao ano e
  poupança de 0,6714% ao mês (0,5% + TR). As taxas mudam.

  Fontes:
  Poupança, TR, Selic e CDI (Banco Central): https://www.bcb.gov.br/estatisticas/remuneradepositospoupanca
  Regra da poupança (Lei 8.177/1991, art. 12): https://www2.camara.leg.br/legin/fed/lei/1991/lei-8177-1-marco-1991-365113-normaatualizada-pl.html
  Poupança sem imposto (Lei 8.981/1995, art. 68): https://www2.camara.leg.br/legin/fed/lei/1995/lei-8981-20-janeiro-1995-374786-publicacaooriginal-1-pl.html
  Imposto do CDB e do Tesouro (Lei 11.033/2004): https://www.planalto.gov.br/ccivil_03/_ato2004-2006/2004/lei/l11033.htm
  Garantia (FGC): https://www.fgc.org.br/sobre-garantia-fgc

  Conteúdo educativo. Não é recomendação de investimento.
  ```
- **Tags:** `quanto rende 10 mil na poupança`, `poupança`, `poupança ou tesouro selic`, `poupança ou cdb`, `simulador poupança`, `renda fixa`, `reserva de emergência`
- **Thumbnail:** fundo escuro, `R$ 10 MIL NA POUPANÇA`, os dois resultados lado a lado; selo `+ R$ 298 EM 1 ANO` no Tesouro Selic.
- **Categoria:** Educação. **Uso de IA:** Não. **Público:** não é para crianças.
- **Tela final no Studio:** definir depois do corte final.

### Short
- **Título:** `R$ 10 mil na poupança: quanto você deixa de ganhar? #poupança #tesourodireto`
- **Descrição:** `R$ 10 mil por 1 ano: poupança, Tesouro Selic ou CDB?` + `https://calculosonline.com.br/calculadora/poupanca?utm_source=youtube&utm_medium=short&utm_campaign=v5-poupanca-10-mil`
- **Comentário fixado:** `Simule o seu em https://calculosonline.com.br/calculadora/poupanca`
- **Vídeo relacionado:** a V5 normal.

---

## Andamento

- 02/12: texto aprovado (*"sim"*); calculadora corrigida (F94) e post escrito (F95). **Falta:** testes, commit e deploy (Paulo) →
  voz (com ok do crédito) → gravação → montagem → thumbnail → publicar → vídeo no post e em `src/lib/videos.ts`.
- 03/12: v0.49.0 no ar. **Voz** (`voz/v5.json`, `voz/v5-short.json`): normal 1.139 caracteres, 8 falas, ~75 s; Short 5 falas,
  ~19 s, com o fecho `10-cta` da V1. Duas falas do Short (02 e 03) saíram na 1ª geração com o texto da coluna "Tela" (o
  script de extração pegou a coluna errada) e foram refeitas avulsas, +103 caracteres; ficaram mais lentas que as vizinhas.
  Conferir o JSON contra o roteiro antes de gerar. Voz aprovada pelo Paulo (*"voz aprovada, no ar em prd, pode gravar"*).
- 03/12, **gravação em produção** (v0.49.1, analytics bloqueados): sonda 13:04, normal 13:06–13:09 (2 tomadas), Short 14:24–14:25.
  - **Normal:** `ferramentas/v5/` → `~/Vídeos/calculosonline/calculosonline-v5/v5-final-voz.mp4` (1920×1080, **1:31**, −15,6 LUFS).
    Tela final a partir de **1:21**. A cena da garantia termina na linha "Quem garante" da página do Tesouro.
  - **Short:** `ferramentas/v5-short/` → `~/Vídeos/calculosonline/calculosonline-v5-short/v5-short-final-voz.mp4` (1080×1920, **26,6 s**, 10 legendas).
  - **Thumbnail:** `~/Vídeos/calculosonline/calculosonline-v5/v5-thumbnail.png`.
  - **Capítulos:** 0:00 R$ 10 mil na poupança · 0:19 Tesouro Selic · 0:29 CDB de 100% e de 70% do CDI · 0:50 A data de
    aniversário · 1:00 A garantia · 1:12 Simule com o seu valor.
  - Quadros conferidos: valores iguais aos do roteiro, nenhum nome de banco. Links com UTM: 200 e `canonical` limpo.
- 03/12, ~18h45: **publicados** [normal](https://youtu.be/Ec3WmirIR6o) e [Short](https://youtube.com/shorts/a1b_4DFpsj0); título, descrição e links conferidos na página pública. Vídeo no post na v0.49.2.
