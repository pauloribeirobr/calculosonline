import { test, expect } from '@playwright/test'
import { encodeShareData } from '../../src/lib/shareLink'

// Trava a F98 (post "CDB ou Tesouro Selic", associado à V4 do canal): os números do post precisam ser os que as
// calculadoras do Tesouro Direto e do CDB dão, e o post e as duas calculadoras se linkam.

const POST = 'cdb-ou-tesouro-selic-qual-rende-mais'

const resultado = (page: import('@playwright/test').Page) =>
  page.getByRole('region', { name: 'Resultado do cálculo' })

test.describe('F98 — post CDB ou Tesouro Selic', () => {
  test('responde 200, tem H1, entra no sitemap e tem imagem social', async ({ page }) => {
    const resposta = await page.goto(`/blog/${POST}`)
    expect(resposta?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('CDB ou Tesouro Selic')
    expect((await page.title()).length).toBeLessThanOrEqual(78)

    const xml = await (await page.request.get('/sitemap.xml')).text()
    expect(xml).toContain(`<loc>https://calculosonline.com.br/blog/${POST}</loc>`)

    const img = await page.request.get(`/blog/${POST}/opengraph-image`)
    expect(img.status()).toBe(200)
  })

  test('publica os valores do motor e linka as fontes', async ({ page }) => {
    await page.goto(`/blog/${POST}`)
    const artigo = page.locator('article')
    for (const valor of [
      'R$ 11.134,37',
      'R$ 11.126,12',
      'R$ 55.591,87',
      'R$ 55.630,62',
      'R$ 55.067,56',
      'R$ 524,31',
      'R$ 11.238,74',
      'R$ 104,37',
      '100,8% do CDI',
      '99,4% do CDI',
      'R$ 1.113,44',
      'R$ 1.112,61',
      'R$ 111.261,25',
      'R$ 111.163,75',
    ]) {
      await expect(artigo.getByText(valor, { exact: false }).first(), valor).toBeVisible()
    }
    for (const href of ['l11033', 'tarifas-de-tesouro-direto', 'fgc.org.br', 'num_ato=00006306', 'historicotaxasjuros']) {
      await expect(artigo.locator(`a[href*="${href}"]`).first(), href).toBeAttached()
    }
  })

  test('não cita instituição financeira pelo nome', async ({ page }) => {
    await page.goto(`/blog/${POST}`)
    const texto = (await page.locator('main').textContent()) ?? ''
    expect(texto).not.toMatch(
      /Banco Master|Banco do Brasil|Bradesco|Itaú|Santander|Nubank|BTG|\bXP\b|\bInter\b|Rico\b|\bCaixa\b|C6|Sofisa|Mercado Pago/,
    )
  })

  test('as duas calculadoras e o post se linkam', async ({ page }) => {
    for (const slug of ['tesouro-direto', 'cdb']) {
      await page.goto(`/calculadora/${slug}`)
      await expect(page.locator('article').locator(`a[href="/blog/${POST}"]`).first(), slug).toBeAttached()
    }
    await page.goto(`/blog/${POST}`)
    for (const slug of ['tesouro-direto', 'cdb']) {
      await expect(page.locator('article').locator(`a[href="/calculadora/${slug}"]`).first(), slug).toBeVisible()
    }
  })
})

test('as duas calculadoras dão a virada por prazo, não "perto de R$ 20 mil"', async ({ page }) => {
  // Em 12 meses a virada fica em ~R$ 17.100 (casos abaixo); "perto de R$ 20 mil" só valia para 24 meses.
  for (const slug of ['tesouro-direto', 'cdb']) {
    await page.goto(`/calculadora/${slug}`)
    // O MDX quebra a frase em linhas, e o textContent guarda a quebra.
    const texto = ((await page.locator('article').textContent()) ?? '').replace(/\s+/g, ' ')
    expect(texto, slug).toContain('entre R$ 16 mil e R$ 20 mil, conforme o prazo')
    expect(texto, slug).toContain('R$ 17 mil em 12 meses')
    expect(texto, slug).not.toContain('perto de R$ 20 mil')
  }
})

test.describe('F98 — as calculadoras dão os números do post', () => {
  const tesouro = (valorInicial: number) => ({ valorInicial, tipo: 'selic', prazoMeses: 12 })
  const cdb = (valorInicial: number, percentualCDI: number) => ({
    valorInicial,
    tipo: 'cdi',
    percentualCDI,
    prazoMeses: 12,
  })
  const casos: Array<[string, Record<string, unknown>, string]> = [
    ['tesouro-direto', tesouro(50000), '55.591,87'],
    ['cdb', cdb(50000, 100), '55.630,62'],
    ['cdb', cdb(50000, 90), '55.067,56'],
    ['cdb', cdb(10000, 110), '11.238,74'],
    ['tesouro-direto', tesouro(1000), '1.113,44'],
    ['cdb', cdb(1000, 100), '1.112,61'],
    ['tesouro-direto', tesouro(100000), '111.163,75'],
    ['cdb', cdb(100000, 100), '111.261,25'],
    // "A resposta em três linhas": 101% passa o Tesouro com R$ 10 mil (11.134,37); 98% perde com R$ 100 mil.
    ['cdb', cdb(10000, 101), '11.137,39'],
    ['cdb', cdb(100000, 98), '111.036,02'],
    // "Cerca de R$ 17 mil" em 1 ano: com R$ 17.000 o Tesouro leva por R$ 0,03; com R$ 17.100, o CDB por R$ 0,09.
    ['tesouro-direto', tesouro(17000), '18.914,44'],
    ['cdb', cdb(17000, 100), '18.914,41'],
    ['tesouro-direto', tesouro(17100), '19.025,58'],
    ['cdb', cdb(17100, 100), '19.025,67'],
  ]
  for (const [slug, entrada, valor] of casos) {
    test(`${slug} ${JSON.stringify(entrada)}: R$ ${valor}`, async ({ page }) => {
      await page.goto(`/calculadora/${slug}?d=${encodeShareData(entrada)}`)
      await expect(resultado(page)).toContainText(valor)
    })
  }
})
