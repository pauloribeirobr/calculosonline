import { test, expect } from '@playwright/test'
import { findCalculator } from '../../src/lib/calculators'

// F106 — o que a página do INSS diz de 2027 antes da portaria. **No dia da portaria este teste
// muda junto com a seção** (docs/virada-2027.md, "Dia da portaria do INSS").

test.describe('INSS 2027 antes da portaria', () => {
  test('diz que a tabela não saiu e não publica valor previsto', async ({ page }) => {
    await page.goto('/calculadora/inss')
    const titulo = page.getByRole('heading', { name: /Tabela do INSS 2027/ })
    await expect(titulo).toBeVisible()
    const secao = await titulo.evaluate((h) => {
      let texto = ''
      for (let el = h.nextElementSibling; el && el.tagName !== 'H2'; el = el.nextElementSibling)
        texto += `${el.textContent} `
      return texto
    })
    expect(secao).toContain('ainda não foi publicada')
    expect(secao).toContain('Emenda Constitucional 103/2019')
    // Nenhum valor em reais: número de 2027 só entra com a portaria no Diário Oficial.
    expect(secao).not.toContain('R$')
  })

  test('as perguntas de 2027 vão para o FAQPage', async ({ page }) => {
    await page.goto('/calculadora/inss')
    const blocos = await page.locator('script[type="application/ld+json"]').allTextContents()
    expect(blocos.join(' ')).toContain('A tabela do INSS de 2027 já saiu?')
  })

  // O Decreto 11.936/2024 trata da cesta básica: ficou como base legal do INSS até 19/12/2026.
  test('a base legal é a do INSS, e não o decreto da cesta básica', async ({ page }) => {
    for (const slug of ['inss', 'salario-liquido']) {
      expect(findCalculator(slug)?.fonteJuridica).toContain('Portaria MPS/MF nº 13/2026')
      await page.goto(`/calculadora/${slug}`)
      await expect(page.locator('body')).not.toContainText('11.936')
    }
    await page.goto('/')
    await expect(page.locator('body')).not.toContainText('11.936')
  })
})
