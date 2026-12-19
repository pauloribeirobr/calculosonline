import { test, expect, type Page } from '@playwright/test'
import { findCalculator } from '../../src/lib/calculators'

// Trava a F73 — calculadora de horas. `calculadora de horas` tem 165 mil buscas/mês com KD 19
// (Semrush, 22/09/2026). Confere a rota e os links, os três modos e os exemplos do texto.

const URL = '/calculadora/horas'
const resultado = (page: Page) => page.getByRole('region', { name: 'Resultado do cálculo' })
const calcular = (page: Page) => page.getByRole('button', { name: 'Calcular', exact: true }).click()

test.describe('F73 — rota, SEO e links', () => {
  test('responde 200, com H1, title sem ano e sitemap', async ({ page }) => {
    const resposta = await page.goto(URL)
    expect(resposta?.status()).toBe(200)
    await expect(page.locator('h1')).toContainText('Calculadora de Horas e Minutos')
    const title = await page.title()
    expect(title.length, title).toBeLessThanOrEqual(78)
    expect(title).not.toContain('2026')

    const xml = await (await page.request.get('/sitemap.xml')).text()
    expect(xml).toContain(`<loc>https://calculosonline.com.br${URL}</loc>`)
  })

  test('hora extra e datas levam à página', async ({ page }) => {
    for (const origem of ['/calculadora/hora-extra', '/calculadora/datas', '/categoria/tempo']) {
      await page.goto(origem)
      await expect(page.locator(`main a[href="${URL}"]`).first(), origem).toBeVisible()
    }
  })

  test('não inventa base legal', async ({ page }) => {
    expect(findCalculator('horas')?.fonteJuridica).toBe('')
    await page.goto(URL)
    await expect(page.getByText('Base legal:')).toHaveCount(0)
  })
})

test.describe('F73 — os três modos', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(URL)
  })

  test('cada modo mostra só os seus campos', async ({ page }) => {
    await expect(page.getByLabel('Horas da conta')).toBeVisible()
    await expect(page.getByLabel('Horário de início')).toBeHidden()

    await page.getByLabel('Tempo entre dois horários').check()
    await expect(page.getByLabel('Horas da conta')).toBeHidden()
    await expect(page.getByLabel('Horário de início')).toBeVisible()
    await expect(page.getByLabel('Horário de fim')).toBeVisible()

    await page.getByLabel('Converter hora e decimal').check()
    await expect(page.getByLabel('Hora para converter')).toBeVisible()
    await expect(page.getByLabel('Horário de fim')).toBeHidden()
  })

  test('8h30 + 7h45 - 1h15 = 15h', async ({ page }) => {
    await page.getByLabel('Horas da conta').fill('8h30 + 7h45 - 1h15')
    await calcular(page)
    await expect(resultado(page).getByText('15h', { exact: true }).first()).toBeVisible()
    await expect(resultado(page).getByText('Horas subtraídas (1)')).toBeVisible()
  })

  test('das 0800 às 1730, com o chip de +60, são 8h30', async ({ page }) => {
    await page.getByLabel('Tempo entre dois horários').check()
    await page.getByLabel('Horário de início').fill('0800')
    await page.getByLabel('Horário de fim').fill('1730')
    await page.getByTestId('quick-add-intervaloMinutos').getByText('+60').click()
    await calcular(page)
    await expect(resultado(page).getByText('8h30', { exact: true }).first()).toBeVisible()
    await expect(resultado(page).getByText('das 08:00 às 17:30')).toBeVisible()
  })

  test('das 22:00 às 06:00 são 8h, com o aviso da meia-noite', async ({ page }) => {
    await page.getByLabel('Tempo entre dois horários').check()
    await page.getByLabel('Horário de início').fill('22:00')
    await page.getByLabel('Horário de fim').fill('06:00')
    await calcular(page)
    await expect(resultado(page).getByText('8h', { exact: true }).first()).toBeVisible()
    await expect(page.getByText('a conta passa da meia-noite')).toBeVisible()
  })

  test('7h30 vira 7,50 horas, e 7,5 vira 7h30', async ({ page }) => {
    await page.getByLabel('Converter hora e decimal').check()
    await page.getByLabel('Hora para converter').fill('7h30')
    await calcular(page)
    await expect(resultado(page).getByText('7,50 horas', { exact: true }).first()).toBeVisible()

    await page.getByLabel('Hora para converter').fill('7,5')
    await calcular(page)
    await expect(resultado(page).getByText('7h30', { exact: true }).first()).toBeVisible()
  })

  test('"30" sem unidade pergunta se são horas ou minutos', async ({ page }) => {
    await page.getByLabel('Horas da conta').fill('30 + 2h')
    await calcular(page)
    // No item da lista de erros: a mesma frase também está na explicação da página.
    await expect(
      page.getByRole('listitem').filter({ hasText: 'Escreva 30h ou 30min.' }),
    ).toBeVisible()
  })
})

test('os exemplos do texto são os do motor', async ({ page }) => {
  await page.goto(URL)
  const texto = (await page.locator('main').innerText()).replace(/\s+/g, ' ')
  for (const trecho of [
    '8h30 + 7h45 − 1h15 = 15h',
    'Das 08:00 às 17:30, com 1 hora de almoço, são 8h30',
    '7,50 horas, não 7,30',
    '450 minutos são 7h30',
  ]) {
    expect(texto).toContain(trecho)
  }
})
