/**
 * Cálculo de rendimento da Poupança (caderneta de poupança).
 *
 * Regra de remuneração (Lei 8.177/1991, art. 12, com a redação da Lei 12.703/2012):
 *  - Quando SELIC > 8,5% a.a.: 0,5%/mês + TR
 *  - Quando SELIC ≤ 8,5% a.a.: 70% da SELIC, mensalizada, + TR
 *
 * A TR padrão é a de `referencias.ts` (F94). Até 02/12/2026 ela era zero aqui,
 * e R$ 10.000 em 12 meses saíam R$ 219,33 abaixo da taxa do Banco Central.
 * A TR entra multiplicando, (1 + juros) × (1 + TR) − 1, e a taxa do mês fica
 * com 4 casas em %, como o Banco Central publica (série 195).
 *
 * Isenta de IR para pessoa física (Lei 8.981/1995, art. 68, III).
 */

import type { ErroValidacao, ItemDetalhamento, PassoConferencia, ResultadoOuErro } from '../types'
import { arredondar, comConferencia, conta, hojeISO, passo } from '../utils'
import { passoJuros, passosMontante } from '../financeiro/conferencia'
import { REFERENCIAS_MERCADO } from './referencias'

export const SELIC_REFERENCIA_2026 = REFERENCIAS_MERCADO.selicAnual
export const LIMITE_REGRA_NOVA = 0.085

export interface PoupancaParams {
  valorInicial: number
  prazoMeses: number
  aporteMensal?: number
  /** SELIC anual atual (default: a de `referencias.ts`) */
  selicAnual?: number
  /** TR (Taxa Referencial) mensal (default: a de `referencias.ts`) */
  trMensal?: number
}

export interface PoupancaResultado {
  montanteFinal: number
  rendimentoTotal: number
  totalAportado: number
  taxaMensalEfetiva: number
  regraAplicada: 'antiga' | 'nova'
  evolucao: Array<{ mes: number; saldo: number; rendimento: number }>
}

const pct = (decimal: number) =>
  (decimal * 100).toLocaleString('pt-BR', { maximumFractionDigits: 4 })

const arredondarFator = (v: number) => Math.round(v * 1e6) / 1e6

