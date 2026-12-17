import { test, expect } from '@playwright/test'

// Trava a F72 — feriados nacionais.
//
// Alvo (Semrush de 21/09, Diário de 22/09, parte 14): `feriados 2027` 22,2K
// buscas/mês com KD 16, `feriados` 74K/KD 25 e `hoje é feriado` 110K/KD 29.
//
// O que se trava aqui:
//  1. as três rotas existem, entram no sitemap e não nascem órfãs (F43);
//  2. a lista é a da lei, com a fonte linkada (pedido do Paulo: citar a fonte);
//  3. os números da página saem do mesmo motor da calculadora de datas;
//  4. "hoje é feriado?" é calculado no navegador, com a data de Brasília.

test.describe('F72 — rotas, SEO e links', () => {
  for (const path of ['/feriados', '/feriados/2026', '/feriados/2027', '/feriados/capitais']) {
    test(`${path} responde 200 e entra no sitemap`, async ({ page, request }) => {
      const resposta = await page.goto(path)
      expect(resposta?.status()).toBe(200)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

      const sitemap = await (await request.get('/sitemap.xml')).text()
      expect(sitemap).toContain(`${path}</loc>`)
    })
  }

  test('ano fora da lista publicada é 404, não página gerada sob demanda', async ({ page }) => {
    const resposta = await page.goto('/feriados/2031')
    expect(resposta?.status()).toBe(404)
  })

  test('o rodapé de toda página linka a entrada de feriados', async ({ page }) => {
    await page.goto('/calculadora/irrf')
    await expect(
      page.getByRole('contentinfo').getByRole('link', { name: 'Feriados nacionais' }),
    ).toHaveAttribute('href', '/feriados')
  })

  test('a categoria Tempo e a calculadora de datas linkam os feriados', async ({ page }) => {
    await page.goto('/categoria/tempo')
    await expect(
      page.getByRole('main').getByRole('link', { name: /Feriados nacionais/ }),
    ).toHaveAttribute('href', '/feriados')
    await page.goto('/calculadora/datas')
    await expect(page.locator('article a[href="/feriados/2026"]').first()).toBeVisible()
  })

  test('o title de cada ano cabe na SERP', async ({ page }) => {
    for (const ano of [2026, 2027]) {
      await page.goto(`/feriados/${ano}`)
      const title = await page.title()
      expect(title).toContain(`Feriados ${ano}`)
      expect(title.length).toBeLessThanOrEqual(78)
    }
  })
})

test.describe('F72 — a lista é a da lei, com fonte', () => {
  test('2026: os 10 feriados nacionais da Portaria MGI nº 11.460/2025', async ({ page }) => {
    await page.goto('/feriados/2026')
    const tabela = page.getByTestId('tabela-feriados')
    await expect(tabela.locator('tbody tr')).toHaveCount(10)
    for (const nome of [
      'Confraternização Universal',
      'Paixão de Cristo',
      'Tiradentes',
      'Dia Mundial do Trabalho',
      'Independência do Brasil',
      'Nossa Senhora Aparecida',
      'Finados',
      'Proclamação da República',
      'Dia Nacional de Zumbi e da Consciência Negra',
      'Natal',
    ]) {
      await expect(tabela).toContainText(nome)
    }
    // Carnaval é ponto facultativo: fora da tabela de feriados.
    await expect(tabela).not.toContainText('Carnaval')
  })

  test('cada feriado linka o texto oficial da lei', async ({ page }) => {
    await page.goto('/feriados/2026')
    const links = page.getByTestId('tabela-feriados').locator('a')
    await expect(links).toHaveCount(10)
    for (const href of await links.evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
      expect(href).toMatch(/^https:\/\/www\.planalto\.gov\.br\//)
    }
  })

  test('2026 cita a portaria do DOU; 2027 diz que ela ainda não saiu', async ({ page }) => {
    await page.goto('/feriados/2026')
    await expect(page.locator('a[href*="in.gov.br"]').first()).toContainText('11.460')

    await page.goto('/feriados/2027')
    await expect(page.locator('a[href*="in.gov.br"]')).toHaveCount(0)
    await expect(page.getByRole('main')).toContainText('sai no fim de dezembro de 2026')
  })

  test('os dias úteis do ano batem com a calculadora de datas', async ({ page }) => {
    await page.goto('/feriados/2026')
    await expect(page.getByTestId('tabela-dias-uteis')).toContainText('252')

    // Mesmo número pelo formulário: 31/12/2025 → 31/12/2026, sem o dia
    // inicial, é o ano de 2026 inteiro.
    await page.goto('/calculadora/datas')
    await page.getByLabel('Data inicial').fill('31/12/2025')
    await page.getByLabel('Data final').fill('31/12/2026')
    await page.getByRole('button', { name: 'Calcular', exact: true }).click()
    await expect(page.getByRole('list', { name: 'Detalhamento linha a linha' })).toContainText(
      '252 dias',
    )
  })
})

test.describe('F72 — hoje é feriado?', () => {
  test('num dia comum, responde não e mostra o próximo', async ({ page }) => {
    // 04/10/2026, meio-dia em Brasília.
    await page.clock.setFixedTime(new Date('2026-10-04T15:00:00Z'))
    await page.goto('/feriados')
    await expect(page.getByTestId('resposta-hoje')).toHaveText('Não, hoje não é feriado nacional.')
    await expect(page.getByTestId('proximo-feriado')).toContainText('Nossa Senhora Aparecida')
    await expect(page.getByTestId('proximo-feriado')).toContainText('daqui a 8 dias')
  })

  test('no feriado, responde sim', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-20T15:00:00Z'))
    await page.goto('/feriados/2026')
    await expect(page.getByTestId('resposta-hoje')).toContainText(
      'Sim — hoje é Dia Nacional de Zumbi e da Consciência Negra',
    )
  })

  test('usa a data de Brasília, não a UTC', async ({ page }) => {
    // 01h UTC de 12/10 ainda é 22h de 11/10 em Brasília: o feriado é amanhã.
    await page.clock.setFixedTime(new Date('2026-10-12T01:00:00Z'))
    await page.goto('/feriados')
    await expect(page.getByTestId('resposta-hoje')).toHaveText('Não, hoje não é feriado nacional.')
    await expect(page.getByTestId('proximo-feriado')).toContainText('amanhã')
  })
})

