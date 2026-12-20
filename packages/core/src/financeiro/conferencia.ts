/**
 * Passos dos juros compostos para "Confira este cálculo na sua calculadora" (F107), usados por
 * juros compostos, poupança, CDB e Tesouro.
 */

import type { PassoConferencia } from '../types'
import { arredondar, conta, formatarBRL, passo } from '../utils'

export interface PassosMontanteParams {
  capital: number
  aporte: number
  /** 1 + a taxa do período em que ela foi dada (mês, ano ou dia). */
  fator: number
  /** Prazo contado nesse mesmo período (24 meses, 2 anos, 720 dias). */
  expoente: number
  /** Taxa de cada mês, só usada com aportes mensais. */
  taxaMensal: number
  /** Como achar a taxa do mês, quando ela foi dada por ano ou por dia. */
  expoenteDoMes?: number
  montante: number
}

/** Montante com ou sem aportes mensais (aporte no fim de cada mês). */
export function passosMontante(p: PassosMontanteParams): PassoConferencia[] {
  const passos: PassoConferencia[] = []
  const doCapital = conta(p.fator, '^', p.expoente, '×', p.capital)
  if (p.aporte <= 0) {
    return [
      passo(
        'Valor no fim do prazo',
        `Eleve o fator ao prazo e multiplique pelo valor inicial: ${formatarBRL(p.montante)}.`,
        doCapital,
      ),
    ]
  }
  if (p.capital > 0) {
    passos.push(
      passo(
        'O valor inicial no fim do prazo',
        `Eleve o fator ao prazo e multiplique pelo valor inicial: ${formatarBRL(arredondar(doCapital.valor))}.`,
        doCapital,
      ),
    )
  }
  let taxaMensal = p.taxaMensal
  if (p.expoenteDoMes !== undefined) {
    const doMes = conta(p.fator, '^', p.expoenteDoMes, '−', 1)
    taxaMensal = doMes.valor
    passos.push(
      passo(
        'Taxa de cada mês',
        'Os aportes são mensais, então é preciso a taxa de um mês, em decimal.',
        doMes,
      ),
    )
  }
  const crescimento = conta(p.fator, '^', p.expoente, '−', 1)
  const dosAportes = conta(crescimento.valor, '÷', taxaMensal, '×', p.aporte)
  passos.push(
    passo(
      'Os aportes no fim do prazo',
      `Cada aporte rende desde o mês em que entra. Esta conta soma todos de uma vez: ${formatarBRL(arredondar(dosAportes.valor))}.`,
      crescimento,
      dosAportes,
    ),
  )
  if (p.capital > 0) {
    passos.push(
      passo(
        'Valor no fim do prazo',
        `Some os dois, sem arredondar antes: ${formatarBRL(p.montante)}.`,
        conta(dosAportes.valor, '+', doCapital.valor),
      ),
    )
  }
  return passos
}

/** O que foi juro: o montante menos tudo o que a pessoa pôs. */
export function passoJuros(
  titulo: string,
  capital: number,
  aporte: number,
  meses: number,
  montante: number,
  juros: number,
): PassoConferencia {
  const posto = capital > 0 ? conta(aporte, '×', meses, '+', capital) : conta(aporte, '×', meses)
  return passo(
    titulo,
    `O valor final menos ${aporte > 0 ? 'tudo o que você pôs' : 'o valor inicial'}: ${formatarBRL(juros)}.`,
    ...(aporte > 0
      ? [posto, conta(montante, '−', arredondar(posto.valor))]
      : [conta(montante, '−', capital)]),
  )
}
