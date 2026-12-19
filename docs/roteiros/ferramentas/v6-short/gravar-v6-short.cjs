// Gravação da tela do Short da V6 (R$ 500 por mês) em PRODUÇÃO, seguindo docs/roteiros/v6-500-por-mes.md §2 (texto aprovado em
// 18/12/2026, voz em 19/12). Celular emulado de 360 × 640 com escala 3 = 1080 × 1920 nativos. A partir do gravar-v7-short.cjs:
// voz antes da tela, e a montagem acelera cada trecho para caber na fala.
//
// Rodar na pasta do Short: cd ~/Vídeos/calculosonline/calculosonline-v6-short && node <repo>/docs/roteiros/ferramentas/v6-short/gravar-v6-short.cjs
// Saídas: frames/, quadros.json e marcas.json. GA4, Clarity, AdSense e Vercel Analytics bloqueados; nada salvo.
const { chromium } = require('/home/paulo/projects/next/calculosonline/apps/web/node_modules/@playwright/test')
const fs = require('fs')

const BASE = 'https://calculosonline.com.br'
const JUROS = '/calculadora/juros-compostos'
const W = 360, H = 640, ESCALA = 3

const TOQUE = `
(() => {
  if (window.__toque) return; window.__toque = true
  window.__circulo = (x, y) => {
    const r = document.createElement('div')
    Object.assign(r.style, { position: 'fixed', left: (x - 22) + 'px', top: (y - 22) + 'px', width: '44px', height: '44px', borderRadius: '50%', background: 'rgba(37,99,235,.38)', border: '2px solid rgba(37,99,235,.7)', zIndex: 2147483646, pointerEvents: 'none', transition: 'transform .5s ease-out, opacity .5s ease-out' })
    document.documentElement.appendChild(r)
    requestAnimationFrame(() => { r.style.transform = 'scale(1.7)'; r.style.opacity = '0' })
    setTimeout(() => r.remove(), 700)
  }
  const ready = () => {
    const st = document.createElement('style'); st.textContent = 'html,body{scroll-behavior:auto!important}'; document.head.appendChild(st)
    document.addEventListener('touchstart', (e) => { const t = e.touches[0]; if (t) window.__circulo(t.clientX, t.clientY) }, true)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready()
})()`

