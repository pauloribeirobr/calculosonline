// Gravação da tela da V7 (pedir demissão, acordo ou ser demitido) em PRODUÇÃO, seguindo docs/roteiros/v7-demissao-acordo-ou-pedido.md
// (texto aprovado em 18/12/2026, voz aprovada em 19/12). A partir do gravar-v5.cjs. Voz antes da tela: cada ação cai no
// instante em que a fala a cita (tempos de voz/resposta-completa.json, já somados ao atraso da voz: 0,3 s; no gancho, 0,1 s).
//
// - Tela de 1280 × 720 com escala 1,5 (a V5 usou 1536 × 864): as linhas do acerto saem maiores no celular.
// - O gancho usa a tabela "O que muda conforme o motivo da saída", que é o mesmo exemplo do vídeo. O 1,3 s inicial é coberto
//   pelo clipe de IA na montagem.
// - O motivo é um <select> nativo: o menu aberto não sai no screencast. O toque é só desenhado (mousedown sintético) e a opção
//   entra com selectOption.
// - O detalhamento da Rescisão é aberto uma vez e continua aberto nos recálculos.
//
// Rodar na pasta do vídeo: cd ~/Vídeos/calculosonline/calculosonline-v7 && node <repo>/docs/roteiros/ferramentas/v7/gravar-v7.cjs
// Saídas: frames/, quadros.json e marcas.json.
//
// Nada fica em produção além do que um visitante anônimo deixa: GA4, Clarity, AdSense e Vercel Analytics bloqueados; nada
// salvo; nenhum valor é clicado (copiaria). Caixa âmbar, rótulo e painel são desenhados por cima, só no vídeo.
const { chromium } = require('/home/paulo/projects/next/calculosonline/apps/web/node_modules/@playwright/test')
const fs = require('fs')

