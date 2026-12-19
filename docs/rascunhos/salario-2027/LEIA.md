# Rascunho: post "Salário mínimo, INSS e IRRF 2027: o que muda no seu salário"

Possibilidade 1 do Raio-X de 17/12/2026 (`docs/semanas/2026-12-17.md`), aprovada pelo Paulo no mesmo dia (*"sim, faça
o post de 2027 e o Dataset do INSS"*). Escrito em 17/12/2026, **fora do site** de propósito: o texto depende do
decreto do mínimo (fim de dezembro) e da portaria do INSS (janeiro). Fica aqui pronto para ir ao ar **no dia do
decreto**, junto com o passo 4 do `docs/virada-2027.md`.

- `post.mdx`: o corpo do post. Todo `⟦...⟧` é um valor que só existe depois do decreto ou da portaria. Os blocos
  `{/* ETAPA 1 */}` valem até a portaria do INSS; os comentários `{/* ETAPA 2: ... */}` têm o texto que os substitui
  no dia da portaria.
- Fontes já conferidas em 17/12/2026, todas no texto: Lei 14.663/2023, art. 3º (regra do mínimo e arredondamento para
  o real acima); Lei 15.077/2024, art. 4º e LC 200/2023, art. 5º, §1º (ganho real entre 0,6% e 2,5%); Decretos
  12.342/2024 (R$ 1.518) e 12.797/2025 (R$ 1.621); IBGE/SIDRA (INPC de 12 meses até nov/2025 = 4,18%, até nov/2026 =
  4,89%; PIB 2024 = 3,4%, PIB 2025 = 2,5%); CLT, art. 459, §1º; Lei 8.212, art. 20, §1º; Lei 8.213, arts. 33 e 41-A;
  Lei 15.270/2025 (redutor mensal sem prazo; redução anual a partir da declaração 2027). Conta de 2026 que fecha:
  1.518 × 1,0418 × 1,025 = 1.620,99 → R$ 1.621.
- Números de motor já no texto: redutor de R$ 179,75 (R$ 6.000) e R$ 46,61 (R$ 7.000) (`calcularRedutorIRRF`); tabela
  da declaração 2027 copiada do `irpf.mdx` (travada no e2e da calculadora de IRPF).

## Dia do decreto (etapa 1)

1. Ler o decreto no Planalto (`curl --http1.1 -A 'Mozilla/5.0 (X11; Linux x86_64) Chrome/130'`) e preencher:
   `⟦DECRETO_NOME⟧` ("Decreto nº 12.xxx/2026"), `⟦DECRETO_URL⟧`, `⟦MINIMO⟧` (formato "1.743"), `⟦DIARIO⟧`,
   `⟦HORARIO⟧` (do parágrafo único do decreto).
2. Calcular: `⟦AUMENTO_REAIS⟧` ("R$ 122"), `⟦AUMENTO_PCT⟧` ("7,5%", 1 casa), `⟦GANHO_REAL⟧` = mínimo sem
   arredondamento ÷ (1.621 × 1,0489) − 1 (conferir que fica entre 0,6% e 2,5% e que o PIB de 2025 no SIDRA segue 2,5%;
   se o decreto não fechar com a conta, **parar** e escrever a linha 2027 só com o que o decreto diz),
   `⟦CONTA_2027⟧` (1.621 × 1,0489 × (1 + ganho), com centavos), `⟦EXEMPLO_HORA⟧` (88 × horário).
3. Pelo motor, **depois de `TABELAS_2027` entrar** (passo 1 do `virada-2027.md`): `⟦ABONO_6⟧` e `⟦ABONO_1⟧`
   (`valorAbonoSalarial`), `⟦DAS_INSS⟧`, `⟦DAS_COMERCIO⟧`, `⟦DAS_SERVICOS⟧`, `⟦DAS_AMBOS⟧` (calculadora do DAS MEI, com o R$ 1 de CBS e IBS
   que o motor soma desde 01/01/2027, F103: calcular com data de 2027).
4. `⟦TETO_INSS_CELULA⟧` = "Sai em janeiro". Apagar os comentários `{/* ETAPA 2 ... */}` só no dia da portaria
   (deixar até lá: são o roteiro da etapa 2).
5. Reler a Receita (`gov.br/receitafederal/.../tabelas/2027`, que dava 404 em 17/12) e o Planalto: se saiu lei que mexe
   na tabela mensal do IRRF, a seção "Imposto de renda na fonte" muda.
6. Copiar para `apps/web/content/blog/salario-minimo-inss-irrf-2027-o-que-muda.mdx` (sem o comentário do topo) e
   pôr a entrada abaixo no `blogRegistry` (`apps/web/src/lib/blog.ts`). Conferir `grep -c '⟦' ` = 0 no arquivo publicado.
7. Links de volta: uma linha no `salario-liquido.mdx`, no `inss.mdx` e no `das-mei.mdx` apontando para o post (com
   `dataAtualizacao` de cada um); o `postsDaCalculadora` já põe o post no bloco de posts dessas calculadoras.
8. e2e abaixo em `apps/web/tests/e2e/blog-salario-2027.spec.ts`; `llms.txt` (linha do post, se o blog estiver lá);
   CHANGELOG, FEATURES, MEMORY, acompanhamento (medir: impressões e cliques de "salário mínimo 2027" no GSC e no BWT).
9. Deploy (o Paulo faz o push), conferir em produção, IndexNow do post e das calculadoras mexidas,
   `node dados/sitemap-gsc.mjs` e inspeção de URL pela API.

## Dia da portaria do INSS (etapa 2)

1. Preencher `⟦PORTARIA_NOME⟧`, `⟦PORTARIA_URL⟧`, `⟦INPC_ANO⟧`, `⟦TETO_INSS⟧`, `⟦F1_ATE⟧`, `⟦F2_DE⟧` … `⟦F4_DE⟧`,
   `⟦CONTRIB_MAX⟧` (o mesmo valor que o teste do teto confere) e trocar cada bloco ETAPA 1 pelo comentário ETAPA 2.
2. Tabela "Quanto sobra do salário em 2027" e `⟦INSS_3000_*⟧` pelo motor (`calcularSalarioLiquido` com
   `getTabelasDoDia('2026-12-31')` e `getTabelasDoDia('2027-01-31')`). Nada de conta à mão.
3. `dataAtualizacao` do post; acrescentar os valores novos no e2e; IndexNow.

## Entrada do `blogRegistry`

```ts
  {
    // Possibilidade 1 do Raio-X de 17/12/2026: escrito em 17/12, publicado no dia do decreto do mínimo de 2027.
    slug: 'salario-minimo-inss-irrf-2027-o-que-muda',
    titulo: 'Salário mínimo, INSS e IRRF 2027: o que muda no seu salário',
    tituloSeo: 'Salário Mínimo 2027, INSS e IRRF: O Que Muda no Salário',
    descricao:
      'O salário mínimo de 2027, o que muda junto com ele (abono, seguro-desemprego, MEI), as faixas do INSS e o imposto de renda na fonte, com a conta da lei e exemplos.',
    resumo:
      'O mínimo foi a R$ ⟦MINIMO⟧ em 1º de janeiro. Veja a conta da lei, o que sobe junto com ele, quando sai a tabela do INSS e por que quem ganha até R$ 5.000 continua sem imposto.',
    dataPublicacao: '⟦DATA⟧',
    dataAtualizacao: '⟦DATA⟧',
    palavrasChave: [
      'salário mínimo 2027',
      'valor do salário mínimo 2027',
      'tabela inss 2027',
      'irrf 2027',
      'o que muda no salário em 2027',
      'salário mínimo 2027 por hora',
      'das mei 2027',
    ],
    calculadoraPrincipal: 'salario-liquido',
    calculadorasRelacionadas: ['inss', 'irrf', 'abono-salarial', 'seguro-desemprego', 'das-mei', 'irpf'],
    sazonalidade: {
      picoMeses: [12, 1],
      nota: 'Busca pelo mínimo novo pica entre o decreto (fim de dezembro) e o primeiro salário com ele (começo de fevereiro). Virar para 2028 no decreto seguinte.',
    },
    tempoLeituraMin: 6,
  },
```

Título: 55 caracteres (73 com o " | Calculos Online"); descrição: 163.

## e2e (`apps/web/tests/e2e/blog-salario-2027.spec.ts`)

```ts
import { test, expect } from '@playwright/test'

// Trava o post do salário de 2027 (possibilidade 1 do Raio-X de 17/12/2026): publicado, sem marcador de rascunho,
// com os valores do decreto e as fontes oficiais, e ligado às calculadoras.

const POST = 'salario-minimo-inss-irrf-2027-o-que-muda'
const MINIMO = 'R$ ⟦MINIMO⟧'

test.describe('Post salário mínimo, INSS e IRRF 2027', () => {
  test('responde 200, título com 2027, sitemap e imagem social', async ({ page }) => {
    const resposta = await page.goto(`/blog/${POST}`)
    expect(resposta?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('2027')
    const titulo = await page.title()
    expect(titulo).toContain('2027')
    expect(titulo.length).toBeLessThanOrEqual(78)
    const xml = await (await page.request.get('/sitemap.xml')).text()
    expect(xml).toContain(`<loc>https://calculosonline.com.br/blog/${POST}</loc>`)
    expect((await page.request.get(`/blog/${POST}/opengraph-image`)).status()).toBe(200)
  })

  test('nenhum marcador do rascunho chegou ao ar', async ({ page }) => {
    await page.goto(`/blog/${POST}`)
    const texto = (await page.locator('main').textContent()) ?? ''
    expect(texto).not.toContain('⟦')
    expect(texto).not.toContain('ETAPA')
  })

  test('publica o mínimo, a conta da lei e as fontes', async ({ page }) => {
    await page.goto(`/blog/${POST}`)
    const texto = ((await page.locator('main').textContent()) ?? '').replace(/\s+/g, ' ')
    for (const valor of [MINIMO, 'R$ 1.620,99', '4,18%', '4,89%', 'R$ 179,75', 'R$ 46,61', 'R$ 312,89', 'R$ 2.745,03']) {
      expect(texto, valor).toContain(valor)
    }
    const main = page.locator('main')
    for (const href of ['l14663', 'l15077', 'lcp200', 'd12797', 'l15270', 'lcp214', 'lcp238', 'sidra.ibge.gov.br', 'l8212cons', 'del5452']) {
      await expect(main.locator(`a[href*="${href}"]`).first(), href).toBeAttached()
    }
  })

  test('linka as calculadoras de que fala', async ({ page }) => {
    await page.goto(`/blog/${POST}`)
    const main = page.locator('main')
    for (const slug of ['abono-salarial', 'seguro-desemprego', 'das-mei', 'inss', 'irrf', 'irpf']) {
      await expect(main.locator(`a[href="/calculadora/${slug}"]`).first(), slug).toBeAttached()
    }
  })
})
```