// 27/11/2026: a página responde "amanhã é feriado?" — no BWT da semana de 20/11 o /feriados teve
// 1.036 impressões e 1 clique com "amanhã é feriado nacional", "feriado amanhã" etc.
test.describe('amanhã é feriado?', () => {
  test('na véspera, responde sim com o nome do feriado', async ({ page }) => {
    // 19/11/2026, meio-dia em Brasília: amanhã é o 20 de novembro.
    await page.clock.setFixedTime(new Date('2026-11-19T15:00:00Z'))
    await page.goto('/feriados')
    await expect(page.getByTestId('resposta-amanha')).toHaveText(
      'Amanhã é feriado: Dia Nacional de Zumbi e da Consciência Negra.',
    )
  })

  test('num dia comum, responde não', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-10-04T15:00:00Z'))
    await page.goto('/feriados')
    await expect(page.getByTestId('resposta-amanha')).toHaveText('Amanhã não é feriado nacional.')
  })

  test('no próprio feriado, amanhã é dia comum', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-11-20T15:00:00Z'))
    await page.goto('/feriados')
    await expect(page.getByTestId('resposta-hoje')).toContainText('Sim — hoje é')
    await expect(page.getByTestId('resposta-amanha')).toHaveText('Amanhã não é feriado nacional.')
  })

  // 17/12/2026: em 23/12 a página dizia só "Amanhã não é feriado nacional" e calava que a véspera
  // de Natal é ponto facultativo a partir das 13h (Portaria MGI nº 11.460/2025).
  test('23/12: amanhã é ponto facultativo a partir das 13h, com a portaria linkada', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date('2026-12-23T15:00:00Z'))
    await page.goto('/feriados')
    await expect(page.getByTestId('resposta-amanha')).toHaveText(
      'Amanhã não é feriado nacional: é ponto facultativo a partir das 13h (Véspera de Natal).',
    )
    const nota = page.getByTestId('ponto-facultativo')
    await expect(nota).toContainText('serviço público federal')
    await expect(nota).toContainText('A empresa privada não é obrigada a dar folga')
    await expect(nota.getByRole('link', { name: /Portaria MGI nº 11\.460/ })).toHaveAttribute(
      'href',
      /^https:\/\/www\.in\.gov\.br\//,
    )
  })

  test('24/12: hoje é ponto facultativo e amanhã é o Natal', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-24T15:00:00Z'))
    await page.goto('/feriados')
    await expect(page.getByTestId('resposta-hoje')).toHaveText(
      'Não, hoje não é feriado nacional: é ponto facultativo a partir das 13h (Véspera de Natal).',
    )
    await expect(page.getByTestId('resposta-amanha')).toHaveText('Amanhã é feriado: Natal.')
  })

  test('Carnaval de 2027, antes da portaria: ponto facultativo, e diz que ela não saiu', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date('2027-02-07T15:00:00Z'))
    await page.goto('/feriados')
    await expect(page.getByTestId('resposta-amanha')).toHaveText(
      'Amanhã não é feriado nacional: é ponto facultativo (Segunda-feira de Carnaval).',
    )
    await expect(page.getByTestId('ponto-facultativo')).toContainText(
      'a portaria de 2027, que confirma as datas, ainda não saiu',
    )
  })

  test('num dia comum, sem a nota do ponto facultativo', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-10-04T15:00:00Z'))
    await page.goto('/feriados')
    await expect(page.getByTestId('resposta-amanha')).toHaveText('Amanhã não é feriado nacional.')
    await expect(page.getByTestId('ponto-facultativo')).toHaveCount(0)
  })

  test('o título e o H1 trazem a pergunta e a data', async ({ page }) => {
    await page.goto('/feriados')
    const { amanha } = datasDeBrasilia()
    await expect(page).toHaveTitle(
      new RegExp(`(Amanhã|Hoje) é Feriado\\? \\(\\d{2}/\\d{2}/\\d{4}\\) (Sim|Não)`),
    )
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/é feriado\? (Sim|Não)/)
    // Num dia comum, o título leva a data de amanhã.
    const titulo = await page.title()
    if (titulo.startsWith('Amanhã')) expect(titulo).toContain(`(${amanha})`)
  })
})

