// Thumbnail da V4 (CDB ou Tesouro Selic), 01/12/2026, no molde da V3: fundo escuro, "CDB OU TESOURO SELIC?" em caixa
// alta e, à direita, os dois "Montante Líquido" de R$ 50 mil em 12 meses lado a lado (valores do motor, os mesmos da
// tela do vídeo), com o do CDB destacado; selo "DEPENDE DO VALOR". Sem rosto, sem nome de instituição.
// Rodar na pasta da V4: cd ~/Vídeos/calculosonline/calculosonline-v4 && node <repo>/docs/roteiros/ferramentas/v4/thumbnail-v4.cjs
// Saída: v4-thumbnail.png (1280 × 720).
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
  <div class="tag">R$ 50 MIL · 12 MESES</div>
  <h1>CDB<br>ou Tesouro<br><span class="destaque">Selic?</span></h1>
  <div class="cards">
    ${card('Tesouro Selic', 'Montante líquido', 'R$ 55.591,87', false)}
    ${card('CDB 100% do CDI', 'Montante líquido', 'R$ 55.630,62', true)}
  </div>
  <div class="selo">DEPENDE DO VALOR</div>
  <img class="logo" src="data:image/png;base64,${logo}">
</body></html>`
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  await p.setContent(html); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300)
  await p.screenshot({ path: 'v4-thumbnail.png' }); await b.close()
  console.log('v4-thumbnail.png')
})()
