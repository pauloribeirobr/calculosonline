// DataForSEO (conta do Paulo, 19/12/2026): SERP de celular, volume de palavras e backlinks, pagos por uso.
// Este arquivo é igual no Recibo Fácil, no Calculos Online e no One and Done Docs: mudou num, copiar para os outros.
// Credenciais: DATAFORSEO_LOGIN e DATAFORSEO_SENHA, só em ~/.config/recibofacil/dados.env (os outros leem de lá).
// A senha é a da API (https://app.dataforseo.com/api-access), e não a de entrar no site.
import { exigir, falhar } from './config.mjs'

const REAL = 'https://api.dataforseo.com/v3'
const TESTE = 'https://sandbox.dataforseo.com/v3' // dados de mentira, sem custo

/** Chama a API. `corpo` (lista de tarefas) = POST, que pode gastar saldo; sem corpo = GET. Devolve { custo, tarefas }. */
export async function dataforseo(caminho, corpo, { teste = false } = {}) {
  const acesso = Buffer.from(`${exigir('DATAFORSEO_LOGIN')}:${exigir('DATAFORSEO_SENHA')}`).toString('base64')
  const r = await fetch(`${teste ? TESTE : REAL}/${caminho}`, {
    method: corpo ? 'POST' : 'GET',
    headers: { Authorization: `Basic ${acesso}`, 'Content-Type': 'application/json' },
    body: corpo ? JSON.stringify(corpo) : undefined,
  })
  const j = await r.json().catch(() => null)
  if (r.status === 401) falhar('DataForSEO recusou o acesso (401): conferir o login e a senha DA API em app.dataforseo.com/api-access.')
  if (!r.ok || !j || j.status_code !== 20000) falhar(`DataForSEO ${r.status}: ${j?.status_code ?? ''} ${j?.status_message ?? 'resposta sem JSON'}`)
  return { custo: j.cost ?? 0, tarefas: j.tasks ?? [] }
}

/** Saldo da conta em US$ (consulta sem custo). */
export async function saldo() {
  const { tarefas } = await dataforseo('appendix/user_data')
  return tarefas[0]?.result?.[0]?.money?.balance ?? null
}
