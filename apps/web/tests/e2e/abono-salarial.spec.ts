import { test, expect } from '@playwright/test'
import { encodeShareData } from '../../src/lib/shareLink'

// Trava a F100 (calculadora do abono salarial 2027, Raio-X de 17/12/2026, proposta 2): calendário e limite
// oficiais do MTE, valores da página iguais aos da calculadora e o aviso do mínimo provisório.
//
// Publicada antes do decreto do mínimo de 2027, com o de 2026 (R$ 1.621) e aviso (decisão do Paulo,
// 17/12/2026). **No dia do decreto**, quando `TABELAS_2027` entrar, os valores e o aviso abaixo mudam junto
// com o MDX (passo a passo em docs/virada-2027.md).

const CAMINHO = '/calculadora/abono-salarial'

const resultado = (page: import('@playwright/test').Page) =>
  page.getByRole('region', { name: 'Resultado do cálculo' })

const entrada = (
  mesesTrabalhados: number,
  mediaMensal: number,
  mesNascimento: string,
  pisCincoAnos: 'sim' | 'nao' = 'sim',
) => ({ mesesTrabalhados, mediaMensal, pisCincoAnos, mesNascimento })

test.describe('F100 — página do abono salarial', () => {
  test('responde 200, título com 2027, sitemap e imagem social', async ({ page }) => {
    const resposta = await page.goto(CAMINHO)
    expect(resposta?.status()).toBe(200)
    const titulo = await page.title()
    expect(titulo).toContain('Abono Salarial PIS/Pasep 2027')
    expect(titulo).not.toContain('2026')
    expect(titulo.length).toBeLessThanOrEqual(78)

    const xml = await (await page.request.get('/sitemap.xml')).text()
    expect(xml).toContain(`<loc>https://calculosonline.com.br${CAMINHO}</loc>`)

    expect((await page.request.get(`${CAMINHO}/opengraph-image`)).status()).toBe(200)
  })

  test('publica limite, calendário, tabela e o aviso do mínimo, com as fontes', async ({ page }) => {
    await page.goto(CAMINHO)
    // A página de calculadora tem mais de um <article> (a caixa "Sobre esta calculadora", o do
    // CalculatorLayout e o do MDX, aninhados): `textContent()` exige um só. Fica o que contém o texto
    // do MDX, e o último deles é o mais interno, o do próprio MDX.
    const artigo = page.locator('article').filter({ hasText: 'Calendário do abono salarial 2027' }).last()
    const texto = ((await artigo.textContent()) ?? '').replace(/\s+/g, ' ')
    for (const valor of [
      'R$ 2.874,00',
      'R$ 2.766',
      '15/02/2027',
      '17/05/2027',
      '16/08/2027',
      '30/12/2027',
      'R$ 136',
      'R$ 676',
      'R$ 811',
      'R$ 1.081',
      'R$ 1.621',
      'O salário mínimo de 2027 ainda não foi publicado',
    ]) {
      expect(texto, valor).toContain(valor)
    }
    for (const href of [
      'abono-salarial-2027-comeca-a-ser-pago',
      'constituicao/constituicao.htm',
      'leis/l7998.htm',
    ]) {
      await expect(artigo.locator(`a[href*="${href}"]`).first(), href).toBeAttached()
    }
  })

  test('PIS e mês de nascimento por botão de opção, sem <select>', async ({ page }) => {
    await page.goto(CAMINHO)
    const form = page.getByLabel('Formulário da Abono Salarial')
    await expect(form.locator('select')).toHaveCount(0)
    await expect(form.locator('input[type="radio"]')).toHaveCount(9)
  })
})

test.describe('F100 — a calculadora dá os números da página', () => {
  const casos: Array<[string, ReturnType<typeof entrada>, string[]]> = [
    ['Joana: 12 meses, janeiro', entrada(12, 2000, '1'), ['1.621', '15/02/2027', 'com o mínimo de 2026']],
    ['Marcos: 6 meses, agosto', entrada(6, 2500, '7-8'), ['811', '15/06/2027']],
    ['5 meses (R$ 676, não 675)', entrada(5, 1800, '5-6'), ['676', '17/05/2027']],
    ['1 mês arredonda para cima', entrada(1, 1700, '11-12'), ['136', '16/08/2027']],
    ['média no limite', entrada(12, 2874, '2'), ['1.621', '15/03/2027']],
  ]
  for (const [nome, dados, valores] of casos) {
    test(nome, async ({ page }) => {
      await page.goto(`${CAMINHO}?d=${encodeShareData(dados)}`)
      for (const valor of valores) await expect(resultado(page), valor).toContainText(valor)
    })
  }

  test('Paula: média de R$ 3.000 fica sem direito', async ({ page }) => {
    await page.goto(`${CAMINHO}?d=${encodeShareData(entrada(12, 3000, '1'))}`)
    await expect(resultado(page)).toContainText('Sem direito')
    await expect(resultado(page)).toContainText('passa do limite')
  })

  test('Rafael: PIS com menos de 5 anos fica sem direito', async ({ page }) => {
    await page.goto(`${CAMINHO}?d=${encodeShareData(entrada(12, 1800, '1', 'nao'))}`)
    await expect(resultado(page)).toContainText('Sem direito')
    await expect(resultado(page)).toContainText('5 anos')
  })
})
