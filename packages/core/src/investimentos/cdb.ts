/**
 * Cálculo de rendimento líquido de CDB / RDB / LC.
 *
 * Tipos de remuneração:
 *  - cdi:        % do CDI (ex: 1.10 = 110% CDI)
 *  - prefixado:  taxa fixa anual (ex: 0.12 = 12% a.a.)
 *  - ipca_mais:  IPCA + taxa real anual
 *
 * Base legal:
 *  - Lei 11.033/2004: IR regressivo (22,5% → 15%)
 *  - Decreto 6.306/2007: IOF regressivo nos primeiros 30 dias
 */

import type {
  ErroValidacao,
  ItemDetalhamento,
  PassoConferencia,
  ResultadoOuErro,
} from '../types'
import { arredondar, comConferencia, conta, hojeISO, passo, porcento } from '../utils'
import { passoFatorAno, passoFatorIPCA, passosResgate } from './conferencia'
import { REFERENCIAS_MERCADO } from './referencias'

export type TipoCDB = 'cdi' | 'prefixado' | 'ipca_mais'
export type PrazoIR = 'ate180' | '181_360' | '361_720' | 'acima720'

export const ALIQUOTAS_IR_REGRESSIVO: Record<PrazoIR, number> = {
  ate180: 0.225,
  '181_360': 0.2,
  '361_720': 0.175,
  acima720: 0.15,
}

/** Referências do Banco Central — ver `referencias.ts`. */
export const CDI_REFERENCIA_2026 = REFERENCIAS_MERCADO.cdiAnual
export const IPCA_REFERENCIA_2026 = REFERENCIAS_MERCADO.ipcaAnual

/** Rótulo da faixa para o detalhamento ("IR 17,5% (de 361 a 720 dias)"). */
export const ROTULO_PRAZO_IR: Record<PrazoIR, string> = {
  ate180: 'até 180 dias',
  '181_360': 'de 181 a 360 dias',
  '361_720': 'de 361 a 720 dias',
  acima720: 'acima de 720 dias',
}

export function rotuloIR(aliquota: number, prazo: PrazoIR): string {
  return `(-) IR ${(aliquota * 100).toLocaleString('pt-BR')}% (${ROTULO_PRAZO_IR[prazo]})`
}

/**
 * Dias corridos de um prazo em meses, para escolher a faixa do IR. Até a F82
 * cada mês valia 30 dias, e 12 meses (360 dias) caíam na faixa de 20%, quando
 * um ano real tem 365 e paga 17,5%. Seis meses de calendário têm no mínimo 181
 * dias, doze têm 365 e vinte e quatro têm 730, então a média de 365,25/12 põe
 * os prazos redondos na faixa certa.
 */
export function diasDoPrazo(prazoMeses: number): number {
  return Math.round((prazoMeses * 365.25) / 12)
}

export function getPrazoIR(dias: number): PrazoIR {
  if (dias <= 180) return 'ate180'
  if (dias <= 360) return '181_360'
  if (dias <= 720) return '361_720'
  return 'acima720'
}

export interface CDBParams {
  valorInicial: number
  /** Taxa anual ou multiplicador do CDI (1.10 = 110% CDI) */
  taxaAnual: number
  tipo: TipoCDB
  prazoMeses: number
  /** CDI anualizado (default: `REFERENCIAS_MERCADO.cdiAnual`) */
  cdiAnual?: number
  /** IPCA acumulado em 12 meses (default: `REFERENCIAS_MERCADO.ipcaAnual`) */
  ipcaAnual?: number
}

export interface CDBResultado {
  montanteBruto: number
  rendimentoBruto: number
  ir: number
  montanteLiquido: number
  rentabilidadeLiquida: number
  aliquotaIR: number
  taxaAnualEfetiva: number
}

