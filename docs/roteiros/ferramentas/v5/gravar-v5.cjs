// Gravação da tela da V5 (R$ 10 mil na poupança) em PRODUÇÃO, seguindo docs/roteiros/v5-poupanca-10-mil.md (texto aprovado
// em 02/12/2026, voz aprovada em 03/12). A partir do gravar-v4.cjs. Voz antes da tela: cada ação cai no instante em que a
// fala a cita (tempos tirados de voz/resposta-completa.json, já somados ao atraso da voz: 0,3 s; no gancho, 0,1 s).
//
// Três calculadoras: a troca é a navegação do próprio Next, sem recarregar. O texto da poupança cita um banco no começo e
// no fim: as cenas 06 e 07 saltam direto para o título, sem rolar por esses trechos.
//
// Rodar na pasta do vídeo: cd ~/Vídeos/calculosonline/calculosonline-v5 && node <repo>/docs/roteiros/ferramentas/v5/gravar-v5.cjs
// Saídas: frames/, quadros.json e marcas.json.
//
// Nada fica em produção além do que um visitante anônimo deixa: GA4, Clarity, AdSense e Vercel Analytics bloqueados; nada
// salvo; o valor do resultado não é clicado (copiaria). Caixa âmbar e rótulo são desenhados por cima, só no vídeo.
const { chromium } = require('/home/paulo/projects/next/calculosonline/apps/web/node_modules/@playwright/test')
const fs = require('fs')

