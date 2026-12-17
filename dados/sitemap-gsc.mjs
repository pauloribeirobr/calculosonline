#!/usr/bin/env node
// Reenvia o sitemap ao Google Search Console depois do deploy (17/12/2026; Paulo: "Avise tbm o Google Search Console").
// O IndexNow (apps/web/scripts/indexnow.mjs) só chega ao Bing e ao Yandex; para o Google, o sinal é o sitemap reenviado
// com o <lastmod> das páginas que mudaram (a `dataAtualizacao` de cada calculadora e post). "Solicitar indexação" de uma
// URL não existe na API para páginas comuns: segue manual, no painel (Inspeção de URL).
//
// Uso:
//   node dados/sitemap-gsc.mjs            → reenvia https://calculosonline.com.br/sitemap.xml e mostra o estado
//   node dados/sitemap-gsc.mjs --listar   → só lê: os sitemaps da propriedade, último envio, última leitura e erros
//
// O reenvio pede o escopo `webmasters` (escrita), que só o token próprio deste projeto tem: rodar `node dados/autorizar.mjs`
// uma vez. Com o token do Recibo Fácil (só leitura), o --listar funciona e o reenvio volta 403 com a instrução.
// Rodar só depois do deploy conferido em produção, como o IndexNow.
import { argumentos, exigir, SITE } from './lib/config.mjs'
import { google } from './lib/google.mjs'
import { markdown } from './lib/tabela.mjs'

const API = 'https://searchconsole.googleapis.com/webmasters/v3'
const args = argumentos()
const site = exigir('GSC_SITE')
const SITEMAP = `${SITE}/sitemap.xml`
const base = `${API}/sites/${encodeURIComponent(site)}/sitemaps`

const quando = (iso) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }) : '—'

async function listar() {
  const j = await google(base, { method: 'GET' })
  const linhas = (j.sitemap || []).map((s) => [
    s.path,
    quando(s.lastSubmitted),
    quando(s.lastDownloaded),
    s.isPending ? 'sim' : 'não',
    String((s.contents || []).reduce((t, c) => t + Number(c.submitted || 0), 0)),
    String(s.errors ?? 0),
    String(s.warnings ?? 0),
  ])
  console.log(
    markdown(['Sitemap', 'Último envio', 'Última leitura', 'Pendente', 'URLs', 'Erros', 'Avisos'], linhas),
  )
}

if (!args.listar) {
  try {
    // PUT sem corpo: a API devolve 204 vazio quando aceita.
    await google(`${base}/${encodeURIComponent(SITEMAP)}`, { method: 'PUT', lancar: true })
    console.log(`✓ Sitemap reenviado ao Search Console: ${SITEMAP} (${site})\n`)
  } catch (e) {
    const semEscopo = /^403/.test(e.message)
    console.error(
      `\n✗ O Search Console recusou o reenvio: ${e.message}` +
        (semEscopo
          ? '\n  O token em uso é só leitura. Rode `node dados/autorizar.mjs` uma vez (escopo webmasters) e tente de novo.'
          : '') +
        '\n',
    )
    process.exit(1)
  }
}
await listar()
