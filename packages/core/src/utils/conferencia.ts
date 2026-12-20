/**
 * Contas do passo a passo "Confira este cálculo na sua calculadora" (F107).
 *
 * Três regras, para a conta fechar em qualquer calculadora (o `conferencia.test.ts` refaz cada
 * uma lendo o texto):
 *  - **a mesma conta dá o mesmo resultado nos dois tipos de calculadora**: a de mesa faz na
 *    ordem em que se digita, a do celular faz primeiro a potência, depois × e ÷. Na prática:
 *    nunca × ou ÷ depois de + ou −, e potência só no começo. `(2902,84 − 1621) × 0,09` vira
 *    duas contas; `3000 × 0,15 − 394,16` pode numa só;
 *  - **nada de arredondar no meio**, a não ser onde o próprio motor arredonda, e aí o texto
 *    diz. Arredondar cada faixa do INSS antes de somar dá 1 centavo a mais (121,58 + 115,37 +
 *    174,17 + 576,98 = 988,10, e o teto é R$ 988,09);
 *  - **texto que termina em ": R$ 92,31." traz o resultado da última conta**, arredondado.
 */

import type { PassoConferencia } from '../types'

/** Tira o erro binário (0,6499999999999999 → 0,65), como em `arredondar`. */
export function semErroBinario(valor: number): number {
  return Number(valor.toPrecision(12))
}

/** Sobrou algo depois da 6ª casa: o visor mostra mais do que o texto. */
function passaDeSeisCasas(v: number): boolean {
  return Math.abs(v - Math.round(v * 1e6) / 1e6) > 1e-9
}

/**
 * Número como aparece no visor: vírgula decimal, sem separador de milhar. Passou de 6 casas,
 * corta (não arredonda) e põe reticências: 92,307692…
 */
export function numeroDigitado(valor: number): string {
  const v = semErroBinario(valor)
  const sobra = passaDeSeisCasas(v)
  const mostrado = sobra ? Math.trunc(semErroBinario(v * 1e6)) / 1e6 : Math.round(v * 1e6) / 1e6
  const texto = String(Math.abs(mostrado)).replace('.', ',')
  return `${v < 0 ? '−' : ''}${texto}${sobra ? '…' : ''}`
}

/**
 * Número no meio da conta, que a pessoa vai digitar: com reticências não daria. Os que passam
 * de 6 casas saem com 10 algarismos (0,5833333333), o bastante para os centavos fecharem.
 */
function numeroNoMeio(valor: number): string {
  const v = semErroBinario(valor)
  if (!passaDeSeisCasas(v)) return numeroDigitado(v)
  // Número grande precisa de mais algarismos, ou perde os centavos.
  const inteiros = String(Math.trunc(Math.abs(v))).length
  const curto = Math.abs(v).toPrecision(Math.max(10, inteiros + 5))
  const texto = (curto.includes('e') ? Math.abs(v).toFixed(15) : curto).replace(/0+$/, '')
  return `${v < 0 ? '−' : ''}${texto.replace('.', ',')}`
}

/**
 * O primeiro número da conta. Com reticências, é o que já está no visor: o resultado da conta
 * de cima, e a pessoa só continua. Por isso ele tem de ser o resultado imediatamente anterior.
 */
function primeiroNumero(valor: number): string {
  const v = semErroBinario(valor)
  return Number(v.toPrecision(9)) === v ? numeroNoMeio(v) : numeroDigitado(v)
}

export type OperadorConta = '+' | '−' | '×' | '÷' | '^'

const OPERACOES: Record<OperadorConta, (a: number, b: number) => number> = {
  '+': (a, b) => a + b,
  '−': (a, b) => a - b,
  '×': (a, b) => a * b,
  '÷': (a, b) => a / b,
  '^': (a, b) => Math.pow(a, b),
}

export interface ContaConferencia {
  texto: string
  valor: number
}

/**
 * Monta a conta e o resultado dela: `conta(60, '÷', 0.65)` → "60 ÷ 0,65 = 92,307692…".
 * O resultado sai da própria conta, e não do motor: se os dois divergirem, o teste acusa.
 */
export function conta(primeiro: number, ...resto: Array<OperadorConta | number>): ContaConferencia {
  let valor = primeiro
  let texto = primeiroNumero(primeiro)
  for (let i = 0; i < resto.length; i += 2) {
    const operador = resto[i] as OperadorConta
    const numero = resto[i + 1] as number
    valor = OPERACOES[operador](valor, numero)
    texto += ` ${operador} ${numeroNoMeio(numero)}`
  }
  valor = semErroBinario(valor)
  return { texto: `${texto} = ${numeroDigitado(valor)}`, valor }
}

/** Soma (ou subtração, com valores negativos) de uma lista: "50 + 8 − 2 = 56". */
export function contaSoma(valores: readonly number[]): ContaConferencia {
  const [primeiro = 0, ...outros] = valores
  return conta(
    primeiro,
    ...outros.flatMap((v) => (v < 0 ? (['−', -v] as const) : (['+', v] as const))),
  )
}

/** Um passo, com as contas já montadas por `conta`. */
export function passo(
  titulo: string,
  texto: string,
  ...contas: ContaConferencia[]
): PassoConferencia {
  return contas.length > 0
    ? { titulo, texto, contas: contas.map((c) => c.texto) }
    : { titulo, texto }
}

/**
 * O campo `conferencia` do resultado. Some quando não há conta a refazer (seguro-desemprego no
 * teto, aluguel todo coberto pela dedução) ou quando os números não cabem no visor.
 */
export function comConferencia(
  passos: PassoConferencia[],
  ...valores: number[]
): { conferencia?: PassoConferencia[] } {
  const cabe = valores.every((v) => Number.isFinite(v) && Math.abs(v) < 1e11)
  return cabe && passos.some((p) => p.contas) ? { conferencia: passos } : {}
}

/** 1234.5 → "1.234,5". */
export function numeroBR(valor: number, casas = 2): string {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: casas }).replace('-', '−')
}

/** 0,075 → "7,5%". */
export function porcento(decimal: number, casas = 2): string {
  return `${numeroBR(semErroBinario(decimal * 100), casas)}%`
}
