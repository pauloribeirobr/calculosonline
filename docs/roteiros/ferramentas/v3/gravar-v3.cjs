// Gravação da tela da V3 (férias e 13º juntos) em PRODUÇÃO, seguindo docs/roteiros/v3-ferias-e-13.md (texto aprovado
// em 30/11/2026). A partir do gravar-v2.cjs. Voz antes da tela: cada ação cai no instante em que a fala a cita (tempos das
// palavras tirados de ~/Vídeos/calculosonline/calculosonline-v3/voz/resposta-completa.json, já somados ao atraso da voz: 0,3 s depois
// do corte; no gancho, 0,1 s), e a montagem usa a tela em velocidade normal.
//
// Rodar na pasta do vídeo: cd ~/Vídeos/calculosonline/calculosonline-v3 && node <repo>/docs/roteiros/ferramentas/v3/gravar-v3.cjs
// Saídas: frames/, quadros.json e marcas.json.
//
// Nada fica em produção além do que um visitante anônimo deixa: GA4, Clarity, AdSense e Vercel Analytics bloqueados; nada
// salvo; o valor do resultado não é clicado (copiaria, F70); o WhatsApp não é aberto. Nenhuma lista nativa é aberta (o
// mês de admissão e o adiantamento ficam no padrão). O destaque das linhas (caixa âmbar) é desenhado por cima da página,
// só no vídeo.
const { chromium } = require('/home/paulo/projects/next/calculosonline/apps/web/node_modules/@playwright/test')
const fs = require('fs')

