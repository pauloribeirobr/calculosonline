// Thumbnail da V6 (R$ 500 por mês), 19/12/2026: três barras na proporção real dos totais (5, 10 e 20 anos) e o selo
// "20 ANOS: R$ 360 MIL". Sem rosto, sem nome de instituição.
// Rodar na pasta da V6: node <repo>/docs/roteiros/ferramentas/v6/thumbnail-v6.cjs — saída: v6-thumbnail.png (1280 × 720).
const { chromium } = require('/home/paulo/projects/next/calculosonline/apps/web/node_modules/@playwright/test')
const fs = require('fs')

const WEB = '/home/paulo/projects/next/calculosonline/apps/web'
const ID = '/home/paulo/projects/next/calculosonline/docs/roteiros/identidade'
const b64 = (arq) => fs.readFileSync(arq).toString('base64')

;(async () => {
  const b = await chromium.launch()
  const inter = b64(`${WEB}/node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2`)
  const logo = b64(`${ID}/logo-horizontal-escuro.png`)
  const card = (titulo, linha, valor, destaque) => `
  <div class="card${destaque ? ' hl' : ''}">
    <div class="ct">${titulo}</div>
    ${linha ? `<div class="cl">${linha}</div>` : ''}
    <div class="cv">${valor}</div>
  </div>`
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face { font-family: Inter; src: url(data:font/woff2;base64,${inter}) format('woff2'); font-weight: 100 900; }
* { margin: 0; padding: 0; box-sizing: border-box; }
html, body { width: 1280px; height: 720px; overflow: hidden; }
body { font-family: Inter, sans-serif; position: relative;
  background: radial-gradient(circle at 80% 45%, rgba(59,130,246,.35) 0%, rgba(59,130,246,0) 45%), linear-gradient(135deg, #0B1220 0%, #0F1B33 100%); }
.tag { position: absolute; left: 62px; top: 58px; background: #10B981; color: #fff; font-weight: 800; font-size: 30px; letter-spacing: .02em;
  padding: 6px 18px; border-radius: 10px; }
h1 { position: absolute; left: 60px; top: 128px; font-weight: 900; font-size: 92px; line-height: 0.98; letter-spacing: -0.035em;
  color: #fff; text-transform: uppercase; }
h1 .destaque { color: #FACC15; }
.logo { position: absolute; left: 64px; bottom: 48px; height: 50px; }
.cards { position: absolute; right: 56px; top: 54px; width: 500px; display: flex; flex-direction: column; gap: 18px; transform: rotate(3deg); }
.card { background: #fff; border-radius: 16px; padding: 16px 28px; box-shadow: 0 30px 60px rgba(0,0,0,.5); border: 5px solid transparent; }
.card.hl { border-color: #F59E0B; background: #FFF8EB; }
.ct { font-weight: 800; font-size: 34px; color: #0F172A; }
.cl { font-weight: 600; font-size: 22px; color: #64748B; margin-top: 4px; }
.cv { font-weight: 900; font-size: 56px; color: #16A34A; letter-spacing: -0.02em; margin-top: 6px; }
.barras { position: absolute; right: 56px; bottom: 60px; display: flex; align-items: flex-end; gap: 30px; }
.b { width: 178px; text-align: center; }
.bv { color: #fff; font-weight: 900; font-size: 33px; letter-spacing: -0.02em; margin-bottom: 12px; white-space: nowrap; }
.bb { background: #3B82F6; border-radius: 14px 14px 0 0; }
.bb.hl { background: #FACC15; }
.bt { color: #CBD5E1; font-weight: 700; font-size: 30px; margin-top: 12px; }
.selo { position: absolute; left: 62px; bottom: 170px; background: #DC2626; color: #fff; font-weight: 900; font-size: 38px;
  padding: 8px 22px; border-radius: 12px; transform: rotate(-4deg); box-shadow: 0 10px 24px rgba(0,0,0,.45); }
</style></head><body>
  <div class="tag">GUARDANDO TODO MÊS</div>
  <h1>R$ 500<br><span class="destaque">por mês</span></h1>
  <div class="barras">
    ${[['5 anos', 38.3, 'R$ 38 mil'], ['10 anos', 100.1, 'R$ 100 mil'], ['20 anos', 360.6, 'R$ 360 mil']].map(([t, v, r], i) => `
    <div class="b"><div class="bv">${r}</div><div class="bb${i === 2 ? ' hl' : ''}" style="height:${Math.round((v / 360.6) * 390)}px"></div><div class="bt">${t}</div></div>`).join('')}
  </div>
  <div class="selo">20 ANOS: R$ 360 MIL</div>
  <img class="logo" src="data:image/png;base64,${logo}">
</body></html>`
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300)
  await p.screenshot({ path: 'v6-thumbnail.png' }); await b.close()
  console.log('v6-thumbnail.png')
})()
