import { test, expect } from '@playwright/test'
import { encodeShareData } from '../../src/lib/shareLink'

// Trava a F104 (post "R$ 500 por mês", associado à V6 do canal): os números do post são os que as
// calculadoras dão, e o post e a calculadora de juros compostos se linkam.

const POST = 'quanto-rende-500-reais-por-mes'
const resultado = (page: import('@playwright/test').Page) =>
  page.getByRole('region', { name: 'Resultado do cálculo' })

test.describe('F104 — post R$ 500 por mês', () => {
  test('responde 200, tem H1, entra no sitemap e tem imagem social', async ({ page }) => {
    const resposta = await page.goto(`/blog/${POST}`)
    expect(resposta?.status()).toBe(200)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('R$ 500 por mês')
    expect((await page.title()).length).toBeLessThanOrEqual(78)

    const xml = await (await page.request.get('/sitemap.xml')).text()
    expect(xml).toContain(`<loc>https://calculosonline.com.br/blog/${POST}</loc>`)
    expect((await page.request.get(`/blog/${POST}/opengraph-image`)).status()).toBe(200)
  })

  test('não cita instituição financeira pelo nome', async ({ page }) => {
    await page.goto(`/blog/${POST}`)
    const texto = (await page.locator('main').textContent()) ?? ''
    expect(texto).not.toMatch(
      /Banco do Brasil|Bradesco|Itaú|Santander|Nubank|BTG|\bXP\b|\bInter\b|Rico\b|\bCaixa\b|C6/,
    )
  })

  test('a calculadora de juros compostos e o post se linkam', async ({ page }) => {
    await page.goto('/calculadora/juros-compostos')
    await expect(page.locator('article a[href="/blog/' + POST + '"]').first()).toBeAttached()
    await page.goto(`/blog/${POST}`)
    await expect(
      page.locator('article a[href="/calculadora/juros-compostos"]').first(),
    ).toBeVisible()
  })

  const juros = (aporteMensal: number, taxa: number, prazoMeses: number) => ({
    principal: 0,
    taxa,
    periodoTaxa: 'mensal',
    prazoMeses,
    aporteMensal,
  })
  const poupanca = (prazoMeses: number) => ({
    valorInicial: 0,
    prazoMeses,
    aporteMensal: 500,
    selic: 13.75,
    tr: 0.1705,
  })
  const casos: Array<[string, Record<string, unknown>, string]> = [
    ['juros-compostos', juros(500, 0.8, 12), '6.271,17'],
    ['juros-compostos', juros(500, 0.8, 60), '38.311,93'],
    ['juros-compostos', juros(500, 0.8, 120), '100.108,73'],
    ['juros-compostos', juros(500, 0.8, 240), '360.565,61'],
    ['juros-compostos', juros(500, 0.5, 240), '231.020,45'],
    ['juros-compostos', juros(500, 1, 240), '494.627,68'],
    ['juros-compostos', juros(1000, 0.8, 120), '200.217,47'],
    ['juros-compostos', juros(100, 0.8, 240), '72.113,12'],
    ['poupanca', poupanca(12), '6.226,60'],
    ['poupanca', poupanca(120), '91.763,43'],
  ]
  test('os valores do post saem das calculadoras', async ({ page }) => {
    await page.goto(`/blog/${POST}`)
    const post = (await page.locator('article').textContent()) ?? ''
    for (const [slug, entrada, valor] of casos) {
      expect(post, valor).toContain(valor)
      await page.goto(`/calculadora/${slug}?d=${encodeShareData(entrada)}`)
      await expect(resultado(page), `${slug} ${valor}`).toContainText(valor)
    }
  })
})
