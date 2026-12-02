// Gravação da tela do Short da V4 (CDB ou Tesouro Selic) em PRODUÇÃO, seguindo docs/roteiros/v4-cdb-ou-tesouro-selic.md
// §2 (texto aprovado em 01/12/2026). Celular emulado de 360 × 640 com escala 3 = 1080 × 1920 nativos. A partir do
// gravar-v3-short.cjs. Voz ANTES da tela (voz/v4-short.json): cada bloco do short.json dura o que a fala pede, e a
// montagem acelera o trecho gravado para caber (ou segura o último quadro). A troca de calculadora é a navegação do
// próprio Next (window.next.router.push), sem recarregar.
//
// Rodar na pasta do Short: cd ~/Vídeos/calculosonline/calculosonline-v4-short && node <repo>/docs/roteiros/ferramentas/v4-short/gravar-v4-short.cjs
// Saídas: frames/, quadros.json e marcas.json.
//
// Nada fica em produção além do que um visitante anônimo deixa: GA4, Clarity, AdSense e Vercel Analytics bloqueados; nada
// salvo; o valor do resultado não é tocado (copiaria). A caixa âmbar e o rótulo de comparação são desenhados por cima, só
// no vídeo. Tudo o que importa fica abaixo de ~200 px CSS (pílula e legenda) e acima de ~500 px (interface do YouTube).
const { chromium } = require('/home/paulo/projects/next/calculosonline/apps/web/node_modules/@playwright/test')
const fs = require('fs')

const BASE = 'https://calculosonline.com.br'
const TESOURO = '/calculadora/tesouro-direto'
const CDB = '/calculadora/cdb'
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
  // Rótulo de comparação logo abaixo da última caixa âmbar (no celular não cabe ao lado).
  const rotular = (texto) => page.evaluate((texto) => {
    const hl = [...document.querySelectorAll('.__hl')].pop(); if (!hl) return
    const r = hl.getBoundingClientRect()
    const d = document.createElement('div')
    d.className = '__hl'
    Object.assign(d.style, { position: 'absolute', right: (document.documentElement.clientWidth - r.right - scrollX) + 'px', top: (r.bottom + scrollY + 6) + 'px',
      padding: '6px 12px', borderRadius: '8px', background: '#1E293B', color: '#fff', font: '700 14px Inter, system-ui, sans-serif',
      whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: 2147483641 })
    d.textContent = texto
    document.body.appendChild(d)
  }, texto)
  const lista = page.locator('#detalhamento-lista')
  const linha = (re) => lista.locator('li').filter({ hasText: re }).first()
  const valor = page.locator('#valorInicial')
  const prazo = page.locator('#prazoMeses')
  const percentual = page.locator('#percentualCDI')
  const calcular = page.locator('form button[type=submit]')
  const confere = async (esperado) => {
    const txt = await lista.innerText()
    if (!txt.includes(esperado)) throw new Error(`resultado sem "${esperado}" — tomada descartada`)
  }
  const digitar = async (loc, texto) => {
    await tocar(loc); await page.keyboard.press('Control+A'); await page.keyboard.type(texto, { delay: 35 }); await page.keyboard.press('Escape')
  }
  const resultado = async (esperado) => { await lista.waitFor(); await espera(250); await confere(esperado) }

  await page.goto(BASE + TESOURO, { waitUntil: 'load' })
  await page.locator('h1').first().waitFor()
  await page.evaluate((u) => window.next.router.prefetch(u), CDB)
  await espera(1500)
  // Abre com o formulário na tela, logo abaixo da área da pílula e da legenda.
  await rolarPara(page.getByText('Valor inicial', { exact: true }).first(), 210, 10)
  await espera(400)
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 92, maxWidth: W * ESCALA, maxHeight: H * ESCALA, everyNthFrame: 1 })
  await espera(300)

  marca('01-gancho')            // "Cê dê bê ou Tesouro Selic? Depende de quanto você vai aplicar." — o formulário parado
  await espera(4300)

  marca('02-dez')               // "Com dez mil reais, o Tesouro Selic leva: não paga custódia." — 10 mil, 12 meses, Calcular (acelerado)
  await digitar(valor, '1000000')
  await digitar(prazo, '12')
  await tocar(calcular)
  await resultado('R$ 11.134,37')
  await rolarPara(linha(/Custódia B3/), 230, 450)
  marca('02-dez-resultado')
  await destacar(linha(/Custódia B3/), linha(/Montante Líquido/))
  await espera(2600)

  marca('03-cinquenta')         // "Com cinquenta mil, entra a custódia, e o cê dê bê de cem por cento do cê dê í passa na frente."
  await limpar()
  await digitar(valor, '5000000')
  await tocar(calcular)
  await resultado('R$ 55.591,87')
  await rolarPara(linha(/Custódia B3/), 230, 450)
  marca('03-cinquenta-resultado')
  await destacar(linha(/Custódia B3/))
  await espera(1800)
  await destacar(linha(/Montante Líquido/))
  await rotular('CDB 100% do CDI: R$ 55.630,62')
  await espera(2600)

  marca('04-percentual')        // "Mas um cê dê bê de noventa por cento perde nos dois casos." — CDB, 50 mil a 90% (acelerado)
  await limpar()
  await page.evaluate((u) => window.next.router.push(u), CDB)
  await page.waitForURL('**' + CDB); await percentual.waitFor()
  await rolarPara(page.getByText('Valor inicial', { exact: true }).first(), 210, 10)
  await digitar(valor, '5000000')
  await digitar(percentual, '90')
  await digitar(prazo, '12')
  await tocar(calcular)
  await resultado('R$ 55.067,56')
  await rolarPara(linha(/Montante Líquido/), 260, 450)
  marca('04-percentual-resultado')
  await destacar(linha(/Montante Líquido/))
  await rotular('Tesouro Selic: R$ 55.591,87')
  await espera(2800)

  marca('05-fecho')             // "Simule com o seu valor." — o resultado
  await espera(1800)
  marca('fim')

  await cdp.send('Page.stopScreencast').catch(() => {})
  await espera(300)
  await ctx.close(); await browser.close()
  const fim = new Date()
  fs.writeFileSync('quadros.json', JSON.stringify(quadros))
  fs.writeFileSync('marcas.json', JSON.stringify({ inicio: inicio.toISOString(), fim: fim.toISOString(), quadros: quadros.length, marcas }, null, 2))
  console.log('quadros:', quadros.length, 'início', inicio.toLocaleString('pt-BR'), 'fim', fim.toLocaleString('pt-BR'))
})()
