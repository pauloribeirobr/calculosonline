// Gravação da tela da V4 (CDB ou Tesouro Selic) em PRODUÇÃO, seguindo docs/roteiros/v4-cdb-ou-tesouro-selic.md (texto
// aprovado em 01/12/2026). A partir do gravar-v3.cjs. Voz antes da tela: cada ação cai no instante em que a fala a cita
// (tempos das palavras tirados de ~/Vídeos/calculosonline/calculosonline-v4/voz/resposta-completa.json, já somados ao
// atraso da voz: 0,3 s depois do corte; no gancho, 0,1 s), e a montagem usa a tela em velocidade normal.
//
// Duas calculadoras: a troca de página é a navegação do próprio Next (window.next.router.push), sem recarregar, como
// um clique num link do site.
//
// Rodar na pasta do vídeo: cd ~/Vídeos/calculosonline/calculosonline-v4 && node <repo>/docs/roteiros/ferramentas/v4/gravar-v4.cjs
// Saídas: frames/, quadros.json e marcas.json.
//
// Nada fica em produção além do que um visitante anônimo deixa: GA4, Clarity, AdSense e Vercel Analytics bloqueados; nada
// salvo; o valor do resultado não é clicado (copiaria, F70). Nenhuma lista nativa é aberta (o tipo fica no padrão). O
// destaque das linhas (caixa âmbar) e o rótulo de comparação são desenhados por cima da página, só no vídeo.
const { chromium } = require('/home/paulo/projects/next/calculosonline/apps/web/node_modules/@playwright/test')
const fs = require('fs')