export function calcularCDB(params: CDBParams): ResultadoOuErro<CDBResultado> {
  const erros: ErroValidacao[] = []
  if (params.valorInicial <= 0 || !Number.isFinite(params.valorInicial)) {
    erros.push({ campo: 'valorInicial', mensagem: 'Valor inicial deve ser positivo' })
  }
  if (params.prazoMeses <= 0 || !Number.isFinite(params.prazoMeses)) {
    erros.push({ campo: 'prazoMeses', mensagem: 'Prazo deve ser maior que zero' })
  }
  if (!Number.isFinite(params.taxaAnual) || params.taxaAnual <= 0) {
    erros.push({ campo: 'taxaAnual', mensagem: 'Taxa inválida' })
  }
  if (erros.length > 0) return { sucesso: false, erros }

  let taxaAnualEfetiva: number
  if (params.tipo === 'cdi') {
    const cdi = params.cdiAnual ?? CDI_REFERENCIA_2026
    taxaAnualEfetiva = cdi * params.taxaAnual
  } else if (params.tipo === 'ipca_mais') {
    const ipca = params.ipcaAnual ?? IPCA_REFERENCIA_2026
    taxaAnualEfetiva = (1 + ipca) * (1 + params.taxaAnual) - 1
  } else {
    taxaAnualEfetiva = params.taxaAnual
  }

  const taxaMensal = Math.pow(1 + taxaAnualEfetiva, 1 / 12) - 1

  // Como o parâmetro mínimo é 1 mês (30 dias), o IOF — que incide apenas
  // nos primeiros 30 dias — não se aplica no domínio coberto pelo calculador.
  const resgateNoMes = (mes: number) => {
    const montanteBruto = arredondar(params.valorInicial * Math.pow(1 + taxaMensal, mes))
    const rendimentoBruto = arredondar(montanteBruto - params.valorInicial)
    const prazoIR = getPrazoIR(diasDoPrazo(mes))
    const aliquotaIR = ALIQUOTAS_IR_REGRESSIVO[prazoIR]
    const ir = arredondar(rendimentoBruto * aliquotaIR)
    const montanteLiquido = arredondar(params.valorInicial + rendimentoBruto - ir)
    return { montanteBruto, rendimentoBruto, prazoIR, aliquotaIR, ir, montanteLiquido }
  }

  // Cada linha é o resgate naquele mês, com a faixa de IR daquele prazo — o
  // líquido dá um salto quando o prazo cruza 180, 360 e 720 dias.
  const linhas: Array<Record<string, number>> = []
  let brutoAnterior = params.valorInicial
  for (let mes = 1; mes <= params.prazoMeses; mes++) {
    const r = resgateNoMes(mes)
    linhas.push({
      mes,
      rendimentoMes: arredondar(r.montanteBruto - brutoAnterior),
      montanteBruto: r.montanteBruto,
      ir: r.ir,
      montanteLiquido: r.montanteLiquido,
    })
    brutoAnterior = r.montanteBruto
  }

  const { montanteBruto, rendimentoBruto, prazoIR, aliquotaIR, ir, montanteLiquido } =
    resgateNoMes(params.prazoMeses)
  const rentabilidadeLiquida = arredondar((montanteLiquido / params.valorInicial - 1) * 100)

  const detalhamento: ItemDetalhamento[] = [
    { descricao: 'Capital Inicial', valor: params.valorInicial, tipo: 'neutro' },
    { descricao: 'Montante Bruto', valor: montanteBruto, tipo: 'credito' },
    { descricao: 'Rendimento Bruto', valor: rendimentoBruto, tipo: 'credito' },
    {
      descricao: rotuloIR(aliquotaIR, prazoIR),
      valor: ir,
      tipo: 'debito',
    },
    { descricao: 'Montante Líquido', valor: montanteLiquido, tipo: 'credito' },
    {
      descricao: 'Rentabilidade Líquida',
      valor: rentabilidadeLiquida,
      tipo: 'neutro',
      formula: `${rentabilidadeLiquida.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`,
    },
  ]

  const cdiAno = params.cdiAnual ?? CDI_REFERENCIA_2026
  const passos: PassoConferencia[] = [
    params.tipo === 'cdi'
      ? passo(
          'Fator do ano',
          `O CDI do ano (${porcento(cdiAno)}) vezes o percentual do CDB (${porcento(params.taxaAnual)}), em decimal, mais 1.`,
          conta(cdiAno, '×', params.taxaAnual, '+', 1),
        )
      : params.tipo === 'ipca_mais'
        ? passoFatorIPCA(params.ipcaAnual ?? IPCA_REFERENCIA_2026, params.taxaAnual)
        : passoFatorAno(params.taxaAnual, 'A taxa do ano'),
    ...passosResgate({
      valor: params.valorInicial,
      fatorAno: 1 + taxaAnualEfetiva,
      prazo: params.prazoMeses,
      porAno: 12,
      montanteBruto,
      rendimentoBruto,
      ir,
      aliquotaIR,
      montanteLiquido,
    }),
  ]

  return {
    sucesso: true,
    dados: {
      resultado: montanteLiquido,
      detalhamento,
      ...comConferencia(passos, montanteBruto),
      evolucao: {
        titulo: 'Evolução mês a mês (resgate em cada mês)',
        colunas: [
          { chave: 'mes', rotulo: 'Mês', formato: 'integer' },
          { chave: 'rendimentoMes', rotulo: 'Rendimento no mês' },
          { chave: 'montanteBruto', rotulo: 'Saldo bruto' },
          { chave: 'ir', rotulo: 'IR no resgate' },
          { chave: 'montanteLiquido', rotulo: 'Líquido no resgate' },
        ],
        linhas,
      },
      baseCalculo: `Taxa efetiva anual: ${(taxaAnualEfetiva * 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}% a.a.`,
      fonteJuridica: 'Lei 11.033/2004 (IR regressivo) | Decreto 6.306/2007 (IOF)',
      dataReferencia: hojeISO(),
      dados: {
        montanteBruto,
        rendimentoBruto,
        ir,
        montanteLiquido,
        rentabilidadeLiquida,
        aliquotaIR,
        taxaAnualEfetiva: arredondar(taxaAnualEfetiva * 10000) / 10000,
      },
    },
  }
}
