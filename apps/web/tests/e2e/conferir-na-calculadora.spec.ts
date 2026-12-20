import { test, expect } from '@playwright/test'
import { calculatorRegistry } from '../../src/lib/calculators'
import { encodeShareData } from '../../src/lib/shareLink'
import { linkDeCalculoPronto } from './entradas'

// F107 — "Confira este cálculo na sua calculadora": as contas como se digitam. Que cada conta
// fecha (inclusive a soma das faixas sem arredondar) é o `conferencia.test.ts` do core; aqui, a tela.

const RESUMO = 'Confira este cálculo na sua calculadora'

test.describe('confira na sua calculadora', () => {
  test('INSS: fechado por padrão; aberto, mostra a conta de cada faixa', async ({ page }) => {
    await page.goto(
      `/calculadora/inss?d=${encodeShareData({ salarioBruto: 5000, categoria: 'empregado' })}`,
    )
    const passos = page.getByRole('list', { name: 'Passo a passo na calculadora' })
    await expect(page.getByText(RESUMO)).toBeVisible()
    await expect(passos).toBeHidden()

    await page.getByText(RESUMO).click()
    await expect(passos).toContainText('2902,84 − 1621 = 1281,84')
    await expect(passos).toContainText('121,575 + 115,3656 + 174,1716 + 90,4022 = 501,5144')
    await expect(passos).toContainText('R$ 501,51')
  })

  test('margem de lucro: custos, preço e taxa', async ({ page }) => {
    const dados = {
      custoTotal: 50,
      modo: 'margem',
      margemDesejadaPercent: 30,
      taxaVendaPercent: 5,
      frete: 8,
      embalagem: 2,
    }
    await page.goto(`/calculadora/margem-lucro?d=${encodeShareData(dados)}`)
    await page.getByText(RESUMO).click()
    const passos = page.getByRole('list', { name: 'Passo a passo na calculadora' })
    for (const conta of ['50 + 8 + 2 = 60', '1 − 0,3 − 0,05 = 0,65', '60 ÷ 0,65 = 92,307692…'])
      await expect(passos).toContainText(conta)
  })

  test('conta com potência explica o sinal ^; sem potência, não', async ({ page }) => {
    const aviso = page.getByText('O sinal ^ é a tecla de potência')
    await page.goto(linkDeCalculoPronto('juros-compostos'))
    await page.getByText(RESUMO).click()
    await expect(page.getByRole('list', { name: 'Passo a passo na calculadora' })).toContainText(
      '1,01 ^ 12 × 1000 = 1126,82503…',
    )
    await expect(aviso).toBeVisible()

    await page.goto(linkDeCalculoPronto('imc'))
    await page.getByText(RESUMO).click()
    await expect(page.getByText('1,75 × 1,75 = 3,0625')).toBeVisible()
    await expect(aviso).toHaveCount(0)
  })

  test('sem conta para refazer (seguro-desemprego no teto, sem direito), o bloco não aparece', async ({
    page,
  }) => {
    const dados = {
      salario1: 5000,
      salario2: 0,
      salario3: 0,
      mesesTrabalhados: 3,
      solicitacao: '1',
    }
    await page.goto(`/calculadora/seguro-desemprego?d=${encodeShareData(dados)}`)
    await expect(page.getByRole('region', { name: 'Resultado do cálculo' })).toBeVisible()
    await expect(page.getByText(RESUMO)).toHaveCount(0)
  })
})

test.describe('toda calculadora tem o passo a passo', () => {
  for (const { slug } of calculatorRegistry) {
    test(`/calculadora/${slug}`, async ({ page }) => {
      await page.goto(linkDeCalculoPronto(slug))
      await page.getByText(RESUMO).click()
      const passos = page.getByRole('list', { name: 'Passo a passo na calculadora' })
      await expect(passos).toBeVisible()
      await expect(passos).toContainText(' = ')
    })
  }
})