const BASE = 'https://calculosonline.com.br'
const TESOURO = '/calculadora/tesouro-direto'
const CDB = '/calculadora/cdb'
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
  // A tabela fica no pé da tela: o parágrafo de baixo ainda dizia "mais ou menos de R$ 10 mil" em 01/12 (corrigido no
  // site, mas sem deploy na hora da gravação) e contradiria a fala da virada.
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
  const ir = async (caminho) => {
    await limpar()
    await page.evaluate((u) => window.next.router.push(u), caminho)
    await page.waitForURL('**' + caminho)
    await valor.waitFor()
    if (caminho === CDB) await percentual.waitFor(); else await page.locator('#selic').waitFor()
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }

  await page.goto(BASE + TESOURO, { waitUntil: 'load' })
  await page.locator('h1').first().waitFor()
  await comparativo.waitFor({ state: 'attached', timeout: 15000 })
  // aquece a rota do CDB (a primeira troca leva ~0,5 s; as seguintes, ~50 ms)
  await page.evaluate((u) => window.next.router.prefetch(u), CDB)
  await espera(1500)
  await page.mouse.move(cur.x, cur.y)
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
  await espera(300)

  // [01] Gancho (voz 10,0 s, entra em 0,1 s) — H1 · "o percentual" (7,3): o cursor desce até o valor.
  cena('01-gancho')
  await irPara(page.locator('h1').first(), 1800)
  await ate(7.2)
  await irPara(valor, 1200)
  await ate(10.5)

  // [02] Tesouro com dez mil (voz 11,9 s) — "dez mil reais" (3,7): digita · "doze meses" (4,9): prazo, Calcular ·
  //      "não tem taxa de custódia" (7,3): "(-) Custódia B3 (isenta)" · "este é o valor líquido" (10,8): "Montante Líquido".
  cena('02-tesouro-10')
  await ate(3.4)
  await digitar(valor, '1000000')
  await ate(4.8)
  await digitar(prazo, '12', 300)
  await calcularAgora(350)
  await verResultado('R$ 11.134,37')
  await ate(7.2)
  await apontar(/Custódia B3/)
  await ate(10.7)
  await apontar(/Montante Líquido/)
  await ate(12.3)

  // [03] CDB com dez mil (voz 11,5 s) — troca para o CDB · "cem por cento do cê dê í" (1,6): o percentual (já em 100) ·
  //      "mesmo valor" (3,4) · "mesmo prazo" (4,4): Calcular · "O imposto é o mesmo" (5,4): a linha do IR ·
  //      "o Tesouro Selic sai um pouco na frente" (7,0): "Montante Líquido" com o rótulo do Tesouro.
  cena('03-cdb-10')
  await ir(CDB)
  await ate(1.5)
  await irPara(percentual, 500)
  await ate(2.9)
  await digitar(valor, '1000000', 300)
  await ate(4.3)
  await digitar(prazo, '12', 300)
  await calcularAgora(300)
  await verResultado('R$ 11.126,12')
  await ate(5.4)
  await apontar(/\(-\) IR/)
  await ate(7.0)
  await apontar(/Montante Líquido/)
  await rotular('Tesouro Selic: R$ 11.134,37')
  await ate(12.0)

  // [04] Com cinquenta mil (voz 10,5 s) — "Com cinquenta mil reais" (0,3): CDB com 50 mil, Calcular · "No Tesouro Selic"
  //      (2,8): troca, 50 mil, Calcular · "a taxa de custódia" (5,1): a linha da custódia · "passa na frente" (8,1):
  //      "Montante Líquido" com o rótulo do CDB.
  cena('04-cinquenta')
  await limpar()
  await rolarPara(valor, 200, 500)
  await digitar(valor, '5000000', 300)
  await calcularAgora(300)
  await verResultado('R$ 55.630,62', 260, 500)
  await apontar(/Montante Líquido/, 300)
  await ate(2.7)
  await ir(TESOURO)
  await digitar(valor, '5000000', 300)
  await digitar(prazo, '12', 250)
  await calcularAgora(300)
  await verResultado('R$ 55.591,87', 260, 500)
  await ate(5.0)
  await apontar(/Custódia B3/)
  await ate(8.0)
  await apontar(/Montante Líquido/)
  await rotular('CDB 100% do CDI: R$ 55.630,62')
  await ate(11.0)

  // [05] A virada (voz 8,1 s) — rola até o comparativo · "vinte mil reais" (1,7): a linha "Custódia B3", até o fim.
  cena('05-virada')
  await limpar()
  await tabelaNoPe(1200)
  await ate(1.5)
  await destacar(linhaComp(/Custódia B3/)); await irPara(linhaComp(/Custódia B3/), 500)
  await ate(8.6)

  // [06] O percentual (voz 10,7 s) — troca para o CDB, 50 mil e 12 meses · "noventa por cento" (3,7): o percentual,
  //      Calcular · "perde para o Tesouro Selic" (5,5): "Montante Líquido" com o rótulo do Tesouro, até o fim.
  cena('06-percentual')
  await ir(CDB)
  await digitar(valor, '5000000', 300)
  await digitar(prazo, '12', 250)
  await ate(3.5)
  await digitar(percentual, '90', 300)
  await calcularAgora(300)
  await verResultado('R$ 55.067,56', 260, 500)
  await ate(5.4)
  await apontar(/Montante Líquido/)
  await rotular('Tesouro Selic: R$ 55.591,87')
  await ate(11.2)

  // [07] A garantia (voz 11,7 s) — troca para o Tesouro e rola ao comparativo · "garantido" (2,8): "Quem garante" ·
  //      "liquidez diária" (11,0): "Liquidez".
  cena('07-garantia')
  await ir(TESOURO)
  await tabelaNoPe(1000)
  await ate(2.6)
  await destacar(linhaComp(/Quem garante/)); await irPara(linhaComp(/Quem garante/), 500)
  await ate(10.8)
  await destacar(linhaComp(/Liquidez/)); await irPara(linhaComp(/Liquidez/), 400)
  await ate(12.2)
  await limpar()

  // [08] Fechamento (voz 8,2 s) — volta ao topo e ao H1 · "simule os dois" (2,0): o valor · "na descrição" (7,9).
  cena('08-fechamento')
  await rolarAte(0, 1600)
  await irPara(page.locator('h1').first(), 400)
  await ate(2.0)
  await irPara(valor, 600)
  await ate(8.7)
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
