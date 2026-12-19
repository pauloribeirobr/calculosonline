// Gravação da tela da V6 (R$ 500 por mês) em PRODUÇÃO, seguindo docs/roteiros/v6-500-por-mes.md (texto aprovado em 18/12/2026,
// voz aprovada em 19/12). A partir do gravar-v7.cjs: voz antes da tela, cada ação no instante em que a fala a cita (tempos de
// voz/resposta-completa.json, já somados ao atraso da voz: 0,3 s; no gancho, 0,1 s). Tela de 1280 × 720 com escala 1,5: o
// prazo, o botão e o resultado cabem juntos, e as cenas 03 a 05 não rolam a página.
//
// Rodar na pasta do vídeo: cd ~/Vídeos/calculosonline/calculosonline-v6 && node <repo>/docs/roteiros/ferramentas/v6/gravar-v6.cjs
// Saídas: frames/, quadros.json e marcas.json. O 1,3 s inicial é coberto pelo clipe de IA na montagem.
//
// Nada fica em produção além do que um visitante anônimo deixa: GA4, Clarity, AdSense e Vercel Analytics bloqueados; nada
// salvo; nenhum valor é clicado (copiaria). Caixa âmbar e quadro de comparação são desenhados por cima, só no vídeo.
const { chromium } = require('/home/paulo/projects/next/calculosonline/apps/web/node_modules/@playwright/test')
const fs = require('fs')

const BASE = 'https://calculosonline.com.br'
const JUROS = '/calculadora/juros-compostos'
const W = 1280, H = 720 // CSS; com escala 1,5 o Chrome entrega 1920×1080 nativos

const CURSOR = `
(() => {
  if (window.__cursor) return; window.__cursor = true
  const ready = () => {
    const st = document.createElement('style'); st.textContent = 'html,body{scroll-behavior:auto!important}'; document.head.appendChild(st)
    const c = document.createElement('div')
    c.id = '__fake_cursor'
    c.innerHTML = '<svg width="26" height="26" viewBox="0 0 24 24"><path d="M4 2 L4 20 L9 15 L12.5 22 L15.5 20.6 L12 13.8 L19 13.8 Z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>'
    Object.assign(c.style, { position: 'fixed', left: '0px', top: '0px', zIndex: 2147483647, pointerEvents: 'none', transform: 'translate(-3px,-2px)', transition: 'none' })
    document.documentElement.appendChild(c)
    const pos = JSON.parse(sessionStorage.getItem('__cur') || '{"x":640,"y":420}')
    c.style.left = pos.x + 'px'; c.style.top = pos.y + 'px'
    document.addEventListener('mousemove', (e) => { c.style.left = e.clientX + 'px'; c.style.top = e.clientY + 'px'; sessionStorage.setItem('__cur', JSON.stringify({ x: e.clientX, y: e.clientY })) }, true)
    document.addEventListener('mousedown', (e) => {
      const r = document.createElement('div')
      Object.assign(r.style, { position: 'fixed', left: (e.clientX - 18) + 'px', top: (e.clientY - 18) + 'px', width: '36px', height: '36px', borderRadius: '50%', background: 'rgba(37,99,235,.35)', zIndex: 2147483646, pointerEvents: 'none', transition: 'transform .45s ease-out, opacity .45s ease-out' })
      document.documentElement.appendChild(r)
      requestAnimationFrame(() => { r.style.transform = 'scale(1.8)'; r.style.opacity = '0' })
      setTimeout(() => r.remove(), 600)
    }, true)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready()
})()`