export function calcularPoupanca(params: PoupancaParams): ResultadoOuErro<PoupancaResultado> {
  const erros: ErroValidacao[] = []
  if (params.valorInicial < 0 || !Number.isFinite(params.valorInicial)) {
    erros.push({ campo: 'valorInicial', mensagem: 'Valor inicial não pode ser negativo' })
  }
  if (params.prazoMeses <= 0 || !Number.isFinite(params.prazoMeses)) {
    erros.push({ campo: 'prazoMeses', mensagem: 'Prazo deve ser maior que zero' })
  }
  if ((params.aporteMensal ?? 0) < 0) {
    erros.push({ campo: 'aporteMensal', mensagem: 'Aporte mensal não pode ser negativo' })
  }
  if ((params.trMensal ?? 0) < 0) {
    erros.push({ campo: 'trMensal', mensagem: 'TR não pode ser negativa' })
  }
  if (erros.length > 0) return { sucesso: false, erros }

  const selic = params.selicAnual ?? SELIC_REFERENCIA_2026
  const tr = params.trMensal ?? REFERENCIAS_MERCADO.trMensal
  const regra: 'antiga' | 'nova' = selic > LIMITE_REGRA_NOVA ? 'antiga' : 'nova'

  const jurosMensal = regra === 'antiga' ? 0.005 : Math.pow(1 + selic * 0.7, 1 / 12) - 1
  // 4 casas em % (6 em decimal), como a série 195 do Banco Central.
  const taxaMensal = Math.round(((1 + jurosMensal) * (1 + tr) - 1) * 1e6) / 1e6

  const aporte = params.aporteMensal ?? 0
  let saldo = params.valorInicial
  let totalAportado = params.valorInicial
  const evolucao: Array<{ mes: number; saldo: number; rendimento: number }> = []
  const linhas: Array<Record<string, number>> = []
  let saldoAnterior = arredondar(params.valorInicial)

  for (let mes = 1; mes <= params.prazoMeses; mes++) {
    saldo = saldo * (1 + taxaMensal) + aporte
    totalAportado += aporte
    const saldoArred = arredondar(saldo)
    evolucao.push({
      mes,
      saldo: saldoArred,
      rendimento: arredondar(saldo - totalAportado),
    })
    // Rendimento do mês pela diferença de saldos já arredondados, para a
    // coluna somar o "Rendimento Total" do detalhamento.
    linhas.push({
      mes,
      aporte,
      rendimentoMes: arredondar(saldoArred - saldoAnterior - aporte),
      saldo: saldoArred,
    })
    saldoAnterior = saldoArred
  }

  const montanteFinal = arredondar(saldo)
  const totalAportadoArred = arredondar(totalAportado)
  const rendimentoTotal = arredondar(montanteFinal - totalAportadoArred)

  const detalhamento: ItemDetalhamento[] = [
    { descricao: 'Capital Inicial', valor: params.valorInicial, tipo: 'credito' },
    {
      descricao: `Aportes Mensais (${params.prazoMeses}×)`,
      valor: arredondar(aporte * params.prazoMeses),
      tipo: 'credito',
    },
    { descricao: 'Rendimento Total', valor: rendimentoTotal, tipo: 'credito' },
    { descricao: 'Montante Final', valor: montanteFinal, tipo: 'credito' },
    {
      descricao: 'Rendimento ao mês',
      valor: arredondar(taxaMensal * 100),
      // Sem o texto pronto, a tela lia a taxa como dinheiro ("R$ 0,50").
      valorTexto: `${pct(taxaMensal)}%`,
      tipo: 'neutro',
      formula:
        regra === 'antiga'
          ? `0,5% + TR de ${pct(tr)}%, Selic acima de 8,5%`
          : `70% da Selic + TR de ${pct(tr)}%, Selic até 8,5%`,
    },
  ]

  const daSelic = conta(selic, '×', 0.7, '+', 1)
  const fator = arredondarFator(1 + taxaMensal)
  const fatorTexto = fator.toLocaleString('pt-BR', { maximumFractionDigits: 6 })
  const passos: PassoConferencia[] = [
    regra === 'antiga'
      ? passo(
          'Fator do mês',
          `Com a Selic acima de 8,5%, a poupança rende 0,5% mais a TR, de ${pct(tr)}%. Arredonde para 6 casas: ${fatorTexto}.`,
          conta(1.005, '×', 1 + tr),
        )
      : passo(
          'Fator do mês',
          `Com a Selic até 8,5%, rende 70% dela, passada para o mês, mais a TR, de ${pct(tr)}%. Arredonde para 6 casas: ${fatorTexto}.`,
          daSelic,
          conta(daSelic.valor, '^', 1 / 12, '×', 1 + tr),
        ),
    ...passosMontante({
      capital: params.valorInicial,
      aporte,
      fator,
      expoente: linhas.length,
      taxaMensal,
      montante: montanteFinal,
    }),
    passoJuros(
      'Só o rendimento',
      params.valorInicial,
      aporte,
      linhas.length,
      montanteFinal,
      rendimentoTotal,
    ),
  ]

  return {
    sucesso: true,
    dados: {
      resultado: montanteFinal,
      detalhamento,
      ...comConferencia(passos, montanteFinal),
      evolucao: {
        titulo: 'Evolução mês a mês',
        colunas: [
          { chave: 'mes', rotulo: 'Mês', formato: 'integer' },
          ...(aporte > 0 ? [{ chave: 'aporte', rotulo: 'Aporte' }] : []),
          { chave: 'rendimentoMes', rotulo: 'Rendimento no mês' },
          { chave: 'saldo', rotulo: 'Saldo' },
        ],
        linhas,
      },
      baseCalculo: `Rendimento de ${pct(taxaMensal)}% ao mês, repetido em todos os meses (isento de IR)`,
      fonteJuridica:
        'Lei 8.177/1991, art. 12 (redação da Lei 12.703/2012) | Lei 8.981/1995, art. 68, III (isenção de IR)',
      dataReferencia: hojeISO(),
      dados: {
        montanteFinal,
        rendimentoTotal,
        totalAportado: totalAportadoArred,
        taxaMensalEfetiva: arredondar(taxaMensal * 10000) / 10000,
        regraAplicada: regra,
        evolucao,
      },
    },
  }
}
