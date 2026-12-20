/**
 * Refaz o "Confira este cálculo na sua calculadora" como a pessoa faria: só com o que está
 * escrito na tela (F107). Usado pelo `conferencia.test.ts`.
 */

import type { ResultadoCalculo } from '../../types'

const ler = (t: string) =>
  Number(t.replace('−', '-').replace('…', '').replace(/\./g, '').replace(',', '.'))

const arredondarEm = (v: number, casas: number) =>
  Number((Math.round(Number((v * 10 ** casas).toPrecision(12))) / 10 ** casas).toFixed(casas))

/** O número que o texto promete no fim: ": R$ 92,31.", ": 22,86.", ": 70%.". */
function prometido(texto: string): { valor: number; casas: number } | null {
  const achado = /: (?:R\$\s)?(−?[\d.]+(?:,\d+)?)%?\.$/.exec(texto)?.[1]
  if (!achado) return null
  return { valor: ler(achado), casas: Math.max(2, achado.split(',')[1]?.length ?? 0) }
}

/** Devolve os problemas encontrados; lista vazia = tudo fecha. */
export function refazerContas(r: ResultadoCalculo): string[] {
  const problemas: string[] = []
  const valores: number[] = []
  let visor: number | null = null
  for (const passo of r.conferencia ?? []) {
    for (const linha of passo.contas ?? []) {
      const [expressao = '', mostrado = ''] = linha.split(' = ')
      const [primeiro = '', ...resto] = expressao.split(' ')
      let feito = ler(primeiro)
      if (primeiro.includes('…')) {
        // Reticências no começo: a pessoa continua do que está no visor.
        if (visor === null || Math.abs(visor - feito) > 1.1e-6 + Math.abs(feito) * 1e-8)
          problemas.push(`"${primeiro}" não é o resultado da conta de cima: ${linha}`)
        else feito = visor
      }
      valores.push(feito)
      let jaSomou = false
      for (let i = 0; i < resto.length; i += 2) {
        const operador = resto[i]!
        const texto = resto[i + 1] ?? ''
        const n = ler(texto)
        valores.push(n)
        if (texto.includes('…') || !Number.isFinite(n))
          problemas.push(`"${texto}" não dá para digitar: ${linha}`)
        if (operador === '^' && i > 0) problemas.push(`potência fora do começo: ${linha}`)
        if ('×÷'.includes(operador) && jaSomou)
          problemas.push(`calculadora de mesa e celular divergem: ${linha}`)
        if (operador === '+') feito += n
        else if (operador === '−') feito -= n
        else if (operador === '×') feito *= n
        else if (operador === '÷') feito /= n
        else if (operador === '^') feito **= n
        else problemas.push(`operador "${operador}": ${linha}`)
        if ('+−'.includes(operador)) jaSomou = true
      }
      if (!(Math.abs(feito - ler(mostrado)) <= 1.1e-6 + Math.abs(feito) * 1e-8))
        problemas.push(`dá ${feito}: ${linha}`)
      visor = feito
      valores.push(feito)
    }
    const alvo = prometido(passo.texto)
    if (alvo) valores.push(alvo.valor)
    if (alvo && passo.contas && visor !== null && arredondarEm(visor, alvo.casas) !== alvo.valor)
      problemas.push(`a conta dá ${visor}, e o texto diz ${alvo.valor}: ${passo.texto}`)
  }
  const naTela = Math.abs(r.resultado)
  const textos = (r.conferencia ?? []).map((p) => p.texto).join(' ')
  const escrito = naTela.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  if (
    naTela > 0 &&
    r.conferencia &&
    !valores.some((v) => Math.abs(arredondarEm(Math.abs(v), 2) - naTela) < 0.001) &&
    !textos.includes(escrito)
  )
    problemas.push(`o resultado da tela, ${r.resultado}, não aparece em nenhum passo`)
  return problemas
}
