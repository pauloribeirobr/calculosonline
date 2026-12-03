// Thumbnail da V5 (R$ 10 mil na poupança), 03/12/2026, no molde da V4: os dois resultados do vídeo lado a lado e o selo
// "+ R$ 298 EM 1 ANO". Sem rosto, sem nome de instituição.
// Rodar na pasta da V5: node <repo>/docs/roteiros/ferramentas/v5/thumbnail-v5.cjs — saída: v5-thumbnail.png (1280 × 720).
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
    <div class="cl">${linha}</div>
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
.cards { position: absolute; right: 56px; top: 110px; width: 500px; display: flex; flex-direction: column; gap: 26px; transform: rotate(3deg); }
.card { background: #fff; border-radius: 16px; padding: 22px 28px; box-shadow: 0 30px 60px rgba(0,0,0,.5); border: 5px solid transparent; }
.card.hl { border-color: #F59E0B; background: #FFF8EB; }
.ct { font-weight: 800; font-size: 34px; color: #0F172A; }
.cl { font-weight: 600; font-size: 22px; color: #64748B; margin-top: 4px; }
.cv { font-weight: 900; font-size: 56px; color: #16A34A; letter-spacing: -0.02em; margin-top: 6px; }
.selo { position: absolute; right: 60px; bottom: 56px; background: #DC2626; color: #fff; font-weight: 900; font-size: 38px;
  padding: 8px 22px; border-radius: 12px; transform: rotate(-4deg); box-shadow: 0 10px 24px rgba(0,0,0,.45); }
</style></head><body>
  <div class="tag">12 MESES, JÁ SEM IMPOSTO</div>
  <h1>R$ 10 mil<br>na<br><span class="destaque">poupança</span></h1>
  <div class="cards">
    ${card('Poupança', 'Você fica com', 'R$ 10.836,11', false)}
    ${card('Tesouro Selic', 'Você fica com', 'R$ 11.134,37', true)}
  </div>
  <div class="selo">+ R$ 298 EM 1 ANO</div>
  <img class="logo" src="data:image/png;base64,${logo}">
</body></html>`
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300)
  await p.screenshot({ path: 'v5-thumbnail.png' }); await b.close()
  console.log('v5-thumbnail.png')
})()
