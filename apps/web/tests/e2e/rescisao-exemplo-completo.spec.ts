import { test, expect } from '@playwright/test'

// F92 (01/12/2026): a página da rescisão ganhou um exemplo de ponta a ponta
// (Raio-X de 01/12, proposta 1: o 1º colocado no Google mostra a conta inteira).
// O exemplo e a calculadora têm de dar o mesmo número — disciplina do F47/F49.
// Valores de `calcularRescisao` com o motor da F92: 13º e INSS/IRRF em contas
// separadas, avos pela regra dos 15 dias, aviso projetado em dias.

const LIQUIDO = 'R$ 13.774,88'

test.describe('rescisão — exemplo completo (F92)', () => {
  test('a calculadora reproduz o exemplo da página, linha a linha', async ({ page }) => {
    await page.goto('/calculadora/rescisao-trabalhista')
    await page.getByLabel('Salário Bruto').fill('300000') // R$ 3.000,00
    await page.getByLabel('Data de Admissão').fill('01/03/2023')
    await page.getByLabel('Data de Rescisão').fill('30/06/2026')
    await page.getByLabel('Motivo da Rescisão').selectOption('sem_justa_causa')
    await page.getByLabel('Saldo do FGTS').fill('960000') // R$ 9.600,00
    await page.getByRole('button', { name: /Calcular/ }).click()

    const resultado = page.getByRole('region', { name: 'Resultado do cálculo' })
    const detalhamento = page.getByRole('list', { name: 'Detalhamento linha a linha' })

    await expect(resultado).toContainText(LIQUIDO)
    await expect(detalhamento).toContainText('Aviso Prévio Indenizado (39 dias)')
    await expect(detalhamento).toContainText('até 08/08/2026')
    await expect(detalhamento).toContainText('13º Proporcional (7/12)')
    await expect(detalhamento).toContainText('Férias Proporcionais + 1/3 (5/12)')
    await expect(detalhamento).toContainText('INSS sobre o saldo de salário')
    await expect(detalhamento).toContainText('R$ 248,60')
    await expect(detalhamento).toContainText('INSS sobre o 13º (em separado)')
    await expect(detalhamento).toContainText('R$ 133,19')
    await expect(detalhamento).not.toContainText('IRRF')
  })

  test('o texto publica os mesmos números', async ({ page }) => {
    await page.goto('/calculadora/rescisao-trabalhista')
    const conteudo = page.getByRole('main')

    await expect(
      conteudo.getByRole('heading', { name: 'Exemplo completo: rescisão de quem ganha R$ 3.000' }),
    ).toBeVisible()
    for (const valor of [
      'R$ 3.900,00', // aviso de 39 dias
      'R$ 1.750,00', // 13º 7/12
      'R$ 1.666,67', // férias 5/12 + 1/3
      'R$ 3.840,00', // multa de 40%
      'R$ 14.156,67', // bruto
      LIQUIDO,
      'R$ 9.934,88', // o que a empresa paga (sem a multa, que vai para o FGTS)
      'R$ 466,51', // INSS se as duas bases fossem somadas
    ]) {
      await expect(conteudo).toContainText(valor)
    }
  })

  test('FAQPage sem markdown cru e com a tributação separada', async ({ page }) => {
    await page.goto('/calculadora/rescisao-trabalhista')
    const respostas = await page.evaluate(() => {
      for (const s of Array.from(document.querySelectorAll('script[type="application/ld+json"]'))) {
        const data = JSON.parse(s.textContent ?? '{}')
        if (data['@type'] === 'FAQPage') {
          return data.mainEntity.map((q: { acceptedAnswer: { text: string } }) => q.acceptedAnswer.text)
        }
      }
      return [] as string[]
    })

    expect(respostas.length).toBeGreaterThan(0)
    for (const r of respostas) expect(r).not.toMatch(/\]\(|\*\*/)
    expect(respostas.join(' ')).toContain('tributação exclusiva')
  })
})
