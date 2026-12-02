import { test, expect } from '@playwright/test'
import { encodeShareData } from '../../src/lib/shareLink'

// Trava a F82: referências do Banco Central, faixa do IR por dias de
// calendário, custódia do Tesouro Selic só sobre o excedente e o texto das
// páginas de CDB e Tesouro batendo com a calculadora.
//
// Antes: o CDB simulava com CDI de 10,65% (real: 13,65%), 12 meses caíam na
// faixa de 20% (um ano tem 365 dias e paga 17,5%) e o Tesouro Selic acima de
// R$ 10.000 pagava custódia sobre o valor inteiro.
//
// Os links abaixo estão no formato anterior à F84 (taxa em decimal, `taxaAnual`)
// de propósito: continuarem abrindo é parte do contrato da F84.

const resultado = (page: import('@playwright/test').Page) =>
  page.getByRole('region', { name: 'Resultado do cálculo' })

test.describe('F82 — investimentos', () => {
  test('CDB 100% do CDI, R$ 10.000 por 12 meses: R$ 11.126,12, como diz o texto', async ({
    page,
  }) => {
    await page.goto(
      `/calculadora/cdb?d=${encodeShareData({ valorInicial: 10000, taxaAnual: 1, tipo: 'cdi', prazoMeses: 12 })}`,
    )
    await expect(resultado(page)).toContainText('11.126,12')
    await expect(resultado(page)).toContainText('de 361 a 720 dias')
    await expect(page.locator('article').filter({ hasText: 'Exemplo rápido' })).toContainText(
      'R$ 11.126,12',
    )
  })

  test('Tesouro Selic com R$ 20.000: custódia só sobre os R$ 10.000 excedentes', async ({
    page,
  }) => {
    await page.goto(
      `/calculadora/tesouro-direto?d=${encodeShareData({ valorInicial: 20000, tipo: 'selic', taxaAnual: 0, prazoMeses: 24 })}`,
    )
    await expect(resultado(page)).toContainText('sobre o que passa de R$ 10.000')
    await expect(resultado(page)).toContainText('40,00')
  })

  // V4 do canal (01/12/2026): a pauta dizia que o CDB de 100% do CDI passava na frente acima de
  // R$ 10 mil. O motor mostra a virada perto de R$ 20 mil, e as duas páginas passaram a dizer isso.
  test('Tesouro Selic × CDB 100% do CDI: a virada fica entre R$ 15 mil e R$ 20 mil, como dizem os textos', async ({
    page,
  }) => {
    const casos = [
      { valor: 15000, tesouro: '16.691,56', cdb: '16.689,19' },
      { valor: 20000, tesouro: '22.248,75', cdb: '22.252,25' },
      { valor: 50000, tesouro: '55.591,87', cdb: '55.630,62' },
    ]
    for (const c of casos) {
      await page.goto(
        `/calculadora/tesouro-direto?d=${encodeShareData({ valorInicial: c.valor, tipo: 'selic', taxaAnual: 0, prazoMeses: 12 })}`,
      )
      await expect(resultado(page)).toContainText(c.tesouro)
      // A página tem dois <article> (o "Sobre" do topo e o conteúdo): ancora no bloco novo.
      const texto = page.locator('article').filter({ hasText: 'Onde a conta vira' })
      await expect(texto).toContainText(`R$ ${c.tesouro}`)
      await expect(texto).toContainText(`R$ ${c.cdb}`)

      await page.goto(
        `/calculadora/cdb?d=${encodeShareData({ valorInicial: c.valor, taxaAnual: 1, tipo: 'cdi', prazoMeses: 12 })}`,
      )
      await expect(resultado(page)).toContainText(c.cdb)
    }

    await page.goto(
      `/calculadora/cdb?d=${encodeShareData({ valorInicial: 50000, taxaAnual: 0.9, tipo: 'cdi', prazoMeses: 12 })}`,
    )
    await expect(resultado(page)).toContainText('55.067,56')
    await expect(page.locator('article').filter({ hasText: 'perto de R$ 20 mil' })).toContainText(
      'R$ 55.067,56',
    )
  })

  test('Tesouro Selic, R$ 1.000 por 12 meses: R$ 1.113,44, como diz o texto', async ({ page }) => {
    await page.goto(
      `/calculadora/tesouro-direto?d=${encodeShareData({ valorInicial: 1000, tipo: 'selic', taxaAnual: 0, prazoMeses: 12 })}`,
    )
    await expect(resultado(page)).toContainText('1.113,44')
    await expect(page.locator('article').filter({ hasText: 'Exemplo rápido' })).toContainText(
      'R$ 1.113,44',
    )
  })

  test('nenhuma página de investimento cita banco ou corretora pelo nome', async ({ page }) => {
    // F83: `Banco do Brasil` entrou porque é o distribuidor citado na notícia
    // oficial de lançamento do Tesouro Reserva, e a página linka essa notícia.
    for (const slug of ['cdb', 'tesouro-direto', 'tesouro-reserva', 'poupanca']) {
      await page.goto(`/calculadora/${slug}`)
      const texto = (await page.locator('main').textContent()) ?? ''
      expect(texto, slug).not.toMatch(
        /Banco Master|Banco do Brasil|Bradesco|Itaú|Santander|Nubank|BTG|\bXP\b|\bInter\b|Rico\b|Yubb/,
      )
    }
  })
})
