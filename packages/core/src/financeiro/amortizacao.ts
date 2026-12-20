/**
 * Cálculo de amortização de empréstimo / financiamento.
 *
 * Sistemas suportados:
 *  - Price (parcela fixa): PMT = PV × i × (1+i)^n / ((1+i)^n − 1)
 *  - SAC (amortização constante): parcela decrescente, juros sobre saldo
 *
 * Suporta seguro mensal proporcional ao saldo devedor (MIP+DFI).
 * O CET (Custo Efetivo Total) é aproximado pela taxa média paga, anualizada.
 *
 * Base legal:
 *  - Resolução CMN 3.517/2007: obrigatoriedade de divulgação do CET
 *  - Circular BCB 2.905/1999
 */

import type { ErroValidacao, ItemDetalhamento, PassoConferencia, ResultadoOuErro } from '../types'
import { arredondar, comConferencia, conta, contaSoma, formatarBRL, hojeISO, passo } from '../utils'

export type SistemaAmortizacao = 'price' | 'sac'

export interface AmortizacaoParams {
  valorFinanciado: number
  /** Taxa nominal mensal de juros (decimal: 0.015 = 1,5% a.m.) */
  taxaMensalJuros: number
  prazoMeses: number
  sistema: SistemaAmortizacao
  /** Taxa de seguro (decimal) aplicada sobre o saldo devedor — opcional */
  taxaSeguroMensal?: number
}

export interface ParcelaAmortizacao {
  numero: number
  parcela: number
  amortizacao: number
  juros: number
  seguro: number
  saldoDevedor: number
}

export interface AmortizacaoResultado {
  primeiraParcela: number
  ultimaParcela: number
  totalPago: number
  totalJuros: number
  totalSeguro: number
  /** Custo Efetivo Total anual aproximado */
  cet: number
  tabela: ParcelaAmortizacao[]
}

