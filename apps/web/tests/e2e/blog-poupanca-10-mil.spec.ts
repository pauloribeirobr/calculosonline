import { test, expect } from '@playwright/test'
import { encodeShareData } from '../../src/lib/shareLink'

// Trava a F95 (post da poupança, associado à V5 do canal) e a F94 (TR na poupança): os números do
// post, da página e da calculadora precisam ser os mesmos.

const POST = 'quanto-rende-10-mil-na-poupanca'

const resultado = (page: import('@playwright/test').Page) =>
  page.getByRole('region', { name: 'Resultado do cálculo' })

test.describe('F95 — post da poupança', () => {
  test('responde 200, tem H1, entra no sitemap e tem imagem social', async ({ page }) => {
    const resposta = await page.goto(`/blog/${POST}`)
    expect(resposta?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('R$ 10 mil na poupança')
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
      'R$ 10.067,14',
      'R$ 10.409,66',
      'R$ 10.836,11',
      'R$ 11.742,12',
      'R$ 11.134,37',
      'R$ 11.126,12',
      'R$ 10.788,29',
      'R$ 298,26',
      'R$ 21.672,21',
      'R$ 108.361,07',
    ]) {
      await expect(artigo.getByText(valor, { exact: false }).first(), valor).toBeVisible()
    }
    for (const href of ['lei-8177', 'lei-8981', 'remuneradepositospoupanca', 'fgc.org.br']) {
      await expect(artigo.locator(`a[href*="${href}"]`).first(), href).toBeAttached()
    }
  })

  test('não cita instituição financeira pelo nome', async ({ page }) => {
    await page.goto(`/blog/${POST}`)
    const texto = (await page.locator('main').textContent()) ?? ''
    expect(texto).not.toMatch(
      /Banco Master|Banco do Brasil|Bradesco|Itaú|Santander|Nubank|BTG|\bXP\b|\bInter\b|Rico\b|\bCaixa\b/,
    )
  })

  test('a calculadora e o post se linkam', async ({ page }) => {
    await page.goto('/calculadora/poupanca')
    await expect(page.locator('article').locator(`a[href="/blog/${POST}"]`).first()).toBeAttached()
    await page.goto(`/blog/${POST}`)
    await expect(
      page.locator('article').locator('a[href="/calculadora/poupanca"]').first(),
    ).toBeVisible()
  })
})

test.describe('F94 — a calculadora dá os números do post', () => {
  const casos: Array<[string, Record<string, unknown>, string]> = [
    ['poupanca', { valorInicial: 10000, prazoMeses: 12 }, '10.836,11'],
    ['tesouro-direto', { valorInicial: 10000, tipo: 'selic', prazoMeses: 12 }, '11.134,37'],
    ['cdb', { valorInicial: 10000, tipo: 'cdi', percentualCDI: 100, prazoMeses: 12 }, '11.126,12'],
    ['cdb', { valorInicial: 10000, tipo: 'cdi', percentualCDI: 70, prazoMeses: 12 }, '10.788,29'],
    // Os dois lados do empate de 12 meses: 74% perde da poupança, 75% ganha.
    ['cdb', { valorInicial: 10000, tipo: 'cdi', percentualCDI: 74, prazoMeses: 12 }, '10.833,33'],
    ['cdb', { valorInicial: 10000, tipo: 'cdi', percentualCDI: 75, prazoMeses: 12 }, '10.844,59'],
  ]
  for (const [slug, entrada, valor] of casos) {
    test(`${slug} ${JSON.stringify(entrada)}: R$ ${valor}`, async ({ page }) => {
      await page.goto(`/calculadora/${slug}?d=${encodeShareData(entrada)}`)
      await expect(resultado(page)).toContainText(valor)
    })
  }
})
