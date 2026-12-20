/**
 * Passos da renda fixa tributada para "Confira este cálculo na sua calculadora" (F107), usados
 * por CDB, Tesouro Direto e Tesouro Reserva.
 */

import type { PassoConferencia } from '../types'
import { arredondar, conta, contaSoma, formatarBRL, numeroBR, passo, porcento } from '../utils'

export interface PassosResgateParams {
  valor: number
  /** 1 + a taxa do ano. */
  fatorAno: number
  prazo: number
  /** 12, com o prazo em meses; 365, com o prazo em dias. */
  porAno: 12 | 365
  montanteBruto: number
  rendimentoBruto: number
  iof?: number
  aliquotaIOF?: number
  ir: number
  aliquotaIR: number
  custodia?: number
  baseCustodia?: number
  taxaCustodia?: number
  montanteLiquido: number
}

/** Do fator do ano ao líquido: rendimento, IOF, IR e custódia. */
export function passosResgate(p: PassosResgateParams): PassoConferencia[] {
  const { valor, iof = 0, custodia = 0, baseCustodia = 0, taxaCustodia = 0 } = p
  const anos = p.prazo / p.porAno
  const rendimentoLiquido = arredondar(p.montanteLiquido - valor)
  const descontos = [iof, p.ir, custodia].filter((v) => v > 0)
  const baseIR = conta(p.rendimentoBruto, '−', iof)
  const passos: PassoConferencia[] = [
    passo(
      'Valor bruto',
      `O fator do ano elevado ao prazo em anos (${p.prazo} ÷ ${p.porAno}), vezes o valor aplicado: ${formatarBRL(p.montanteBruto)}.`,
      conta(p.fatorAno, '^', anos, '×', valor),
    ),
    passo(
      'Rendimento',
      `O valor bruto menos o aplicado: ${formatarBRL(p.rendimentoBruto)}.`,
      conta(p.montanteBruto, '−', valor),
    ),
  ]
  if (iof > 0) {
    passos.push(
      passo(
        'IOF',
        `Resgate com menos de 30 dias paga ${porcento(p.aliquotaIOF ?? 0)} do rendimento: ${formatarBRL(iof)}.`,
        conta(p.rendimentoBruto, '×', p.aliquotaIOF ?? 0),
      ),
    )
  }
  if (p.ir > 0) {
    passos.push(
      passo(
        'Imposto de renda',
        `${porcento(p.aliquotaIR)} ${iof > 0 ? 'do rendimento que sobra depois do IOF' : 'só do rendimento'}: ${formatarBRL(p.ir)}.`,
        ...(iof > 0 ? [baseIR] : []),
        conta(iof > 0 ? baseIR.valor : p.rendimentoBruto, '×', p.aliquotaIR),
      ),
    )
  }
  if (custodia > 0) {
    const excedente = conta(valor, '−', valor - baseCustodia)
    passos.push(
      passo(
        'Custódia da B3',
        `${porcento(taxaCustodia)} por ano${baseCustodia < valor ? `, só do que passa de ${formatarBRL(valor - baseCustodia)}` : ''}: ${formatarBRL(custodia)}.`,
        ...(baseCustodia < valor ? [excedente] : []),
        conta(baseCustodia, '×', taxaCustodia, '×', p.prazo, '÷', p.porAno),
      ),
    )
  }
  if (descontos.length > 0) {
    passos.push(
      passo(
        'Valor líquido',
        `O valor bruto menos os descontos: ${formatarBRL(p.montanteLiquido)}.`,
        contaSoma([p.montanteBruto, ...descontos.map((v) => -v)]),
      ),
    )
  }
  passos.push(
    passo(
      'Quanto rendeu',
      `O que sobrou a mais, dividido pelo valor aplicado e vezes 100: ${numeroBR(arredondar((p.montanteLiquido / valor - 1) * 100))}%.`,
      contaSoma([p.montanteLiquido, -valor]),
      conta(rendimentoLiquido, '÷', valor, '×', 100),
    ),
  )
  return passos
}

/** Fator do ano de uma taxa prefixada ou da Selic. */
export function passoFatorAno(taxaAnual: number, nome: string): PassoConferencia {
  return passo(
    'Fator do ano',
    `${nome} (${porcento(taxaAnual, 6)}) dividida por 100, mais 1.`,
    conta(taxaAnual * 100, '÷', 100, '+', 1),
  )
}

/** IPCA e taxa real se multiplicam; não é só somar. */
export function passoFatorIPCA(ipca: number, taxaReal: number): PassoConferencia {
  return passo(
    'Fator do ano',
    `O IPCA de ${porcento(ipca)} e a taxa de ${porcento(taxaReal, 6)} se multiplicam, cada um com 1 somado.`,
    conta(1 + ipca, '×', 1 + taxaReal),
  )
}