export function calcularAmortizacao(
  params: AmortizacaoParams,
): ResultadoOuErro<AmortizacaoResultado> {
  const erros: ErroValidacao[] = []
  if (params.valorFinanciado <= 0 || !Number.isFinite(params.valorFinanciado)) {
    erros.push({
      campo: 'valorFinanciado',
      mensagem: 'Valor financiado deve ser maior que zero',
    })
  }
  if (params.taxaMensalJuros <= 0 || !Number.isFinite(params.taxaMensalJuros)) {
    erros.push({ campo: 'taxaMensalJuros', mensagem: 'Taxa deve ser maior que zero' })
  }
  if (params.prazoMeses <= 0 || !Number.isFinite(params.prazoMeses)) {
    erros.push({ campo: 'prazoMeses', mensagem: 'Prazo deve ser maior que zero' })
  }
  if ((params.taxaSeguroMensal ?? 0) < 0) {
    erros.push({ campo: 'taxaSeguroMensal', mensagem: 'Taxa de seguro inválida' })
  }
  if (erros.length > 0) return { sucesso: false, erros }

  const i = params.taxaMensalJuros
  const n = params.prazoMeses
  const PV = params.valorFinanciado
  const segTaxa = params.taxaSeguroMensal ?? 0
  const tabela: ParcelaAmortizacao[] = []

  let totalPago = 0
  let totalJuros = 0
  let totalSeguro = 0

  if (params.sistema === 'price') {
    const fator = Math.pow(1 + i, n)
    const pmt = arredondar((PV * i * fator) / (fator - 1))
    let saldo = PV

    for (let k = 1; k <= n; k++) {
      const juros = arredondar(saldo * i)
      // A última parcela quita o saldo que sobrou. Com a PMT arredondada, a
      // soma das amortizações escorregava alguns centavos (ou reais, em 360
      // meses) do valor financiado, e o `Math.max(0, …)` escondia o saldo
      // negativo: R$ 300 mil em 360 meses a 0,9% amortizavam R$ 300.011,72
      // (F86, visto na tabela de parcelas).
      const amortizacao = k === n ? saldo : arredondar(pmt - juros)
      const seguro = arredondar(saldo * segTaxa)
      saldo = arredondar(saldo - amortizacao)
      const parcela = arredondar(amortizacao + juros + seguro)

      tabela.push({
        numero: k,
        parcela,
        amortizacao,
        juros,
        seguro,
        saldoDevedor: saldo,
      })
      totalPago += parcela
      totalJuros += juros
      totalSeguro += seguro
    }
  } else {
    const amortizacaoFixa = arredondar(PV / n)
    let saldo = PV

    for (let k = 1; k <= n; k++) {
      const juros = arredondar(saldo * i)
      const seguro = arredondar(saldo * segTaxa)
      // Mesmo ajuste do Price: R$ 100 mil / 120 = R$ 833,33 por mês deixava
      // R$ 0,40 de dívida depois da última parcela.
      const amortizacao = k === n ? saldo : amortizacaoFixa
      const parcela = arredondar(amortizacao + juros + seguro)
      saldo = arredondar(saldo - amortizacao)

      tabela.push({
        numero: k,
        parcela,
        amortizacao,
        juros,
        seguro,
        saldoDevedor: saldo,
      })
      totalPago += parcela
      totalJuros += juros
      totalSeguro += seguro
    }
  }

  // CET anualizado (aproximação pela taxa média paga, depois anualizada)
  const cetMensal = totalPago / PV / n - 1 / n
  const cet = arredondar(Math.pow(1 + cetMensal, 12) - 1)

  const primeiraParcela = tabela[0]!.parcela
  const ultimaParcela = tabela[tabela.length - 1]!.parcela

  const detalhamento: ItemDetalhamento[] = [
    { descricao: 'Valor Financiado', valor: PV, tipo: 'neutro' },
    { descricao: 'Total de Juros', valor: arredondar(totalJuros), tipo: 'debito' },
    ...(totalSeguro > 0
      ? [
          {
            descricao: 'Total de Seguros',
            valor: arredondar(totalSeguro),
            tipo: 'debito' as const,
          },
        ]
      : []),
    { descricao: 'Total Pago', valor: arredondar(totalPago), tipo: 'debito' },
    { descricao: '1ª Parcela', valor: primeiraParcela, tipo: 'neutro' },
    { descricao: 'Última Parcela', valor: ultimaParcela, tipo: 'neutro' },
    {
      descricao: 'CET anual',
      valor: arredondar(cet * 100),
      tipo: 'neutro',
      formula: `${(cet * 100).toFixed(2)}% a.a.`,
    },
  ]

  const p1 = tabela[0]!
  const total = arredondar(totalPago)
  const price = params.sistema === 'price'
  const fatorTotal = conta(1 + i, '^', n)
  const fatorMenosUm = conta(1 + i, '^', n, '−', 1)
  const parcelaPrice = arredondar((PV * i * fatorTotal.valor) / (fatorTotal.valor - 1))
  const passos: PassoConferencia[] = [
    ...(price
      ? [
          passo(
            'O fator do prazo',
            `A taxa do mês em decimal, mais 1, elevada ao número de parcelas (${n}). Depois a mesma conta menos 1.`,
            fatorTotal,
            fatorMenosUm,
          ),
          passo(
            'Parcela fixa',
            `O valor vezes a taxa e vezes o primeiro número, dividido pelo segundo: ${formatarBRL(parcelaPrice)}.`,
            conta(PV, '×', i, '×', fatorTotal.valor, '÷', fatorMenosUm.valor),
          ),
        ]
      : [
          passo(
            'Amortização de cada mês',
            `O valor dividido pelas ${n} parcelas: ${formatarBRL(arredondar(PV / n))}.`,
            conta(PV, '÷', n),
          ),
        ]),
    passo(
      'Juros do 1º mês',
      `A taxa sobre o que você deve: ${formatarBRL(p1.juros)}.`,
      conta(PV, '×', i),
    ),
    ...(p1.seguro > 0
      ? [
          passo(
            'Seguro do 1º mês',
            `A taxa do seguro sobre o que você deve: ${formatarBRL(p1.seguro)}.`,
            conta(PV, '×', segTaxa),
          ),
        ]
      : []),
    ...(!price || p1.seguro > 0
      ? [
          passo(
            '1ª parcela',
            `${price ? 'A parcela fixa mais o seguro' : `Some a amortização${p1.seguro > 0 ? ', os juros e o seguro' : ' e os juros'}`}. Nos meses seguintes ela cai, porque você deve menos: ${formatarBRL(p1.parcela)}.`,
            contaSoma(
              [price ? parcelaPrice : p1.amortizacao, price ? 0 : p1.juros, p1.seguro].filter(
                (v) => v > 0,
              ),
            ),
          ),
        ]
      : []),
    price && totalSeguro === 0 && n > 1
      ? passo(
          'Total pago',
          `${n - 1} ${n === 2 ? 'parcela igual' : 'parcelas iguais'} mais a última (${formatarBRL(ultimaParcela)}), que acerta o arredondamento: ${formatarBRL(total)}.`,
          conta(p1.parcela, '×', n - 1, '+', ultimaParcela),
        )
      : passo(
          'Total pago',
          `O valor financiado mais os juros${totalSeguro > 0 ? ' e o seguro' : ''} de todas as parcelas, somados da tabela: ${formatarBRL(total)}.`,
          contaSoma([PV, arredondar(totalJuros), arredondar(totalSeguro)].filter((v) => v > 0)),
        ),
  ]

  return {
    sucesso: true,
    dados: {
      resultado: arredondar(totalPago),
      detalhamento,
      ...comConferencia(passos, total, price ? fatorTotal.valor : 0),
      evolucao: {
        titulo: `Tabela de parcelas (${params.sistema === 'price' ? 'Price' : 'SAC'})`,
        colunas: [
          { chave: 'numero', rotulo: 'Parcela', formato: 'integer' },
          { chave: 'parcela', rotulo: 'Valor da parcela' },
          { chave: 'juros', rotulo: 'Juros' },
          { chave: 'amortizacao', rotulo: 'Amortização' },
          ...(totalSeguro > 0 ? [{ chave: 'seguro', rotulo: 'Seguro' }] : []),
          { chave: 'saldoDevedor', rotulo: 'Saldo devedor' },
        ],
        linhas: tabela.map((p) => ({ ...p })),
      },
      baseCalculo:
        params.sistema === 'price'
          ? 'PMT = PV × i × (1+i)^n / ((1+i)^n − 1)'
          : 'Amortização = PV / n | parcela decrescente',
      fonteJuridica: 'Res. CMN 3.517/2007 (CET) | Circular BCB 2.905/1999',
      dataReferencia: hojeISO(),
      dados: {
        primeiraParcela,
        ultimaParcela,
        totalPago: arredondar(totalPago),
        totalJuros: arredondar(totalJuros),
        totalSeguro: arredondar(totalSeguro),
        cet,
        tabela,
      },
    },
  }
}

/** Alias amigável: chamada igual à `calcularAmortizacao`. */
export const calcularEmprestimo = calcularAmortizacao
/** Alias amigável: chamada igual à `calcularAmortizacao`. */
export const calcularFinanciamento = calcularAmortizacao
