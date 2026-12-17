import { test, expect } from '@playwright/test'
import { encodeShareData } from '../../src/lib/shareLink'

// Trava a F101 (calculadora de aposentadoria por idade do INSS, 17/12/2026): regras da EC 103/2019 com as fontes, os
// números da página iguais aos da calculadora e o aviso das regras de transição.
//
// Só casos que não dependem do dia em que o teste roda: quem já cumpre idade e tempo e parou de contribuir (a data é
// "hoje" e o valor não muda). Quem continua contribuindo, e a busca das regras de transição mês a mês, ficam nos testes
// do motor, com data fixa (packages/core/src/trabalhista/__tests__/aposentadoria.test.ts).
//
// **Virada 2027:** o caso do piso (R$ 1.621) muda com o mínimo de 2027, e o do teto (R$ 8.475,55) com a portaria do
// INSS (docs/virada-2027.md).

const CAMINHO = '/calculadora/aposentadoria'

const resultado = (page: import('@playwright/test').Page) =>
  page.getByRole('region', { name: 'Resultado do cálculo' })

const entrada = (
  sexo: 'feminino' | 'masculino',
  dataNascimento: string,
  anosContribuicao: number,
  mediaSalarios: number,
  extra: Record<string, unknown> = {},
) => ({
  sexo,
  dataNascimento,
  anosContribuicao,
  mesesContribuicao: 0,
  mediaSalarios,
  contribuiaAntesReforma: 'sim',
  continuaContribuindo: 'nao',
  ...extra,
})

test.describe('F101 — página da aposentadoria', () => {
  test('responde 200, título, sitemap e imagem social', async ({ page }) => {
    const resposta = await page.goto(CAMINHO)
    expect(resposta?.status()).toBe(200)
    const titulo = await page.title()
    expect(titulo).toContain('Aposentadoria do INSS')
    expect(titulo.length).toBeLessThanOrEqual(78)

    const xml = await (await page.request.get('/sitemap.xml')).text()
    expect(xml).toContain(`<loc>https://calculosonline.com.br${CAMINHO}</loc>`)

    expect((await page.request.get(`${CAMINHO}/opengraph-image`)).status()).toBe(200)
  })

  test('publica as regras, a tabela, os exemplos, o aviso da transição e as fontes', async ({ page }) => {
    await page.goto(CAMINHO)
    // Mais de um <article> na página (caixa "Sobre esta calculadora", layout e MDX): fica o mais interno com o texto do MDX.
    const artigo = page.locator('article').filter({ hasText: 'Regras de transição de quem já contribuía' }).last()
    const texto = ((await artigo.textContent()) ?? '').replace(/\s+/g, ' ')
    for (const valor of [
      '62 anos',
      '65 anos',
      '13/11/2019',
      'R$ 8.475,55',
      '110%: R$ 3.300',
      'R$ 1.750 por mês',
      'R$ 3.280 por mês',
      'R$ 1.621',
      '2 anos e 9 meses',
      'R$ 2.576 por mês',
      '93',
      '103',
      '59 anos e 6 meses',
      'A conta é a da regra por idade.',
    ]) {
      expect(texto, valor).toContain(valor)
    }
    for (const href of ['emc103.htm', 'l8213cons.htm', 'inss-2027-conheca-as-novas-regras', 'servicos/simular-aposentadoria']) {
      await expect(artigo.locator(`a[href*="${href}"]`).first(), href).toBeAttached()
    }
  })

  test('escolhas por botão de opção, sem <select>', async ({ page }) => {
    await page.goto(CAMINHO)
    const form = page.getByLabel('Formulário da Aposentadoria')
    await expect(form.locator('select')).toHaveCount(0)
    await expect(form.locator('input[type="radio"]')).toHaveCount(6)
  })

  test('a calculadora de INSS linka a de aposentadoria', async ({ page }) => {
    await page.goto('/calculadora/inss')
    await expect(page.locator('main a[href="/calculadora/aposentadoria"]').first()).toBeAttached()
  })
})

test.describe('F101 — a calculadora dá os números da página', () => {
  test('Maria: 62 anos, 20 de contribuição, média de R$ 2.500 → 70%, R$ 1.750', async ({ page }) => {
    await page.goto(`${CAMINHO}?d=${encodeShareData(entrada('feminino', '1964-05-10', 20, 2500))}`)
    await expect(resultado(page)).toContainText('1.750,00')
    await expect(resultado(page)).toContainText('já pode pedir')
    await expect(resultado(page)).toContainText('70%')
  })

  test('Cida: 60% da média abaixo do mínimo sobe para o mínimo', async ({ page }) => {
    await page.goto(`${CAMINHO}?d=${encodeShareData(entrada('feminino', '1964-01-01', 15, 1200))}`)
    await expect(resultado(page)).toContainText('1.621,00')
    await expect(resultado(page)).toContainText('sobe para o salário mínimo')
  })

  test('Paula: sem o tempo mínimo e sem contribuir mais, diz quanto falta', async ({ page }) => {
    await page.goto(
      `${CAMINHO}?d=${encodeShareData(entrada('feminino', '1963-01-15', 12, 1800, { mesesContribuicao: 3 }))}`,
    )
    await expect(resultado(page)).toContainText('Faltam 2 anos e 9 meses')
  })

  test('média acima do teto entra pelo teto', async ({ page }) => {
    await page.goto(`${CAMINHO}?d=${encodeShareData(entrada('masculino', '1960-01-01', 40, 12000))}`)
    await expect(resultado(page)).toContainText('8.475,55')
    await expect(resultado(page)).toContainText('passa do teto')
  })

  test('quem já contribuía vê o aviso das regras de transição', async ({ page }) => {
    await page.goto(`${CAMINHO}?d=${encodeShareData(entrada('feminino', '1964-05-10', 20, 2500))}`)
    await expect(resultado(page)).toContainText('regras de transição')
  })
})