// 13/12/2026 (Raio-X de 13/12, proposta 1): ~1.300 impressões de "amanhã é feriado" no Bing e 0
// cliques, porque o robô recebia "Conferindo a data de hoje…". A resposta agora vem no HTML do
// servidor. Lido sem JavaScript, como o robô de busca lê.
function datasDeBrasilia() {
  const iso = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' })
  const br = (s: string) => s.split('-').reverse().join('/')
  const hoje = iso(new Date())
  const amanha = new Date(`${hoje}T12:00:00Z`)
  amanha.setUTCDate(amanha.getUTCDate() + 1)
  return { hoje: br(hoje), amanha: br(iso(amanha)) }
}

test.describe('amanhã é feriado? no HTML do servidor', () => {
  test('o HTML já traz a resposta, sem esperar o navegador', async ({ request }) => {
    const html = await (await request.get('/feriados')).text()
    expect(html).not.toContain('Conferindo a data de hoje')
    expect(html).toContain('data-testid="resposta-amanha"')
    expect(html).toMatch(/Amanhã (é feriado: |não é feriado nacional)/)
    expect(html).toMatch(/<title>(Amanhã|Hoje) é Feriado\? \(\d{2}\/\d{2}\/\d{4}\)/)
    expect(html).toMatch(
      /<meta name="description" content="[^"]*(Amanhã|hoje), [^,]+, \d+ de/,
    )
  })

  test('as páginas de cada ano continuam respondendo só no navegador', async ({ request }) => {
    const html = await (await request.get('/feriados/2026')).text()
    expect(html).toContain('Conferindo a data de hoje')
  })

  test('cópia de outro dia: o navegador troca a resposta pela data de Brasília', async ({
    page,
  }) => {
    // O servidor responde pela data real; o relógio do navegador está na véspera do Natal.
    await page.clock.setFixedTime(new Date('2026-12-24T15:00:00Z'))
    await page.goto('/feriados')
    await expect(page.getByTestId('resposta-amanha')).toHaveText('Amanhã é feriado: Natal.')
  })
})