const BASE = 'https://calculosonline.com.br'
const TRAB = '/calculadora-trabalhista-completa'
const SEGURO = '/calculadora/seguro-desemprego'
const BOTAO = { [TRAB]: 'Calcular tudo de uma vez', [SEGURO]: 'Calcular seguro-desemprego' }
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

  // Painel de comparação, por cima do cartão da direita (o 13º) inteiro, só no vídeo: o acerto de quem é demitido e o que
  // fica fora do acerto. Na 1ª tomada, um rótulo pequeno cortava o valor do 13º ao meio.
  const painel = (linhas) => page.evaluate((linhas) => {
    document.querySelectorAll('.__painel').forEach((e) => e.remove())
    const alvo = document.querySelectorAll('section[aria-label="Calculadora trabalhista completa"] li details')[1].closest('li').getBoundingClientRect()
    const d = document.createElement('div')
    d.className = '__painel'
    Object.assign(d.style, { position: 'absolute', left: (alvo.left + scrollX) + 'px', top: (alvo.top + scrollY) + 'px', width: alvo.width + 'px', minHeight: '236px',
      boxSizing: 'border-box', padding: '10px 26px 26px', borderRadius: '14px', background: '#1E293B', color: '#fff',
      boxShadow: '0 18px 40px rgba(15,23,42,.3)', zIndex: 2147483641, pointerEvents: 'none' })
    d.innerHTML = linhas.map(([a, b]) => `<div style="margin-top:16px;font:500 17px Inter,system-ui;color:#93C5FD">${a}</div><div style="margin-top:2px;font:800 27px Inter,system-ui">${b}</div>`).join('')
    document.body.appendChild(d)
  }, linhas)
  const semPainel = () => page.evaluate(() => document.querySelectorAll('.__painel').forEach((e) => e.remove()))

  const salario = page.locator('#salarioBruto')
  const admissao = page.locator('#dataAdmissao')
  const saida = page.locator('#dataSaida')
  const saldo = page.locator('#saldoFGTS')
  const motivo = page.locator('#motivoRescisao')
  const calcular = page.locator('form button[type=submit]')
  const rescisao = page.locator('section[aria-label="Calculadora trabalhista completa"] li').filter({ has: page.locator('details') }).first()
  const total = rescisao.locator('button[title="Copiar valor"]').first()
  const linha = (re) => rescisao.locator('details li').filter({ hasText: re }).first()
  const tabela = page.getByRole('heading', { name: 'O que muda conforme o motivo da saída' }).locator('xpath=following::table[1]')
  const linhaTab = (re) => tabela.locator('tbody tr').filter({ hasText: re }).first()
  const saltar = async (loc, folga = 90) => { await loc.evaluate((el, f) => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY - f, behavior: 'instant' }), folga) }
  const digitar = async (loc, texto, ms = 350) => { await clicar(loc, ms); await page.keyboard.press('Control+A'); await page.keyboard.type(texto, { delay: 12 }) }
  const ir = async (caminho) => {
    await limpar(); await semPainel()
    await page.evaluate((u) => window.next.router.push(u), caminho)
    await page.getByRole('button', { name: BOTAO[caminho] }).waitFor()
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  }
  const confere = async (esperado) => {
    const txt = await total.innerText()
    if (!txt.includes(esperado)) throw new Error(`Rescisão com "${txt}", esperado "${esperado}" — tomada descartada`)
  }
  // Volta ao motivo no fim da cena (a fala já acabou): a próxima abre com o campo na tela.
  const voltarAoMotivo = async () => { await limpar(); await semPainel(); await rolarPara(motivo, 170, 700) }
  const toqueDesenhado = () => page.evaluate(({ x, y }) => document.dispatchEvent(new MouseEvent('mousedown', { clientX: x, clientY: y })), cur)
  const trocarMotivo = async (valor) => {
    await irPara(motivo, 250); await toqueDesenhado()
    await motivo.selectOption(valor)
    await destacar(motivo)
  }
  // Calcular e chegar ao cartão da Rescisão, com o total e as linhas na tela.
  const calcularTudo = async (esperado, ms = 600) => {
    await limpar()
    await clicar(calcular, 250)
    await espera(120)
    await confere(esperado)
    await rolarPara(rescisao, 24, ms)
  }
  const apontar = async (loc, ms = 350, dx = 150) => { await destacar(loc); await irPara(loc, ms, dx) }
  const DEMITIDO = ['Se fosse demitido', 'R$ 19.977,38']
  const SAQUE = ['Saque do FGTS, à parte', 'até 80%: R$ 11.520,00']

  await page.goto(BASE + TRAB, { waitUntil: 'load' })
  await page.locator('h1').first().waitFor()
  await page.evaluate((u) => window.next.router.prefetch(u), SEGURO)
  await espera(2000)
  await saltar(tabela, 190)
  await espera(300)
  await page.mouse.move(cur.x, cur.y)
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 95, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 })
  await espera(300)

  // [01] Gancho (voz 8,9 s) — clipe de IA até 1,3 · tabela: "Neste exemplo" (4,0): linha da demissão · "onze mil" (6,4):
  //      linha do pedido, com o rótulo da diferença.
  cena('01-gancho')
  await ate(1.6)
  await irPara(linhaTab(/Demissão sem justa causa/), 600, 60)
  await ate(4.0)
  await destacar(linhaTab(/Demissão sem justa causa/))
  await ate(5.7)
  await destacar(linhaTab(/Pedido de demissão/)); await irPara(linhaTab(/Pedido de demissão/), 500, 330)
  await page.evaluate(() => { const hl = document.querySelector('.__hl').getBoundingClientRect(); const d = document.createElement('div'); d.className = '__hl'
    Object.assign(d.style, { position: 'absolute', right: (document.documentElement.clientWidth - hl.right) + 'px', top: (hl.bottom + scrollY + 46) + 'px', padding: '12px 20px', borderRadius: '10px', background: '#1E293B', color: '#fff', font: '700 24px Inter, system-ui, sans-serif', zIndex: 2147483641 })
    d.textContent = 'Diferença: R$ 11.154,17'; document.body.appendChild(d) })
  await ate(9.35)

  // [02] O exemplo (voz 7,1 s) — "três mil" (2,5) · "cinco anos" (3,8): as datas · saldo · "só o motivo" (6,1): o campo.
  cena('02-exemplo')
  await limpar()
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
  await irPara(page.locator('h1').first(), 350)
  await ate(0.7)
  await rolarPara(salario, 130, 600)
  await ate(1.7)
  await digitar(salario, '300000', 300)
  await ate(2.9)
  await digitar(admissao, '30092021', 250)
  await digitar(saida, '30092026', 250)
  await digitar(saldo, '1440000', 250)
  await ate(5.9)
  await rolarPara(motivo, 170, 500)
  await destacar(motivo); await irPara(motivo, 300)
  await ate(7.8)

  // [03] Demissão sem justa causa (voz 10,5 s) — calcular no "causa" (2,2) · "aviso" (3,7) · "multa" (4,8) · "quase vinte mil" (8,0).
  cena('03-sem-justa-causa')
  await ate(1.1)
  await calcularTudo('R$ 19.977,38', 500)
  await clicar(rescisao.locator('summary'), 250)
  await ate(3.6)
  await apontar(linha(/Aviso Prévio/), 250)
  await ate(4.8)
  await apontar(linha(/Multa FGTS/), 350)
  await ate(7.8)
  await apontar(total, 400, 150)
  await ate(10.95)
  await voltarAoMotivo()
  await ate(11.8)

  // [04] Acordo (voz 12,3 s) — motivo (0,3) e calcular · "a multa cai pela metade" (1,3) · "aviso" (3,1) · "acerto" (4,9) ·
  //      "sacar até oitenta" (7,7): o painel · "seguro-desemprego" (10,8).
  cena('04-acordo')
  await trocarMotivo('acordo_mutuo')
  await ate(0.6)
  await calcularTudo('R$ 13.764,04', 500)
  await apontar(linha(/Multa FGTS/), 200)
  await ate(3.1)
  await apontar(linha(/Aviso Prévio/), 350)
  await ate(4.9)
  await apontar(total, 350, 150)
  await painel([DEMITIDO])
  await ate(7.5)
  await painel([DEMITIDO, SAQUE])
  await ate(10.7)
  await painel([DEMITIDO, SAQUE, ['Seguro-desemprego', 'não tem']])
  await ate(12.8)
  await voltarAoMotivo()
  await ate(13.6)

  // [05] Pedido de demissão (voz 11,5 s) — "não tem multa, nem aviso" (1,5–4,0): as linhas que sobraram · "o acerto" (4,8): total ·
  //      "Fundo de Garantia" (7,5): o painel.
  cena('05-pedido')
  await trocarMotivo('pedido_demissao')
  await ate(0.75)
  await calcularTudo('R$ 8.823,21', 500)
  await destacar(linha(/Saldo de Salário/), linha(/13º Proporcional/)); await irPara(linha(/Férias do Período/), 350, 150)
  await ate(4.7)
  await apontar(total, 350, 150)
  await painel([DEMITIDO])
  await ate(7.4)
  await painel([DEMITIDO, ['Saque do FGTS', 'não, por esse motivo']])
  await ate(12.0)
  await voltarAoMotivo()
  await ate(12.8)

  // [06] Justa causa (voz 9,2 s) — total com o rótulo (1,9) · "o salário do mês" (6,3) · "as férias" (7,5).
  cena('06-justa-causa')
  await trocarMotivo('justa_causa')
  await ate(0.75)
  await calcularTudo('R$ 6.751,40', 500)
  await apontar(total, 250, 150)
  await painel([DEMITIDO])
  await ate(6.2)
  await semPainel()
  await apontar(linha(/Saldo de Salário/), 300)
  await ate(7.5)
  await apontar(linha(/Férias do Período/), 300)
  await ate(9.9)

  // [07] Seguro-desemprego (voz 10,8 s) — troca de página (0) · salário de 3 mil, 36 meses (5 anos de casa), calcular até o
  //      "Neste exemplo" (6,5) · "cinco parcelas" (8,0).
  cena('07-seguro-desemprego')
  await ir(SEGURO)
  const s1 = page.locator('#salario1'), meses = page.locator('#mesesTrabalhados')
  const regiao = page.getByRole('region', { name: 'Resultado do cálculo' })
  await irPara(page.locator('h1').first(), 400)
  await ate(0.9)
  await rolarPara(s1, 170, 500)
  await digitar(s1, '300000', 300)
  await ate(2.9)
  await rolarPara(meses, 200, 600)
  await digitar(meses, '36', 300)
  await ate(4.8)
  await clicar(calcular, 350)
  await regiao.waitFor()
  await espera(150)
  const tituloSeg = regiao.getByText(/5 parcelas, total de R\$\s10\.833,30/).first()
  await tituloSeg.waitFor()
  await rolarPara(tituloSeg, 150, 600)
  await ate(7.5)
  const parcelas = page.locator('#detalhamento-lista li').filter({ hasText: /Número de parcelas/ }).first()
  await destacar(parcelas, page.locator('#detalhamento-lista li').filter({ hasText: /Total do seguro/ }).first()); await irPara(parcelas, 350, 100)
  await ate(11.5)

  // [08] Fechamento (voz 6,7 s) — topo da página · "o seu salário" (1,5) · "as suas datas" (2,5) · o botão.
  cena('08-fechamento')
  await ir(TRAB)
  await irPara(page.locator('h1').first(), 350)
  await ate(1.3)
  await irPara(salario, 450)
  await ate(2.4)
  await irPara(admissao, 400)
  await ate(3.1)
  await irPara(saida, 400)
  await ate(7.5)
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