const BASE = 'https://calculosonline.com.br'
const URL = `${BASE}/calculadora/ferias-e-decimo-terceiro`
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
  const lista = page.locator('#detalhamento-lista')
  const linha = (re) => lista.locator('li').filter({ hasText: re }).first()
  const salario = page.locator('#salarioBruto')
  const admissao = page.locator('#mesAdmissao')
  const abono = page.locator('#diasAbono')
  // o "+10" do abono tem title "Adicionar 10"; o das faltas, "Adicionar 10 dias"
  const abono10 = abono.locator('xpath=ancestor::div[.//button[@title="Adicionar 10"]][1]').locator('button[title="Adicionar 10"]')
  const calcular = page.getByRole('button', { name: /Calcular Férias \+ 13/ })
  const aviso = page.getByText(/NÃO inclui o salário do mês/).first()
  const confere = async (esperado) => {
    const txt = await lista.innerText()
    if (!txt.includes(esperado)) throw new Error(`resultado sem "${esperado}" — tomada descartada`)
  }
  const verResultado = async (esperado, folga = 200, ms = 800) => {
    await lista.waitFor()
    await espera(250)
    await confere(esperado)
    await rolarPara(lista, folga, ms)
  }
  const apontar = async (re, ms = 400) => { await destacar(linha(re)); await irPara(linha(re), ms, 260) }

  await page.goto(URL, { waitUntil: 'load' })
  await page.locator('h1').first().waitFor()
  const quando = page.getByRole('heading', { name: 'Quando cada dinheiro cai' })
  await quando.waitFor({ state: 'attached', timeout: 15000 })
  await espera(1500)
  await page.mouse.move(cur.x, cur.y)
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
  await espera(300)

  // [01] Gancho (voz 8,2 s, entra em 0,1 s) — H1 · "o salário do mês vem menor" (5,1–6,7): o cursor desce até o salário.
  cena('01-gancho')
  await irPara(page.locator('h1').first(), 1800)
  await ate(5.0)
  await irPara(salario, 1200)
  await ate(8.8)

  // [02] Os três pagamentos (voz 13,2 s) — a tabela "Quando cada dinheiro cai": "O recibo de férias" (0,5) · "A primeira
  //      parcela" (4,4) · "sem desconto" (8,8): "Nenhum" · "E a segunda" (10,0) · "com os descontos" (12,5): a coluna.
  cena('02-pagamentos')
  const tabela = quando.locator('xpath=following::table[1]')
  const lin = (i) => tabela.locator('tbody tr').nth(i)
  await rolarPara(quando, 200, 1000)
  await destacar(lin(0)); await irPara(lin(0).locator('td').nth(0), 400)
  await ate(4.4)
  await destacar(lin(1)); await irPara(lin(1).locator('td').nth(0), 500)
  await ate(8.7)
  await destacar(lin(1).locator('td').nth(2)); await irPara(lin(1).locator('td').nth(2), 400)
  await ate(10.0)
  await destacar(lin(2)); await irPara(lin(2).locator('td').nth(0), 500)
  await ate(12.4)
  await destacar(lin(2).locator('td').nth(2)); await irPara(lin(2).locator('td').nth(2), 400)
  await ate(13.9)
  await limpar()

  // [03] Preencher (voz 10,6 s) — "o salário" (2,5) · "o mês em que entrou" (3,3) · "dias de férias vendidos" (5,3–6,6) ·
  //      "Três mil reais" (8,0–9,1): digita · "trinta dias" (10,0): Calcular.
  cena('03-preencher')
  await rolarPara(salario, 200, 1300)
  await ate(2.4)
  await irPara(salario, 500)
  await ate(3.2)
  await irPara(admissao, 500)
  await ate(5.2)
  await irPara(abono, 500)
  await ate(7.9)
  await clicar(salario, 350); await page.keyboard.press('Control+A'); await page.keyboard.type('300000', { delay: 45 })
  await caber(calcular, 400)
  await ate(9.7)
  await clicar(calcular, 350)
  await ate(11.3)

  // [04] As férias (voz 7,8 s) — o resultado · "As férias" (0,3–0,9): "Férias (30 dias + 1/3)" · "o desconto da
  //      Previdência" (3,5–4,7): "INSS e IRRF sobre as férias" · "Esse é o recibo de férias" (6,3): o líquido.
  cena('04-ferias')
  await verResultado('R$ 6.382,80', 200, 600)
  await apontar(/Férias \(30 dias/)
  await ate(3.4)
  await apontar(/INSS e IRRF sobre as férias/)
  await ate(6.2)
  await apontar(/Recibo de férias, líquido/)
  await ate(8.5)

  // [05] O décimo terceiro (voz 8,0 s) — "No décimo terceiro" (0,5): "13º proporcional" · "a primeira parcela" (1,7):
  //      a 1ª · "Os descontos" (4,1): "INSS e IRRF sobre o 13º" · "na segunda" (7,6): a 2ª.
  cena('05-decimo')
  await caber(linha(/Total líquido/), 400)
  await apontar(/13º proporcional/)
  await ate(1.6)
  await apontar(/1ª parcela do 13º/)
  await ate(4.0)
  await apontar(/INSS e IRRF sobre o 13º/)
  await ate(7.5)
  await apontar(/2ª parcela do 13º/)
  await ate(8.7)

  // [06] O total (voz 8,1 s) — "este é o total" (1,6–2,2): "Total líquido (férias + 13º)", até o fim.
  cena('06-total')
  await ate(1.4)
  await apontar(/Total líquido/)
  await ate(8.8)

  // [07] O salário do mês (voz 10,9 s) — "Mas atenção" (0,3–1,2): sobe até o aviso âmbar e destaca, até o fim.
  cena('07-salario-mes')
  await limpar()
  await rolarPara(aviso, 260, 600)
  await destacar(aviso); await irPara(aviso, 500, -200)
  await ate(11.6)
  await limpar()

  // [08] Vender dez dias (voz 11,0 s) — "vender dez dias" (0,9–1,9): o "+10" do abono, Calcular · "O valor vendido"
  //      (3,1–4,1): "Férias (20 dias + 1/3 e 10 vendidos)" · "o total sobe" (7,8–8,9): o total.
  cena('08-vender')
  await rolarPara(abono, 300, 700)
  await clicar(abono10, 400)
  if ((await abono.inputValue()) !== '10') throw new Error('abono não ficou em 10 — tomada descartada')
  await caber(calcular, 300)
  await clicar(calcular, 350)
  await verResultado('R$ 6.535,71', 200, 600)
  await apontar(/Férias \(20 dias/)
  await ate(7.7)
  await caber(linha(/Total líquido/), 300)
  await apontar(/Total líquido/)
  await ate(11.7)
  await limpar()

  // [09] Compartilhar (voz 3,7 s) — "O botão do WhatsApp" (0,5–1,4): o botão, sem clicar.
  cena('09-compartilhar')
  const wa = page.getByRole('link', { name: /Compartilhar via WhatsApp/ })
  await rolarPara(wa, 520, 600)
  await destacar(wa); await irPara(wa, 400)
  await ate(4.4)
  await limpar()

  // [10] Fechamento (voz 7,2 s) — volta ao topo e ao H1 · "faça a sua conta aqui" (2,5–3,7): o salário · "O link está na
  //      descrição" (6,0).
  cena('10-fechamento')
  await rolarAte(0, 1800)
  await irPara(page.locator('h1').first(), 500)
  await ate(2.5)
  await irPara(salario, 600)
  await ate(8.2)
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