// 13/12/2026 (Raio-X de 13/12, possibilidade 1): feriados estaduais e municipais das 27 capitais,
// cada um com a fonte oficial em que foi conferido. Os dois primeiros do Bing em "amanhã é
// feriado" respondem por cidade, e no 8 de dezembro o G1 ficou em 5º com "quais capitais terão
// folga".
test.describe('feriados das capitais', () => {
  test('uma seção por capital, com 2026 e 2027', async ({ page }) => {
    await page.goto('/feriados/capitais')
    await expect(page.getByTestId('indice-capitais').getByRole('link')).toHaveCount(27)
    await expect(page.locator('table[data-testid^="tabela-"]')).toHaveCount(27)

    // São Paulo, pelo Decreto municipal nº 64.862/2025.
    const sp = page.getByTestId('tabela-sao-paulo')
    await expect(sp).toContainText('Aniversário de São Paulo')
    await expect(sp).toContainText('25/01/2026')
    await expect(sp).toContainText('25/01/2027')
    await expect(sp).toContainText('Data Magna do Estado de São Paulo')
    await expect(sp).toContainText('09/07/2027')

    // Datas móveis: Corpus Christi (Páscoa + 60) e a Penha de Vitória (Páscoa + 8).
    await expect(page.getByTestId('tabela-curitiba')).toContainText('27/05/2027')
    await expect(page.getByTestId('tabela-vitoria')).toContainText('05/04/2027')
  })

  test('todo feriado linka uma fonte oficial (governo, câmara, tribunal ou Ministério Público)', async ({ page }) => {
    await page.goto('/feriados/capitais')
    const hrefs = await page
      .locator('table[data-testid^="tabela-"] a')
      .evaluateAll((as) => as.map((a) => a.getAttribute('href') ?? ''))
    expect(hrefs.length).toBeGreaterThan(80)
    for (const href of hrefs) {
      // 200.23.153.37 é o acervo digital da Câmara Municipal de Teresina.
      expect(href).toMatch(
        /^https?:\/\/([a-z0-9.-]+\.(gov\.br|leg\.br|jus\.br|mp\.br|ufpa\.br)|200\.23\.153\.37)\//,
      )
    }
  })

  // 17/12/2026: os estaduais do Amapá entraram (cada um com a sua lei), e Goiás ganhou a nota de que
  // não tem feriado estadual para a população (Lei estadual 20.756/2020 só fecha as repartições).
  test('Macapá tem os três estaduais; Goiânia explica por que não tem', async ({ page }) => {
    await page.goto('/feriados/capitais')
    const macapa = page.getByTestId('tabela-macapa')
    for (const texto of [
      'Dia de São José',
      '19/03/2026',
      'Lei estadual nº 667/2002',
      'Dia de Cabralzinho',
      '15/05/2026',
      'Lei estadual nº 2.213/2017',
      'Criação do Território Federal do Amapá',
      '13/09/2027',
      'Constituição do Estado do Amapá, art. 355',
    ]) {
      await expect(macapa, texto).toContainText(texto)
    }
    const secaoMacapa = page.locator('section', { has: macapa })
    await expect(secaoMacapa).not.toContainText('não foram conferidos')

    const secaoGoiania = page.locator('section', { has: page.getByTestId('tabela-goiania') })
    await expect(secaoGoiania).toContainText('Goiás não tem feriado estadual para toda a população')
    await expect(
      secaoGoiania.locator('a[href="https://legisla.casacivil.go.gov.br/api/v2/pesquisa/legislacoes/100979/pdf"]'),
    ).toHaveCount(1)
    await expect(page.getByTestId('tabela-goiania')).not.toContainText('Estadual')

    // A pergunta do FAQ sai do dado e entra no FAQPage.
    await expect(page.getByText('Goiás tem feriado estadual?').first()).toBeVisible()
  })

  test('a entrada e as páginas de cada ano linkam as capitais', async ({ page }) => {
    for (const path of ['/feriados', '/feriados/2026', '/feriados/2027']) {
      await page.goto(path)
      await expect(page.locator('main a[href="/feriados/capitais"]').first()).toBeVisible()
    }
  })

  test('o FAQ sai do dado: o 8 de dezembro é feriado em 11 capitais', async ({ page }) => {
    await page.goto('/feriados/capitais')
    await expect(page.getByRole('main')).toContainText('Em 11 capitais')
  })
})

test.describe('hoje é feriado? também nas capitais', () => {
  test('na véspera do 8 de dezembro, diz em quais capitais amanhã é feriado', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-07T15:00:00Z'))
    await page.goto('/feriados')
    const locais = page.getByTestId('feriados-locais')
    await expect(locais).toContainText('Amanhã é feriado estadual ou municipal em Aracaju, Belém')
    await expect(locais).toContainText('São Luís e Teresina')
    await expect(locais.getByRole('link')).toHaveAttribute('href', '/feriados/capitais')
  })

  test('25/01: hoje é feriado só em São Paulo', async ({ page }) => {
    await page.clock.setFixedTime(new Date('2027-01-25T15:00:00Z'))
    await page.goto('/feriados/2027')
    await expect(page.getByTestId('feriados-locais')).toHaveText(
      /^Hoje é feriado estadual ou municipal em São Paulo\./,
    )
  })

  test('num dia sem feriado local, a linha não aparece', async ({ page }) => {
    // 13/10/2026 e 14/10: nenhuma capital tem feriado local.
    await page.clock.setFixedTime(new Date('2026-10-13T15:00:00Z'))
    await page.goto('/feriados')
    await expect(page.getByTestId('resposta-hoje')).toBeVisible()
    await expect(page.getByTestId('feriados-locais')).toHaveCount(0)
  })
})
