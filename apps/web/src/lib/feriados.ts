/**
 * Páginas de feriados (F72): `/feriados` e `/feriados/[ano]`.
 *
 * **Por que existem.** Semrush de 21/09 (`MEMORY.md`, diário de 22/09, parte
 * 14): `feriados 2027` 22,2K buscas/mês com **KD 16**, `feriados` 74K/KD 25 e
 * `hoje é feriado` 110K/KD 29, com o líder do nicho em 5º, 10º e 22º. É dado
 * estruturado, que a calculadora de datas (F68) já precisava para os dias
 * úteis — o custo marginal é a página, não o dado.
 *
 * **Só os anos com busca.** 2026 é o ano corrente e 2027 é o alvo de KD 16.
 * Um ano a mais é uma página fina a mais com o mesmo template; quando a busca
 * de 2028 aparecer (fim de 2027), basta acrescentar aqui.
 */

import {
  formatarDataExtenso,
  type FacultativoDoDia,
  type RespostaDoDia,
} from '@calculosonline/core/tempo'

export const ANOS_FERIADOS = [2026, 2027] as const

export type AnoFeriados = (typeof ANOS_FERIADOS)[number]

export function ehAnoPublicado(ano: number): ano is AnoFeriados {
  return (ANOS_FERIADOS as readonly number[]).includes(ano)
}

export const FERIADOS_PATH = '/feriados'

export function pathDoAno(ano: number): string {
  return `${FERIADOS_PATH}/${ano}`
}

/**
 * Data da última revisão do conteúdo e das fontes. As leis e a portaria de
 * 2026 foram conferidas no texto oficial (Planalto e DOU) em 04/10/2026; em
 * 13/12/2026 o "O que esta lista não inclui" passou a linkar as capitais.
 */
export const FERIADOS_DATA_ATUALIZACAO = '2026-12-13'

/**
 * Feriados estaduais e municipais das 27 capitais (13/12/2026, possibilidade 1 do Raio-X de
 * 13/12). Uma página só, com uma seção por capital: 27 páginas de saída seriam conteúdo fino;
 * se a busca por cidade aparecer no GSC/BWT, abrem-se as páginas por capital depois.
 */
export const FERIADOS_CAPITAIS_PATH = `${FERIADOS_PATH}/capitais`

/** Revisão das fontes das capitais (ver `FERIADOS_CAPITAIS_CONFERIDOS_EM` no core). */
export const FERIADOS_CAPITAIS_ATUALIZACAO = '2026-12-17'

/**
 * Última mudança da página de entrada `/feriados` (lastmod e selo dela). Separada da revisão
 * das leis acima, que vale para as páginas de cada ano. 27/11/2026: passa a responder
 * "amanhã é feriado?" (o BWT da semana de 20/11 mostrou 1.036 impressões e 1 clique, com
 * "amanhã é feriado nacional", "feriado amanhã", "hoje é feriado?"). 13/12/2026: a resposta
 * do dia passa a vir no HTML do servidor (abaixo). 17/12/2026: a resposta diz também quando
 * hoje ou amanhã é ponto facultativo (vésperas de Natal e Ano-Novo, Carnaval).
 */
export const FERIADOS_ENTRADA_ATUALIZACAO = '2026-12-17'

/**
 * Título, descrição e H1 do `/feriados` com a resposta do dia (13/12/2026, proposta 1 do
 * Raio-X de 13/12). No BWT da semana de 11/12, "amanhã é feriado" e variações tiveram ~1.300
 * impressões em 6º–8º e nenhum clique: o robô recebia "Conferindo a data de hoje…", e os dois
 * primeiros (feriado.net, feriadosapi.com) põem a data de amanhã no título e a resposta no H1.
 *
 * **Cada texto leva a data a que se refere.** A página é refeita de hora em hora, e uma cópia
 * em cache pode ter algumas horas; com a data escrita, ela fica desatualizada, mas não errada.
 */
// Sem o " | Calculos Online" do template, que soma 18: 60 + 18 = 78, o teto do `seo-limites.spec.ts`.
// Em 31/12, "Sim: Confraternização Universal" daria 80 caracteres; cai para "Sim, Feriado Nacional".
const TITULO_MAX = 60

