import { test, expect } from '@playwright/test'
import { encodeShareData } from '../../src/lib/shareLink'

// Trava a F99 (calculadora de seguro-desemprego, Raio-X de 17/12/2026): os números do MDX são os que a
// calculadora dá, as fontes oficiais estão linkadas, e rescisão e posts trabalhistas apontam para a página.
//
// Tabela de 2026 do MTE (vigência a partir de 11/01/2026) e salário mínimo de R$ 1.621. Na virada para
// 2027 (tabela nova em janeiro, pelo INPC, e mínimo novo), os valores abaixo mudam junto com o MDX.

const CAMINHO = '/calculadora/seguro-desemprego'

const resultado = (page: import('@playwright/test').Page) =>
  page.getByRole('region', { name: 'Resultado do cálculo' })

const entrada = (
  salario1: number,
  mesesTrabalhados: number,
  solicitacao: '1' | '2' | '3',
  salario2 = 0,
  salario3 = 0,
) => ({ salario1, salario2, salario3, mesesTrabalhados, solicitacao })

test.describe('F99 — página do seguro-desemprego', () => {
  test('responde 200, tem título com o ano, entra no sitemap e tem imagem social', async ({ page }) => {
    const resposta = await page.goto(CAMINHO)
    expect(resposta?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Seguro-Desemprego')
    const titulo = await page.title()
    expect(titulo).toContain('Seguro-Desemprego 2026')
    expect(titulo.length).toBeLessThanOrEqual(78)

    const xml = await (await page.request.get('/sitemap.xml')).text()
    expect(xml).toContain(`<loc>https://calculosonline.com.br${CAMINHO}</loc>`)

    const img = await page.request.get(`${CAMINHO}/opengraph-image`)
    expect(img.status()).toBe(200)
  })

  test('publica a tabela de 2026 e os exemplos, e linka as fontes oficiais', async ({ page }) => {
    await page.goto(CAMINHO)
    const artigo = page.locator('article')
    for (const valor of [
      'R$ 2.222,17',
      'R$ 3.703,99',
      'R$ 1.777,74',
      'R$ 2.518,65',
      'R$ 1.621,00',
      'R$ 2.026,24',
      'R$ 10.833,30',
      'R$ 6.484,00',
      'R$ 2.116,66',
      'R$ 8.466,64',
      'R$ 12.593,25',
      'R$ 1.916,66',
      'R$ 5.749,98',
      'R$ 2.066,66',
      'R$ 10.074,60',
    ]) {
      await expect(artigo.getByText(valor, { exact: false }).first(), valor).toBeAttached()
    }
    for (const href of [
      'mte-reajusta-valores-do-beneficio-seguro-desemprego',
      'Resolucao-no-957-de-21-de-setembro-de-2022',
      'leis/l7998.htm',
      'decreto-lei/del5452.htm',
    ]) {
      await expect(artigo.locator(`a[href*="${href}"]`).first(), href).toBeAttached()
    }
  })

  test('o FAQ vira FAQPage', async ({ page }) => {
    await page.goto(CAMINHO)
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents()
    const faq = ld.find((t) => t.includes('"FAQPage"'))
    expect(faq, 'sem FAQPage').toBeTruthy()
    expect(faq).toContain('Qual é o valor máximo do seguro-desemprego em 2026?')
    expect(faq).toContain('Quem faz acordo com a empresa tem direito ao seguro-desemprego?')
  })

  test('a solicitação é escolhida por botão de opção, não por <select>', async ({ page }) => {
    await page.goto(CAMINHO)
    const form = page.getByLabel('Formulário da Seguro-Desemprego')
    await expect(form.locator('select')).toHaveCount(0)
    await expect(form.locator('input[type="radio"]')).toHaveCount(3)
  })
})

test.describe('F99 — a calculadora dá os números da página', () => {
  const casos: Array<[string, ReturnType<typeof entrada>, string[]]> = [
    // Abertura: R$ 3.000, 24 meses, 1º pedido.
    ['abertura', entrada(3000, 24, '1'), ['2.166,66', '10.833,30', '5 parcelas']],
    // Ana: a faixa dá R$ 1.600 e vale o mínimo.
    ['Ana (piso)', entrada(2000, 14, '1', 2000, 2000), ['1.621,00', '6.484,00', '1.600,00']],
    // Bruno: média de três salários diferentes.
    ['Bruno (média)', entrada(3000, 15, '1', 2800, 2900), ['2.900,00', '2.116,66', '8.466,64']],
    // Carla: teto, 2º pedido.
    ['Carla (teto)', entrada(5000, 30, '2'), ['2.518,65', '12.593,25', '5 parcelas']],
    // Diego: 3º pedido com 8 meses.
    ['Diego (3º pedido)', entrada(2500, 8, '3'), ['1.916,66', '5.749,98', '3 parcelas']],
    // FAQ: só dois salários.
    ['dois salários', entrada(3200, 12, '1', 2400), ['2.800,00', '2.066,66']],
  ]
  for (const [nome, dados, valores] of casos) {
    test(`${nome}`, async ({ page }) => {
      await page.goto(`${CAMINHO}?d=${encodeShareData(dados)}`)
      for (const valor of valores) await expect(resultado(page), valor).toContainText(valor)
    })
  }

  test('com 11 meses no 1º pedido, não há direito (o Bruno do exemplo)', async ({ page }) => {
    await page.goto(`${CAMINHO}?d=${encodeShareData(entrada(3000, 11, '1'))}`)
    await expect(resultado(page)).toContainText('sem direito nesta solicitação')
    await expect(resultado(page)).toContainText('12 meses dentro dos 18 meses')
    await expect(resultado(page)).not.toContainText('Total do seguro-desemprego')
  })
})

test('rescisão e os posts trabalhistas linkam a calculadora nova', async ({ page }) => {
  for (const caminho of [
    '/calculadora/rescisao-trabalhista',
    '/blog/rescisao-por-acordo-mutuo-quanto-voce-recebe',
    '/blog/direitos-trabalhistas-na-demissao-guia-completo',
  ]) {
    await page.goto(caminho)
    await expect(page.locator('article').locator(`a[href="${CAMINHO}"]`).first(), caminho).toBeAttached()
  }
})
