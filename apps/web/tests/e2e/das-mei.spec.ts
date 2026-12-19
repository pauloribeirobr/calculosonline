import { test, expect, type Page } from '@playwright/test'
import { encodeShareData } from '../../src/lib/shareLink'

// Os textos que citam o DAS do MEI batem com a calculadora, em 2026 e na virada para 2027 (F103).
//
// Até 18/12/2026 a tabela trazia o INSS de 2026 (R$ 81,05) e os totais do salário mínimo de 2025
// (R$ 76,90, R$ 80,90 e R$ 81,90). O valor esperado sai da calculadora, e não daqui.
//
// O relógio é fixo porque o motor escolhe as regras pelo dia: teto e CBS/IBS mudam em 01/01/2027.

const EM_2026 = new Date('2026-12-20T15:00:00Z')
const EM_2027 = new Date('2027-01-15T15:00:00Z')

const COLUNAS = [
  { atividade: 'comercio', coluna: 1 },
  { atividade: 'servico', coluna: 2 },
  { atividade: 'comercio_servico', coluna: 3 },
]

const normalizar = (texto: string) => texto.replace(/\s+/g, ' ').trim()

const resultado = (page: Page) => page.getByRole('region', { name: 'Resultado do cálculo' })

async function calcular(page: Page, atividadePrincipal: string, faturamentoAnual = 0) {
  const d = encodeShareData({ atividadePrincipal, faturamentoAnual })
  await page.goto(`/calculadora/das-mei?d=${d}`)
  await expect(resultado(page)).toContainText('Total DAS mensal')
}

async function totalDaCalculadora(page: Page, atividadePrincipal: string) {
  await calcular(page, atividadePrincipal)
  const texto = normalizar((await resultado(page).textContent()) ?? '')
  const total = texto.match(/Total DAS mensal\D*?(R\$ [\d.]+,\d{2})/)?.[1]
  expect(total, 'total do DAS no resultado').toBeTruthy()
  return total as string
}

test.describe('DAS MEI 2026 — texto e calculadora', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(EM_2026)
  })

  for (const { atividade, coluna } of COLUNAS) {
    test(`o total da tabela para ${atividade} é o da calculadora`, async ({ page }) => {
      const total = await totalDaCalculadora(page, atividade)
      const celula = page
        .locator('table')
        .filter({ hasText: 'INSS (5% s/ salário mínimo)' })
        .locator('tr')
        .filter({ hasText: 'Total DAS' })
        .locator('td')
        .nth(coluna)
      expect(normalizar((await celula.textContent()) ?? '')).toBe(total)
    })
  }

  test('a margem de lucro cita a faixa do DAS que a calculadora dá', async ({ page }) => {
    const menor = await totalDaCalculadora(page, 'comercio')
    const maior = await totalDaCalculadora(page, 'comercio_servico')
    await page.goto('/calculadora/margem-lucro')
    const texto = normalizar((await page.locator('main').textContent()) ?? '')
    expect(texto).toContain(`de ${menor} a ${maior} por mês`)
  })

  test('R$ 100 mil em 2026 passa do teto, e não há CBS/IBS', async ({ page }) => {
    await calcular(page, 'servico', 100000)
    await expect(resultado(page)).toContainText('Teto anual MEI em 2026')
    await expect(resultado(page)).toContainText('81.000,00')
    await expect(resultado(page)).toContainText('acima do teto')
    await expect(resultado(page)).not.toContainText('CBS + IBS')
  })
})

test.describe('MEI 2027 (F103)', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(EM_2027)
  })

  test('teto de R$ 110 mil, CBS + IBS de R$ 1,00 e aviso do PGMEI', async ({ page }) => {
    await calcular(page, 'servico', 100000)
    await expect(resultado(page)).toContainText('Teto anual MEI em 2027')
    await expect(resultado(page)).toContainText('110.000,00')
    await expect(resultado(page)).toContainText('Dentro do limite MEI')
    await expect(resultado(page)).toContainText('CBS + IBS (fixo)')
    await expect(resultado(page)).toContainText('PGMEI')
  })

  // Falha quando TABELAS_2027 entrar: é o lembrete de trocar o exemplo (docs/virada-2027.md, passo 3).
  test('o exemplo do texto é o da calculadora', async ({ page }) => {
    const comercio = await totalDaCalculadora(page, 'comercio')
    const servico = await totalDaCalculadora(page, 'servico')
    const texto = normalizar((await page.locator('main').textContent()) ?? '')
    expect(texto).toContain(`de R$ 82,05 para ${comercio}`)
    expect(texto).toContain(`de R$ 86,05 para ${servico}`)
  })

  test('a seção de 2027 linka as fontes oficiais', async ({ page }) => {
    await page.goto('/calculadora/das-mei')
    await expect(page.getByRole('heading', { name: 'O que muda para o MEI em 2027' })).toBeVisible()
    for (const href of ['lcp238.htm', 'lcp214.htm', 'gov.br/memp', 'consulta/externa/154694']) {
      await expect(page.locator(`main a[href*="${href}"]`).first(), href).toBeAttached()
    }
  })
})