const BASE = 'https://calculosonline.com.br'
const TESOURO = '/calculadora/tesouro-direto'
const CDB = '/calculadora/cdb'
const POUP = '/calculadora/poupanca'
const BOTAO = { [TESOURO]: 'Calcular Tesouro Direto', [CDB]: 'Calcular CDB', [POUP]: 'Calcular Poupança' }
const W = 1536, H = 864 // CSS; com escala 1,25 o Chrome entrega 1920×1080 nativos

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
    const pos = JSON.parse(sessionStorage.getItem('__cur') || '{"x":760,"y":420}')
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
  const browser = await chromium.launch({ args: ['--force-device-scale-factor=1.25'], ignoreDefaultArgs: ['--hide-scrollbars'] })
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1.25, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' })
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
  let cur = { x: 760, y: 420 }
  const mover = async (x, y, ms = 700) => { const steps = Math.max(8, Math.round(ms / 16)); await page.mouse.move(x, y, { steps }); cur = { x, y } }
  const centro = async (loc) => { const b = await loc.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, b } }
  const irPara = async (loc, ms = 700, dx = 0) => { const c = await centro(loc); await mover(c.x + dx, c.y, ms); return c }
  const clicarAqui = async () => { await page.mouse.down(); await espera(70); await page.mouse.up() }
  const clicar = async (loc, ms = 600) => { await irPara(loc, ms); await espera(120); await clicarAqui() }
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

  // Rótulo de comparação ao lado da última caixa âmbar ("Tesouro Selic: R$ 11.134,37"), só no vídeo.
  const rotular = (texto) => page.evaluate((texto) => {
    const hl = document.querySelector('.__hl'); if (!hl) return
    const d = document.createElement('div')
    d.className = '__hl'
    const r = hl.getBoundingClientRect()
    Object.assign(d.style, { position: 'absolute', left: (r.right + scrollX + 14) + 'px', top: (r.top + scrollY + r.height / 2 - 20) + 'px',
      height: '40px', display: 'flex', alignItems: 'center', padding: '0 16px', boxSizing: 'border-box', borderRadius: '10px', background: '#1E293B', color: '#fff',
      font: '600 18px Inter, system-ui, sans-serif', whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: 2147483641 })
    d.textContent = texto
    document.body.appendChild(d)
  }, texto)
  const lista = page.locator('#detalhamento-lista')
  const linha = (re) => lista.locator('li').filter({ hasText: re }).first()
  const valor = page.locator('#valorInicial')
  const prazo = page.locator('#prazoMeses')
  const percentual = page.locator('#percentualCDI')
  const calcular = page.locator('form button[type=submit]')
  const comparativo = page.getByRole('heading', { name: 'Tesouro Direto vs. CDB: comparativo' })
  const tabelaComp = comparativo.locator('xpath=following::table[1]')
  const linhaComp = (re) => tabelaComp.locator('tbody tr').filter({ hasText: re }).first()
  const tabelaNoPe = async (ms) => { const h = await tabelaComp.evaluate((el) => el.getBoundingClientRect().height); await rolarPara(tabelaComp, H - h - 40, ms) }
  const confere = async (esperado) => {
    const txt = await lista.innerText()
    if (!txt.includes(esperado)) throw new Error(`resultado sem "${esperado}" — tomada descartada`)
  }
  const verResultado = async (esperado, folga = 260, ms = 700) => {
    await lista.waitFor()
    await espera(200)
    await confere(esperado)
    await rolarPara(lista, folga, ms)
  }
  const calcularAgora = async (ms = 300) => { await caber(calcular, 250); await clicar(calcular, ms) }
  const apontar = async (re, ms = 400) => { await destacar(linha(re)); await irPara(linha(re), ms, 260) }
  const digitar = async (loc, texto, ms = 350) => { await clicar(loc, ms); await page.keyboard.press('Control+A'); await page.keyboard.type(texto, { delay: 25 }) }
  // Sem esperar pela rolagem: o destino da cena (um título, por exemplo) já aparece no primeiro quadro.
  const ir = async (caminho, onde) => {
    await limpar()
    await page.evaluate((u) => window.next.router.push(u), caminho)
    await page.getByRole('button', { name: BOTAO[caminho] }).waitFor()
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
    if (onde) await saltar(onde)
  }
  const saltar = async (loc, folga = 90) => { await loc.evaluate((el, f) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - f, behavior: 'instant' }), folga) }

  await page.goto(BASE + POUP, { waitUntil: 'load' })
  await page.locator('h1').first().waitFor()
  for (const u of [TESOURO, CDB]) await page.evaluate((u) => window.next.router.prefetch(u), u)
  await espera(2000)
  await page.mouse.move(cur.x, cur.y)
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
  await espera(300)
  const aporte = page.locator('#aporteMensal')
  const isento = page.getByText(/isento de IR\)/).first()
  const aniversario = page.getByRole('heading', { name: /Data de aniversário/ })
  const garantia = page.getByRole('heading', { name: 'Garantia do FGC na poupança' })
  const POUPANCA = 'Poupança: R$ 10.836,11'

  // [01] Gancho (voz 6,2 s) — H1 · "Vamos fazer a conta" (5,3): o cursor desce até o valor.
  cena('01-gancho')
  await irPara(page.locator('h1').first(), 1800)
  await ate(4.9)
  await irPara(valor, 900)
  await ate(6.7)

  // [02] Poupança (voz 10,7 s) — "dez mil" (1,9) · "doze meses" (3,2) · "sem nenhum depósito" (4,3): aporte, Calcular ·
  //      "não paga imposto" (7,0): "isento de IR" · "este é o valor" (9,5): "Montante Final".
  cena('02-poupanca')
  await ate(1.7)
  await digitar(valor, '1000000')
  await ate(3.0)
  await digitar(prazo, '12', 300)
  await ate(4.2)
  await irPara(aporte, 400)
  await ate(5.2)
  await calcularAgora(350)
  await verResultado('R$ 10.836,11')
  await ate(7.0)
  await destacar(isento); await irPara(isento, 400)
  await ate(9.4)
  await apontar(/Montante Final/)
  await ate(11.4)

  // [03] Tesouro Selic (voz 9,8 s) — troca, 10 mil, 12 meses, Calcular · "imposto de renda" (5,5): a linha do IR ·
  //      "sobra mais" (8,4): "Montante Líquido" com o rótulo da poupança.
  cena('03-tesouro')
  await ir(TESOURO)
  await ate(1.0)
  await digitar(valor, '1000000', 300)
  await ate(2.2)
  await digitar(prazo, '12', 300)
  await calcularAgora(300)
  await verResultado('R$ 11.134,37')
  await ate(5.2)
  await apontar(/\(-\) IR/)
  await ate(8.2)
  await apontar(/Montante Líquido/)
  await rotular(POUPANCA)
  await ate(10.5)

  // [04] CDB de 100% (voz 7,9 s) — troca e calcula · "bem perto" (4,0): "Montante Líquido" com o rótulo do Tesouro ·
  //      "passa na frente" (6,5): o rótulo da poupança.
  cena('04-cdb-100')
  await ir(CDB)
  await digitar(valor, '1000000', 250)
  await digitar(prazo, '12', 250)
  await calcularAgora(250)
  await verResultado('R$ 11.126,12', 260, 450)
  await apontar(/Montante Líquido/, 300)
  await rotular('Tesouro Selic: R$ 11.134,37')
  await ate(6.4)
  await apontar(/Montante Líquido/, 100)
  await rotular(POUPANCA)
  await ate(8.6)

  // [05] CDB de 70% (voz 11,9 s) — "nem todo" (1,4): sobe ao percentual · "setenta" (5,6): digita, Calcular · "rende menos"
  //      (7,4): "Montante Líquido" · "porque paga imposto" (9,1): o IR · "Confira o percentual" (10,5): o campo.
  cena('05-cdb-70')
  await ate(1.4)
  await limpar()
  await rolarPara(percentual, 320, 900)
  await irPara(percentual, 500)
  await ate(5.2)
  await digitar(percentual, '70', 200)
  await calcularAgora(250)
  await verResultado('R$ 10.788,29', 260, 450)
  await ate(7.4)
  await apontar(/Montante Líquido/, 300)
  await rotular(POUPANCA)
  await ate(9.1)
  await apontar(/\(-\) IR/, 300)
  await ate(10.3)
  await limpar()
  await rolarPara(percentual, 320, 600)
  await destacar(percentual); await irPara(percentual, 300)
  await ate(12.6)

  // [06] Aniversário (voz 8,6 s) — salta para o título · "rende uma vez por mês" (2,6): a frase · "Quem saca" (5,5): "Sacar antes".
  cena('06-aniversario')
  await ir(POUP, aniversario)
  await ate(2.5)
  const frase = page.locator('p').filter({ hasText: 'A poupança NÃO rende todo dia' }).first()
  await destacar(frase); await irPara(frase, 500, -200)
  await ate(5.6)
  const sacar = page.locator('li').filter({ hasText: 'Sacar antes do aniversário' }).first()
  await destacar(sacar); await irPara(sacar, 400, -200)
  await ate(9.3)

  // [07] Garantia (voz 12,1 s) — salta para o título · "a mesma proteção" (3,4): a frase · "O Tesouro Selic" (9,4): a linha
  //      "Quem garante" do comparativo na página do Tesouro.
  cena('07-garantia')
  await limpar()
  await saltar(garantia)
  await ate(3.2)
  const fgc = page.locator('p').filter({ hasText: 'Assim como o CDB, a poupança' }).first()
  await destacar(fgc); await irPara(fgc, 500, -200)
  await ate(9.1)
  await ir(TESOURO, comparativo)
  await ate(9.7)
  await destacar(linhaComp(/Quem garante/)); await irPara(linhaComp(/Quem garante/), 500)
  await ate(12.7)

  // [08] Fechamento (voz 7,6 s) — topo da poupança · "o seu valor" (2,5) · "o seu prazo" (3,3) · o botão.
  cena('08-fechamento')
  await ir(POUP)
  await irPara(page.locator('h1').first(), 600)
  await ate(2.2)
  await irPara(valor, 500)
  await ate(3.2)
  await irPara(prazo, 500)
  await ate(8.3)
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
