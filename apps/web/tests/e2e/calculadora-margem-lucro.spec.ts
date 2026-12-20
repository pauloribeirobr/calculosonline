import { test, expect } from '@playwright/test'
import { encodeShareData } from '../../src/lib/shareLink'

// Fluxo ponta a ponta de uma calculadora: preenche o formulário, calcula e
// confere o resultado e o detalhamento. Serve de referência de padrão para
// as demais calculadoras (todas usam o mesmo CalculatorForm/CalculatorResult
// do @calculosonline/ui, então o mesmo tipo de teste se aplica às outras).

test.describe('calculadora de margem de lucro', () => {
  test('custo 100 + preço 150 → preço no resultado, margem e markup no detalhamento', async ({
    page,
  }) => {
    await page.goto('/calculadora/margem-lucro')

    // Custo do produto e Preço de venda são campos de moeda mascarados (dígitos
    // digitados = centavos): '10000' → R$ 100,00, '15000' → R$ 150,00.
    await page.getByLabel('Custo do produto ou serviço').fill('10000')
    await page.getByLabel('Preço de venda').fill('15000')
    await page.getByRole('button', { name: 'Calcular Margem' }).click()

    const resultado = page.getByRole('region', { name: 'Resultado do cálculo' })
    await expect(resultado).toBeVisible()
    await expect(resultado).toContainText('R$ 150,00')

    // Detalhamento fica sempre visível (sem toggle) — não precisa clicar pra abrir.
    const detalhamento = page.getByRole('list', { name: 'Detalhamento linha a linha' })
    await expect(detalhamento).toContainText('Margem de Lucro')
    await expect(detalhamento).toContainText('33,33%')
    await expect(detalhamento).toContainText('Markup')
    await expect(detalhamento).toContainText('50%')
  })

  test('custo zero exibe erro de validação sem gerar resultado', async ({ page }) => {
    await page.goto('/calculadora/margem-lucro')

    await page.getByLabel('Custo do produto ou serviço').fill('0')
    await page.getByLabel('Preço de venda').fill('150')
    await page.getByRole('button', { name: 'Calcular Margem' }).click()

    // Não usa getByRole('alert') puro: o Next injeta um
    // #__next-route-announcer__ com role="alert" em toda página, então o
    // locator genérico bate em 2 elementos (strict-mode violation).
    await expect(page.getByText('Custo deve ser positivo')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Resultado do cálculo' })).toHaveCount(0)
  })

  test('markup desejado em branco não trava a validação (bug real: NaN vs. default do Zod)', async ({
    page,
  }) => {
    await page.goto('/calculadora/margem-lucro')

    // Modo "preço" (default): desde a F106 o "Markup desejado" nem aparece, mas segue no
    // schema com o valor padrão. Campo escondido não pode bloquear o cálculo.
    await expect(page.getByLabel('Markup desejado')).toHaveCount(0)
    await page.getByLabel('Custo do produto ou serviço').fill('100')
    await page.getByLabel('Preço de venda').fill('150')
    await page.getByRole('button', { name: 'Calcular Margem' }).click()

    await expect(page.getByText('Expected number, received nan')).toHaveCount(0)
    await expect(page.getByRole('region', { name: 'Resultado do cálculo' })).toBeVisible()
  })

  // F106 — custos separados. Os números são os do exemplo da página, gerados pelo motor.
  test('frete, embalagem e taxa da maquininha entram no preço pela margem', async ({ page }) => {
    await page.goto('/calculadora/margem-lucro')

    await page.getByLabel('Custo do produto ou serviço').fill('5000')
    await page.getByLabel('Calcular a partir de').selectOption('margem')
    await expect(page.getByLabel('Preço de venda')).toHaveCount(0)
    await page.getByLabel('Margem desejada').fill('30')
    await page.getByLabel(/Taxa da maquininha/).fill('5')
    await page.getByLabel(/^Frete/).fill('800')
    await page.getByLabel(/^Embalagem/).fill('200')
    await page.getByRole('button', { name: 'Calcular Margem' }).click()

    const resultado = page.getByRole('region', { name: 'Resultado do cálculo' })
    await expect(resultado).toContainText('R$ 92,31')
    const linhas = page.getByRole('list', { name: 'Detalhamento linha a linha' })
    for (const texto of [
      'Frete',
      'Embalagem',
      'R$ 60,00',
      'Taxa sobre a venda',
      'R$ 4,62',
      'R$ 27,69',
    ])
      await expect(linhas).toContainText(texto)
  })

  test('link de antes dos custos separados abre com a mesma conta', async ({ page }) => {
    const antigo = {
      custoTotal: 100,
      modo: 'preco',
      precoVenda: 150,
      markupPercent: 0,
      margemDesejadaPercent: 0,
    }
    await page.goto(`/calculadora/margem-lucro?d=${encodeShareData(antigo)}`)
    const linhas = page.getByRole('list', { name: 'Detalhamento linha a linha' })
    await expect(linhas).toContainText('33,33%')
    await expect(linhas).not.toContainText('Frete')
    await expect(linhas).not.toContainText('Taxa sobre a venda')
  })

  test('margem + taxa de 100% ou mais avisa em vez de dar preço', async ({ page }) => {
    await page.goto(
      `/calculadora/margem-lucro?d=${encodeShareData({ custoTotal: 50, modo: 'margem', margemDesejadaPercent: 80, taxaVendaPercent: 20 })}`,
    )
    await expect(page.getByText(/precisam ficar abaixo de 100%/)).toBeVisible()
    await expect(page.getByRole('region', { name: 'Resultado do cálculo' })).toHaveCount(0)
  })
})