;(async () => {
  fs.rmSync('frames', { recursive: true, force: true }); fs.mkdirSync('frames')
  const browser = await chromium.launch({ args: ['--force-device-scale-factor=3'] })
  const ctx = await browser.newContext({
    viewport: { width: W, height: H }, deviceScaleFactor: ESCALA, isMobile: true, hasTouch: true,
    locale: 'pt-BR', timezoneId: 'America/Sao_Paulo',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
  })
  await ctx.route(/googletagmanager|google-analytics|clarity\.ms|doubleclick|googlesyndication|adservice|_vercel\/insights|vitals\.vercel/, (r) => r.abort())
  await ctx.addInitScript(TOQUE)
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  const quadros = []
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    const nome = `frames/${String(quadros.length + 1).padStart(6, '0')}.jpg`
    fs.writeFileSync(nome, Buffer.from(data, 'base64'))
    quadros.push({ nome, ts: metadata.timestamp })
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  const t0 = Date.now(), inicio = new Date(), marcas = []
  const marca = (nome) => { const t = (Date.now() - t0) / 1000; marcas.push({ nome, t, epoch: Date.now() / 1000 }); console.log(t.toFixed(1).padStart(6), nome) }
  const espera = (ms) => page.waitForTimeout(ms)
  // No celular, o formulário passa da tela: rola até o campo antes de tocar (toque fora da tela não pega; 1ª tomada de 27/11).
  const tocar = async (loc) => {
    let b = await loc.boundingBox()
    if (b.y + b.height > H - 140 || b.y < 200) { await rolarPara(loc, 300, 450); b = await loc.boundingBox() }
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await espera(150)
  }
  const rolarAte = (y, ms) => page.evaluate(async ({ y, ms }) => {
    const y0 = window.scrollY, dy = y - y0, t0 = performance.now()
    await new Promise((res) => { const f = (t) => { const k = Math.min(1, (t - t0) / ms); const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; window.scrollTo({ top: y0 + dy * e, behavior: 'instant' }); k < 1 ? requestAnimationFrame(f) : res() }; requestAnimationFrame(f) })
  }, { y, ms })
  const rolarPara = async (loc, folgaTopo, ms = 700) => {
    const y = await loc.evaluate((el, f) => el.getBoundingClientRect().top + window.scrollY - f, folgaTopo)
    await rolarAte(Math.max(0, y), ms)
  }
  // Caixa âmbar em volta de um ou mais elementos (a união deles).
  const destacar = async (...locs) => {
    const rs = []
    for (const l of locs) rs.push(await l.evaluate((el) => { const r = el.getBoundingClientRect(); return { l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY } }))
    const u = { l: Math.min(...rs.map((r) => r.l)), t: Math.min(...rs.map((r) => r.t)), r: Math.max(...rs.map((r) => r.r)), b: Math.max(...rs.map((r) => r.b)) }
    await page.evaluate((u) => {
      document.querySelectorAll('.__hl').forEach((e) => e.remove())
      const d = document.createElement('div')
      d.className = '__hl'
      Object.assign(d.style, { position: 'absolute', left: (u.l - 4) + 'px', top: (u.t - 3) + 'px', width: (u.r - u.l + 8) + 'px', height: (u.b - u.t + 6) + 'px',
        border: '2.5px solid #F59E0B', borderRadius: '8px', background: 'rgba(245,158,11,.14)', pointerEvents: 'none', zIndex: 2147483640 })
      document.body.appendChild(d)
    }, u)
  }
  const limpar = () => page.evaluate(() => document.querySelectorAll('.__hl').forEach((e) => e.remove()))
  const taxa = page.locator('#taxa')
  const prazo = page.locator('#prazoMeses')
  const aporte = page.locator('#aporteMensal')
  const calcular = page.locator('form button[type=submit]')
  const lista = page.locator('#detalhamento-lista')
  const linha = (re) => lista.locator('li').filter({ hasText: re }).first()
  // O número grande do resultado, abaixo da pílula e da legenda (na 1ª tomada, "Montante Final" ficava pequeno e a pílula cobria o total).
  const total = page.getByRole('region', { name: 'Resultado do cálculo' }).locator('button').first()
  const digitar = async (loc, texto) => {
    await tocar(loc); await page.keyboard.press('Control+A'); await page.keyboard.type(texto, { delay: 30 }); await page.keyboard.press('Escape')
  }
  const calcularPrazo = async (meses, esperado) => {
    await limpar()
    await digitar(prazo, meses)
    await tocar(calcular)
    await lista.waitFor(); await espera(120)
    if (!(await lista.innerText()).includes(esperado)) throw new Error(`resultado sem "${esperado}" — tomada descartada`)
    await rolarPara(total, 215, 400)
    await destacar(total)
  }

  await page.goto(BASE + JUROS, { waitUntil: 'load' })
  await page.locator('h1').first().waitFor()
  await espera(2000)
  await rolarPara(page.getByText('Capital inicial', { exact: true }).first(), 210, 10)
  await espera(400)
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W * ESCALA, maxHeight: H * ESCALA, everyNthFrame: 1 })
  await espera(300)

  marca('01-gancho')            // taxa e aporte entram sob o texto do gancho; o 1º 1,3 s do Short é o clipe de IA
  await espera(700)
  await digitar(taxa, '0,8')
  await digitar(aporte, '50000')
  await espera(300)

  marca('02-cinco')
  await calcularPrazo('60', 'R$ 38.311,93')
  marca('02-cinco-resultado')
  await espera(1900)

  marca('03-dez')
  await calcularPrazo('120', 'R$ 100.108,73')
  marca('03-dez-resultado')
  await espera(1900)

  marca('04-vinte')
  await calcularPrazo('240', 'R$ 360.565,61')
  marca('04-vinte-resultado')
  await espera(2600)
  marca('04-vinte-aportes')     // "E só cento e vinte mil saíram do seu bolso"
  await destacar(linha(/Aportes Mensais/))
  await espera(3200)

  marca('05-fecho')             // o campo da taxa
  await limpar()
  await rolarPara(taxa, 300, 600)
  await destacar(taxa)
  await espera(3300)
  marca('fim')

  await cdp.send('Page.stopScreencast').catch(() => {})
  await espera(300)
  await ctx.close(); await browser.close()
  const fim = new Date()
  fs.writeFileSync('quadros.json', JSON.stringify(quadros))
  fs.writeFileSync('marcas.json', JSON.stringify({ inicio: inicio.toISOString(), fim: fim.toISOString(), quadros: quadros.length, marcas }, null, 2))
  console.log('quadros:', quadros.length, 'início', inicio.toLocaleString('pt-BR'), 'fim', fim.toLocaleString('pt-BR'))
})()
