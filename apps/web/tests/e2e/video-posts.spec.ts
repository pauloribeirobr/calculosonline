import { test, expect } from '@playwright/test'
import { VIDEOS } from '../../src/lib/videos'

// Trava o F93: vídeo do canal incorporado no post associado.
//
// Regra do canal (Paulo, 01/12/2026): todo vídeo tem um post. O post publica o `VideoObject` (miniatura de vídeo no
// Google e aba Vídeos) e mostra só a capa; o player do YouTube, que baixa ~1 MB de script, entra no clique.

// 17/12/2026: a V1 (Tesouro Reserva) ficou sem post e entrou na própria calculadora (decisão do Paulo); o mesmo
// componente publica o VideoObject lá, então a lista aceita qualquer caminho.
const PAGINAS = [
  { caminho: '/blog/decimo-terceiro-2026-quando-cai-e-quanto-voce-recebe', video: '3GV6z9MdQig' },
  { caminho: '/blog/salario-depois-das-ferias-por-que-vem-menor', video: '7Zc5sA6v814' },
  { caminho: '/blog/quanto-rende-10-mil-na-poupanca', video: 'Ec3WmirIR6o' },
  { caminho: '/blog/cdb-ou-tesouro-selic-qual-rende-mais', video: 'UkTZi0jeLqY' },
  { caminho: '/blog/direitos-trabalhistas-na-demissao-guia-completo', video: '8GQldLGF82M' },
  { caminho: '/blog/quanto-rende-500-reais-por-mes', video: 'aC4voGhk6CQ' },
  { caminho: '/calculadora/tesouro-reserva', video: 'kSFT8qBrfqA' },
]

for (const { caminho, video } of PAGINAS) {
  test.describe(`F93 — vídeo em ${caminho}`, () => {
    test('publica VideoObject com os dados de src/lib/videos.ts', async ({ page }) => {
      await page.goto(caminho)
      const blocos = await page.locator('script[type="application/ld+json"]').allTextContents()
      const obj = blocos.map((b) => JSON.parse(b)).find((d) => d['@type'] === 'VideoObject')
      expect(obj, 'sem VideoObject').toBeTruthy()
      expect(obj.name).toBe(VIDEOS[video].titulo)
      expect(obj.uploadDate).toBe(VIDEOS[video].publicado)
      // Data, hora e fuso: só a data gera aviso no Search Console (19/12/2026).
      expect(obj.uploadDate).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}[+-]\d{2}:\d{2}$/)
      expect(Number.isNaN(Date.parse(obj.uploadDate))).toBe(false)
      expect(obj.embedUrl).toBe(`https://www.youtube.com/embed/${video}`)
      expect(obj.thumbnailUrl[0]).toContain(video)
      expect(obj.duration).toMatch(/^PT(\d+M)?\d+S$/)
      expect(obj.description.length).toBeGreaterThan(40)
    })

    test('o player só carrega depois do clique na capa', async ({ page }) => {
      const pedidosPlayer: string[] = []
      page.on('request', (r) => {
        if (/youtube(-nocookie)?\.com\/(embed|s\/player|iframe_api)/.test(r.url())) pedidosPlayer.push(r.url())
      })
      // Sem rede externa no teste: o que importa é se o pedido foi feito, não a resposta.
      await page.route(/youtube(-nocookie)?\.com|ytimg\.com/, (r) => r.abort())

      await page.goto(caminho)
      const capa = page.getByRole('button', { name: `Assistir ao vídeo: ${VIDEOS[video].titulo}` })
      await capa.scrollIntoViewIfNeeded()
      await expect(capa).toBeVisible()
      await expect(page.locator('iframe[src*="youtube"]')).toHaveCount(0)
      expect(pedidosPlayer, 'o player carregou antes do clique').toHaveLength(0)

      await capa.click()
      const iframe = page.locator('iframe[src*="youtube-nocookie.com/embed/"]')
      await expect(iframe).toHaveCount(1)
      await expect(iframe).toHaveAttribute('src', new RegExp(`/embed/${video}\\?`))
    })

    test('a legenda leva ao vídeo no YouTube', async ({ page }) => {
      await page.goto(caminho)
      await expect(
        page.locator('figure').locator(`a[href="https://www.youtube.com/watch?v=${video}"]`),
      ).toHaveCount(1)
    })
  })
}
