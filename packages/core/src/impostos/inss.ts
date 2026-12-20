/**
 * Cálculo standalone da contribuição previdenciária ao INSS.
 *
 * Cobre quatro categorias:
 *  - Empregado (CLT): tabela progressiva (Portaria MPS/MF nº 13/2026)
 *  - Autônomo / Contribuinte Individual: 20% sobre salário-base (Lei 8.212/1991 art. 21)
 *  - Facultativo: mesma alíquota de 20%
 *  - MEI: 5% do salário mínimo (LC 123/2006)
 */

import type {
  ErroValidacao,
  ItemDetalhamento,
  PassoConferencia,
  ResultadoOuErro,
} from '../types'
import {
  type TabelasLegislativas,
  calcularINSSProgressivo,
  getTabelasVigentes,
} from '../tabelas'
import { arredondar, conta, formatarBRL, validarSalario } from '../utils'

export type CategoriaINSS = 'empregado' | 'autonomo' | 'facultativo' | 'mei'

export interface INSSParams {
  salarioBruto: number
  categoria: CategoriaINSS
}

export interface INSSResultado {
  contribuicao: number
  aliquotaEfetiva: number
  categoria: CategoriaINSS
  /** true quando o salário atinge o teto da última faixa do INSS */
  teto: boolean
}

/**
 * Teto do salário de contribuição, lido da última faixa da tabela vigente.
 *
 * Era uma constante hardcoded (R$ 8.157,41) que duplicava a tabela e ficou em
 * 2025 quando a Portaria MPS/MF nº 13/2026 levou o teto a R$ 8.475,55. Derivar
 * da tabela deixa um único lugar para atualizar por ano.
 */
export function getTetoINSS(tabelas: TabelasLegislativas = getTabelasVigentes()): number {
  const ultima = tabelas.inss[tabelas.inss.length - 1]
  return ultima?.ate ?? Number.POSITIVE_INFINITY
}

const pct = (decimal: number) => `${arredondar(decimal * 100).toLocaleString('pt-BR')}%`

/** Passo a passo para refazer a contribuição na calculadora (F107). */
function montarConferencia(
  params: INSSParams,
  tabelas: TabelasLegislativas,
  contribuicao: number,
): PassoConferencia[] {
  if (params.categoria === 'mei') {
    return [
      {
        titulo: 'INSS do MEI',
        texto: `5% do salário mínimo (${formatarBRL(tabelas.salarioMinimo)}): ${formatarBRL(contribuicao)}.`,
        contas: [conta(tabelas.salarioMinimo, '×', 0.05).texto],
      },
    ]
  }

  const passos: PassoConferencia[] = []
  const tetoINSS = getTetoINSS(tabelas)
  const base = Math.min(params.salarioBruto, tetoINSS)
  if (params.salarioBruto > tetoINSS) {
    passos.push({
      titulo: 'Teto',
      texto: `O salário passa do teto do INSS. A conta usa ${formatarBRL(tetoINSS)}, e o que fica acima não paga.`,
    })
  }

  if (params.categoria === 'empregado') {
    const partes: number[] = []
    tabelas.inss.forEach((faixa, i) => {
      const fim = Math.min(base, faixa.ate ?? base)
      if (fim <= faixa.de) return
      const parcela = conta(fim, '−', faixa.de)
      const valor = conta(faixa.de === 0 ? fim : parcela.valor, '×', faixa.aliquota)
      partes.push(valor.valor)
      passos.push({
        titulo: `Faixa ${i + 1}: ${pct(faixa.aliquota)}`,
        texto:
          faixa.de === 0
            ? `Sobre os primeiros ${formatarBRL(fim)} do salário.`
            : `Só sobre a parte entre ${formatarBRL(faixa.de)} e ${formatarBRL(fim)}.`,
        contas: faixa.de === 0 ? [valor.texto] : [parcela.texto, valor.texto],
      })
    })
    const [primeira = 0, ...outras] = partes
    passos.push({
      titulo: 'INSS',
      texto:
        partes.length > 1
          ? `Some as faixas sem arredondar e, no fim, arredonde para centavos: ${formatarBRL(contribuicao)}.`
          : `Arredonde para centavos: ${formatarBRL(contribuicao)}.`,
      ...(partes.length > 1
        ? { contas: [conta(primeira, ...outras.flatMap((v) => ['+' as const, v])).texto] }
        : {}),
    })
  } else {
    passos.push({
      titulo: 'INSS',
      texto: `20% sobre ${formatarBRL(base)}: ${formatarBRL(contribuicao)}.`,
      contas: [conta(base, '×', 0.2).texto],
    })
  }

  if (params.salarioBruto > 0) {
    passos.push({
      titulo: 'Alíquota efetiva',
      texto: 'Quanto o INSS representa do salário inteiro, em %.',
      contas: [conta(contribuicao, '÷', params.salarioBruto, '×', 100).texto],
    })
  }
  return passos
}