function dataCurta(iso: string): string {
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

function diaMes(iso: string): string {
  return dataCurta(iso).slice(0, 5)
}

function quando(diasAte: number): string {
  return diasAte === 1 ? 'amanhã' : `daqui a ${diasAte} dias`
}

/**
 * "ponto facultativo a partir das 13h": com o horário da portaria quando é meio expediente
 * (17/12/2026). Usado no H1, na descrição e no quadro do topo.
 */
export function textoFacultativo(f: FacultativoDoDia): string {
  return f.observacao ? `ponto facultativo ${f.observacao}` : 'ponto facultativo'
}

export function tituloDoDia(r: RespostaDoDia): string {
  if (r.feriadoHoje && !r.feriadoAmanha) {
    const t = `Hoje é Feriado? (${dataCurta(r.hoje)}) Sim: ${r.feriadoHoje.nome}`
    return t.length <= TITULO_MAX
      ? t
      : `Hoje é Feriado? (${dataCurta(r.hoje)}) Sim, Feriado Nacional`
  }
  const base = `Amanhã é Feriado? (${dataCurta(r.amanha)})`
  if (r.feriadoAmanha) {
    const t = `${base} Sim: ${r.feriadoAmanha.nome}`
    return t.length <= TITULO_MAX ? t : `${base} Sim, Feriado Nacional`
  }
  // 17/12/2026: em 23/12 e 30/12, "Não, Ponto Facultativo" (53 caracteres) em vez de "Não. Próximo: Natal".
  if (r.facultativoAmanha) return `${base} Não, Ponto Facultativo`
  const t = r.proximo
    ? `${base} Não. Próximo: ${r.proximo.feriado.nome}, ${diaMes(r.proximo.feriado.data)}`
    : ''
  return t && t.length <= TITULO_MAX ? t : `${base} Não é Feriado Nacional`
}

export function descricaoDoDia(r: RespostaDoDia): string {
  const partes: string[] = []
  if (r.feriadoHoje) {
    partes.push(
      `Sim: hoje, ${formatarDataExtenso(r.hoje)}, é ${r.feriadoHoje.nome}, feriado nacional.`,
    )
  } else if (r.facultativoHoje) {
    partes.push(
      `Hoje, ${formatarDataExtenso(r.hoje)}, não é feriado nacional: é ${textoFacultativo(r.facultativoHoje)} (${r.facultativoHoje.nome}) no serviço público federal.`,
    )
  }
  partes.push(
    r.feriadoAmanha
      ? `Amanhã, ${formatarDataExtenso(r.amanha)}, é feriado nacional: ${r.feriadoAmanha.nome}.`
      : r.facultativoAmanha
        ? `Amanhã, ${formatarDataExtenso(r.amanha)}, não é feriado nacional: é ${textoFacultativo(r.facultativoAmanha)} (${r.facultativoAmanha.nome}) no serviço público federal.`
        : `Amanhã, ${formatarDataExtenso(r.amanha)}, não é feriado nacional.`,
  )
  if (r.proximo && !r.feriadoAmanha) {
    partes.push(
      `O próximo é ${r.proximo.feriado.nome}, ${formatarDataExtenso(r.proximo.feriado.data)}, ${quando(r.proximo.diasAte)}.`,
    )
  }
  partes.push(`Calendário de ${ANOS_FERIADOS.join(' e ')}, com a lei de cada data.`)
  return partes.join(' ')
}

export function h1DoDia(r: RespostaDoDia): string {
  if (r.feriadoHoje && !r.feriadoAmanha) {
    return `Hoje é feriado? Sim: ${diaMes(r.hoje)} é ${r.feriadoHoje.nome}`
  }
  if (r.feriadoAmanha) {
    return `Amanhã é feriado? Sim: ${diaMes(r.amanha)} é ${r.feriadoAmanha.nome}`
  }
  return r.facultativoAmanha
    ? `Amanhã é feriado? Não: ${diaMes(r.amanha)} é ${textoFacultativo(r.facultativoAmanha)}`
    : `Amanhã é feriado? Não: ${diaMes(r.amanha)} não é feriado nacional`
}