;(async () => {
  fs.rmSync('frames', { recursive: true, force: true }); fs.mkdirSync('frames')
  const browser = await chromium.launch({ args: ['--force-device-scale-factor=1.5'], ignoreDefaultArgs: ['--hide-scrollbars'] })
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1.5, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' })
  await ctx.route(/googletagmanager|google-analytics|clarity\.ms|doubleclick|googlesyndication|adservice|_vercel\/insights|vitals\.vercel/, (r) => r.abort())
  await ctx.addInitScript(CURSOR)
  const page = await ctx.newPage()
  const cdp = await ctx.newCDPSession(page)
  const quadros = []
  cdp.on('Page.screencastFrame', async ({ data, metadata, sessionId }) => {
    const nome = `frames/${String(quadros.length + 1).padStart(6, '0')}.jpg`
    fs.writeFileSync(nome, Buffer.from(data, 'base64'))
    quadros.push({ nome, ts: metadata.timestamp })
    await cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  const t0 = Date.now()
  const inicio = new Date()
  const marcas = []
  const marca = (nome) => { const t = (Date.now() - t0) / 1000; marcas.push({ nome, t, epoch: Date.now() / 1000 }); console.log(t.toFixed(1).padStart(6), nome) }
  const espera = (ms) => page.waitForTimeout(ms)
  let cenaT0 = Date.now(), cenaNome = ''
  const cena = (nome) => { marca(nome); cenaT0 = Date.now(); cenaNome = nome }
  const ate = async (s) => {
    const falta = cenaT0 + s * 1000 - Date.now()
    if (falta > 0) await espera(falta); else if (falta < -250) console.log(`   ⚠️ ${cenaNome}: ${(-falta / 1000).toFixed(2)} s atrasado para ${s} s`)
  }
  let cur = { x: 640, y: 420 }
  // Pelo relógio, não por número de passos: em 19/12 cada passo levou ~30 ms e as cenas atrasavam até 2,7 s.
  const mover = async (x, y, ms = 700) => {
    const de = { ...cur }, t0 = Date.now()
    for (;;) {
      const k = Math.min(1, (Date.now() - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2
      await page.mouse.move(de.x + (x - de.x) * e, de.y + (y - de.y) * e)
      if (k >= 1) break
      await espera(8)
    }
    cur = { x, y }
  }
  const centro = async (loc) => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, b } }
  const irPara = async (loc, ms = 700, dx = 0) => { const c = await centro(loc); await mover(c.x + dx, c.y, ms); return c }
  const clicarAqui = async () => { await page.mouse.down(); await espera(70); await page.mouse.up() }
  const clicar = async (loc, ms = 600) => { await irPara(loc, ms); await espera(60); await clicarAqui() }
  const rolarAte = async (y, ms = 1500) => {
    await page.evaluate(async ({ y, ms }) => {
      const y0 = window.scrollY, dy = y - y0, t0 = performance.now()
      await new Promise((res) => { const f = (t) => { const k = Math.min(1, (t - t0) / ms); const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; window.scrollTo({ top: y0 + dy * e, behavior: 'instant' }); k < 1 ? requestAnimationFrame(f) : res() }; requestAnimationFrame(f) })
    }, { y, ms })
  }
  const rolarPara = async (loc, folgaTopo = 140, ms = 1500) => {
    const y = await loc.evaluate((el, f) => el.getBoundingClientRect().top + window.scrollY - f, folgaTopo)
    await rolarAte(Math.max(0, y), ms)
  }
  // Rola só o necessário para o elemento caber na tela (com folga embaixo).
  const caber = async (loc, ms = 500) => {
    const r = await loc.evaluate((el) => { const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom } })
    if (r.bottom > H - 90) await rolarAte(await page.evaluate(() => window.scrollY) + (r.bottom - (H - 90)), ms)
    else if (r.top < 80) await rolarAte(Math.max(0, await page.evaluate(() => window.scrollY) - (80 - r.top)), ms)
  }
  // Caixa âmbar em volta de um ou mais elementos (a união deles); some no próximo destaque ou com limpar().
  const destacar = async (...locs) => {
    const rs = []
    for (const l of locs) rs.push(await l.evaluate((el) => { const r = el.getBoundingClientRect(); return { l: r.left + scrollX, t: r.top + scrollY, r: r.right + scrollX, b: r.bottom + scrollY } }))
    const u = { l: Math.min(...rs.map((r) => r.l)), t: Math.min(...rs.map((r) => r.t)), r: Math.max(...rs.map((r) => r.r)), b: Math.max(...rs.map((r) => r.b)) }
    await page.evaluate((u) => {
      document.querySelectorAll('.__hl').forEach((e) => e.remove())
      const d = document.createElement('div')
      d.className = '__hl'
      Object.assign(d.style, { position: 'absolute', left: (u.l - 8) + 'px', top: (u.t - 4) + 'px', width: (u.r - u.l + 16) + 'px', height: (u.b - u.t + 8) + 'px',
        border: '3px solid #F59E0B', borderRadius: '10px', background: 'rgba(245,158,11,.12)', pointerEvents: 'none', zIndex: 2147483640 })
      document.body.appendChild(d)
    }, u)
  }
  const limpar = () => page.evaluate(() => document.querySelectorAll('.__hl').forEach((e) => e.remove()))

  // Quadro por cima do lado direito (vazio) do cabeçalho azul do resultado, só no vídeo: os prazos já vistos, ou o cuidado.
  const quadro = (linhas) => page.evaluate((linhas) => {
    document.querySelectorAll('.__painel').forEach((e) => e.remove())
    const alvo = document.querySelector('[role=region][aria-label="Resultado do cálculo"], section[aria-label="Resultado do cálculo"]').getBoundingClientRect()
    const d = document.createElement('div')
    d.className = '__painel'
    Object.assign(d.style, { position: 'absolute', right: (document.documentElement.clientWidth - alvo.right + 16) + 'px', top: (alvo.top + scrollY + 12) + 'px', width: '400px', height: '104px',
      boxSizing: 'border-box', padding: '0 22px', borderRadius: '12px', background: '#0F172A', color: '#fff', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '8px',
      zIndex: 2147483641, pointerEvents: 'none' })
    d.innerHTML = linhas.map(([a, b]) => `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:14px"><span style="font:500 17px Inter,system-ui;color:#93C5FD">${a}</span><span style="font:800 22px Inter,system-ui;white-space:nowrap">${b}</span></div>`).join('')
    document.body.appendChild(d)
  }, linhas)
  const semQuadro = () => page.evaluate(() => document.querySelectorAll('.__painel').forEach((e) => e.remove()))

  const principal = page.locator('#principal')
  const taxa = page.locator('#taxa')
  const prazo = page.locator('#prazoMeses')
  const aporte = page.locator('#aporteMensal')
  const calcular = page.locator('form button[type=submit]')
  const lista = page.locator('#detalhamento-lista')
  const linha = (re) => lista.locator('li').filter({ hasText: re }).first()
  const resumo = page.locator('summary').filter({ hasText: /mês a mês/ })
  const mes = (n) => page.locator('details table tbody tr').nth(n - 1)
  const digitar = async (loc, texto, ms = 350) => { await clicar(loc, ms); await page.keyboard.press('Control+A'); await page.keyboard.type(texto, { delay: 12 }) }
  const confere = async (esperado) => {
    const txt = await lista.innerText()
    if (!txt.includes(esperado)) throw new Error(`resultado sem "${esperado}" — tomada descartada`)
  }
  const calcularPrazo = async (meses, esperado) => {
    await limpar()
    await digitar(prazo, meses, 300)
    await clicar(calcular, 300)
    await lista.waitFor(); await espera(120)
    await confere(esperado)
  }
  const apontar = async (loc, ms = 350, dx = 250) => { await destacar(loc); await irPara(loc, ms, dx) }
  const TELA_PRAZO = 572 // rolagem em que o prazo, o botão e o resultado cabem juntos

  await page.goto(BASE + JUROS, { waitUntil: 'load' })
  await page.locator('h1').first().waitFor()
  await espera(2000)
  await page.mouse.move(cur.x, cur.y)
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
  await espera(300)

  // [01] Gancho (voz 6,6 s) — clipe de IA até 1,3 · topo da página · "Vamos fazer a conta" (5,7): o cursor desce ao formulário.
  cena('01-gancho')
  await ate(1.6)
  await irPara(page.locator('h1').first(), 1200)
  await ate(5.4)
  await irPara(principal, 900)
  await ate(7.1)

  // [02] A simulação (voz 8,4 s) — "do zero" (2,4) · "quinhentos reais" (3,1): aporte · "A taxa na tela" (5,0): 0,8 · "Troque" (7,0).
  cena('02-simulacao')
  await ate(0.5)
  await rolarPara(principal, 60, 700)
  await ate(1.8)
  await apontar(principal, 350, -300)
  await ate(2.8)
  await limpar()
  await digitar(aporte, '50000', 450)
  await ate(4.3)
  await digitar(taxa, '0,8', 450)
  await ate(5.2)
  await destacar(taxa)
  await ate(6.9)
  await irPara(taxa, 500, 200)
  await ate(8.75)
  await limpar()
  await rolarAte(TELA_PRAZO, 550)
  await ate(9.4)

  // [03] Cinco anos (voz 5,1 s) — 60 meses, calcular · "trinta mil" (2,0): aportes · "são trinta e oito mil" (4,2): montante.
  cena('03-cinco-anos')
  await calcularPrazo('60', 'R$ 38.311,93')
  await ate(1.8)
  await apontar(linha(/Aportes Mensais/), 300)
  await ate(4.0)
  await apontar(linha(/Montante Final/), 300)
  await ate(5.9)

  // [04] Dez anos (voz 5,4 s) — 120 meses · "sessenta mil" (2,6): aportes · "passa de cem mil" (4,5): montante.
  cena('04-dez-anos')
  await calcularPrazo('120', 'R$ 100.108,73')
  await quadro([['5 anos', 'R$ 38.311,93']])
  await ate(2.2)
  await apontar(linha(/Aportes Mensais/), 300)
  await ate(4.0)
  await apontar(linha(/Montante Final/), 300)
  await ate(6.2)

  // [05] Vinte anos (voz 9,5 s) — 240 meses · "cento e vinte mil" (2,2) · "o total" (3,6) · "O dobro do tempo" (6,7): o quadro.
  cena('05-vinte-anos')
  await calcularPrazo('240', 'R$ 360.565,61')
  await quadro([['5 anos', 'R$ 38.311,93'], ['10 anos', 'R$ 100.108,73']])
  await ate(2.0)
  await apontar(linha(/Aportes Mensais/), 300)
  await ate(3.6)
  await apontar(linha(/Montante Final/), 300)
  await ate(6.5)
  await quadro([['10 anos', 'R$ 100.108,73'], ['20 anos', 'R$ 360.565,61'], ['O dobro do tempo', '3,6 vezes']])
  await ate(10.2)

  // [06] Juro sobre juro (voz 12 s) — abre a tabela · "No começo" (2,0): os 3 primeiros meses · "Depois" (4,6): desce até o mês
  //      159 · "uns treze anos" (8,8): a linha, com o que foi guardado e os juros.
  cena('06-juro-sobre-juro')
  await ate(0.4)
  await limpar()
  await semQuadro()
  await rolarPara(resumo, 130, 600)
  await clicar(resumo, 250)
  await ate(2.0)
  await destacar(mes(1), mes(3)); await irPara(mes(2), 350, -150)
  await ate(4.7)
  await limpar()
  await mes(159).evaluate(async (tr) => {
    const cx = tr.closest('div.overflow-auto'), y0 = cx.scrollTop, dy = tr.offsetTop - 170 - y0, t0 = performance.now(), ms = 3300
    await new Promise((res) => { const f = (t) => { const k = Math.min(1, (t - t0) / ms); const e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; cx.scrollTop = y0 + dy * e; k < 1 ? requestAnimationFrame(f) : res() }; requestAnimationFrame(f) })
  })
  if (!(await mes(159).innerText()).includes('79.873,09')) throw new Error('mês 159 diferente — tomada descartada')
  await ate(8.6)
  await destacar(mes(159)); await irPara(mes(159), 350, -150)
  await ate(9.9)
  await page.evaluate(() => { const r = document.querySelector('.__hl').getBoundingClientRect(); const d = document.createElement('div'); d.className = '__hl'
    Object.assign(d.style, { position: 'absolute', right: (document.documentElement.clientWidth - r.right) + 'px', top: (r.bottom + scrollY + 10) + 'px', padding: '12px 20px', borderRadius: '10px', background: '#0F172A', color: '#fff', font: '700 20px Inter, system-ui, sans-serif', zIndex: 2147483641 })
    d.textContent = '13 anos e 3 meses: guardou R$ 79.500,00 · juros R$ 79.873,09'; document.body.appendChild(d) })
  await ate(12.7)

  // [07] Dois cuidados (voz 11 s) — volta ao montante · "não desconta o imposto" (2,9) · "os preços sobem" (6,3) · "Trezentos e
  //      sessenta mil" (7,6): quanto isso compra em dinheiro de hoje.
  cena('07-cuidados')
  await limpar()
  await rolarAte(TELA_PRAZO, 700)
  await ate(1.2)
  await apontar(linha(/Montante Final/), 350)
  await ate(2.8)
  await quadro([['Imposto de renda', 'não descontado']])
  await ate(6.0)
  await quadro([['Imposto de renda', 'não descontado'], ['Inflação', 'não descontada']])
  await ate(8.9)
  await quadro([['Com inflação de 4,82% ao ano', ''], ['equivale hoje a', 'cerca de R$ 140 mil']])
  await ate(11.7)

  // [08] Fechamento (voz 6 s) — topo · "o seu valor" (1,4): aporte · "o seu prazo" (2,3).
  cena('08-fechamento')
  await limpar()
  await semQuadro()
  await rolarAte(130, 600)
  await ate(1.2)
  await irPara(aporte, 400)
  await ate(2.2)
  await irPara(prazo, 400)
  await ate(3.4)
  await rolarAte(0, 700)
  await irPara(page.locator('h1').first(), 500)
  await ate(6.8)
  marca('fim')

  await cdp.send('Page.stopScreencast').catch(() => {})
  await espera(300)
  await ctx.close()
  await browser.close()
  const fim = new Date()
  fs.writeFileSync('quadros.json', JSON.stringify(quadros))
  fs.writeFileSync('marcas.json', JSON.stringify({ inicio: inicio.toISOString(), fim: fim.toISOString(), quadros: quadros.length, primeiroQuadro: quadros[0]?.ts, marcas }, null, 2))
  console.log('quadros:', quadros.length, 'início', inicio.toLocaleString('pt-BR'), 'fim', fim.toLocaleString('pt-BR'))
})()