export function calcularINSS(params: INSSParams): ResultadoOuErro<INSSResultado> {
  const erros: ErroValidacao[] = []
  if (params.categoria !== 'mei') {
    const erroSalario = validarSalario(params.salarioBruto)
    if (erroSalario) erros.push(erroSalario)
  }
  if (erros.length > 0) return { sucesso: false, erros }

  const tabelas = getTabelasVigentes()
  const sm = tabelas.salarioMinimo

  let contribuicao: number
  let fonteJuridica: string
  let formula: string
  let salarioBase: number

  if (params.categoria === 'mei') {
    salarioBase = sm
    contribuicao = arredondar(sm * 0.05)
    fonteJuridica = 'LC 123/2006 art. 18-A | Resolução CGSN 140/2018'
    formula = `5% × ${formatarBRL(sm)} (SM ${tabelas.vigenciaInicio.slice(0, 4)})`
  } else if (params.categoria === 'empregado') {
    salarioBase = params.salarioBruto
    const baseLimitada = Math.min(params.salarioBruto, getTetoINSS(tabelas))
    const { valorINSS } = calcularINSSProgressivo(baseLimitada)
    contribuicao = valorINSS
    fonteJuridica = 'Portaria Interministerial MPS/MF nº 13/2026'
    formula = 'Tabela progressiva, faixa por faixa, até o teto'
  } else {
    // autonomo / facultativo
    salarioBase = params.salarioBruto
    const base = Math.min(params.salarioBruto, getTetoINSS(tabelas))
    contribuicao = arredondar(base * 0.2)
    fonteJuridica = 'Lei 8.212/1991 art. 21 | IN RFB 2.110/2022'
    formula = `20% × ${formatarBRL(base)}`
  }

  const aliquotaEfetiva =
    params.categoria === 'mei'
      ? 0.05
      : arredondar((contribuicao / params.salarioBruto) * 10000) / 10000

  const teto = params.categoria !== 'mei' && params.salarioBruto >= getTetoINSS(tabelas)

  const detalhamento: ItemDetalhamento[] = [
    { descricao: 'Salário Base', valor: salarioBase, tipo: 'neutro' },
    {
      descricao: `INSS (${params.categoria})`,
      valor: contribuicao,
      tipo: 'debito',
      formula,
    },
    {
      descricao: 'Alíquota efetiva',
      valor: arredondar(aliquotaEfetiva * 100),
      tipo: 'neutro',
      formula: `${(aliquotaEfetiva * 100).toFixed(2)}%`,
    },
  ]

  return {
    sucesso: true,
    dados: {
      resultado: contribuicao,
      detalhamento,
      conferencia: montarConferencia(params, tabelas, contribuicao),
      baseCalculo: formula,
      fonteJuridica,
      dataReferencia: tabelas.vigenciaInicio,
      dados: {
        contribuicao,
        aliquotaEfetiva,
        categoria: params.categoria,
        teto,
      },
    },
  }
}
