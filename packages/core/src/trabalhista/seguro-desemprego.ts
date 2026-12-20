/**
 * Seguro-desemprego do trabalhador formal: número de parcelas e valor de cada
 * uma (Raio-X de 17/12/2026, proposta 1).
 *
 * Base legal (conferida no texto oficial em 17/12/2026):
 *  - Lei 7.998/1990, art. 3º (meses exigidos por solicitação), art. 4º §2º
 *    (3, 4 ou 5 parcelas pelo tempo de vínculo nos 36 meses antes da dispensa),
 *    art. 4º §3º (fração de 15 dias ou mais conta como mês) e art. 5º §2º
 *    (nunca abaixo do salário mínimo).
 *  - Resolução CODEFAT 957/2022, art. 17 (três faixas), art. 19 (reajuste
 *    anual das faixas pelo INPC), art. 39 (média dos três últimos salários; na
 *    falta de algum, a média dos que houver) e art. 41 (requerer do 7º ao
 *    120º dia depois da dispensa).
 *  - Tabela de 2026: notícia oficial do MTE de 12/01/2026, vigência a partir
 *    de 11/01/2026.
 *
 * **Centavos, sem arredondar para o real.** O art. 4º §4º da Lei 7.998/1990
 * manda arredondar "para a unidade inteira imediatamente superior" quando o
 * cálculo da parcela der decimais, mas a tabela que o próprio MTE publica tem
 * centavos (R$ 1.777,74 e o teto de R$ 2.518,65), e a Resolução 957 não fala
 * em arredondamento. O motor segue a tabela publicada.
 */

import type {
  ErroValidacao,
  ItemDetalhamento,
  PassoConferencia,
  ResultadoOuErro,
} from '../types'
import { getTabelasDoDia } from '../tabelas'
import {
  arredondar,
  comConferencia,
  conta,
  contaSoma,
  formatarBRL,
  hojeISO,
  passo,
} from '../utils'

/** Faixas do seguro-desemprego de um ano (Resolução CODEFAT 957/2022, art. 17). */
export interface TabelaSeguroDesemprego {
  /** Início da vigência (ISO). A tabela vale até a vigência da seguinte. */
  vigenciaInicio: string
  /** Até este salário médio, a parcela é a média × 0,8. */
  limiteFaixa1: number
  /** Até este salário médio, a parcela é `parcelaNoLimiteFaixa1 + (média − limiteFaixa1) × 0,5`. */
  limiteFaixa2: number
  /** Valor publicado da parcela no limite da faixa 1 (= limiteFaixa1 × 0,8). */
  parcelaNoLimiteFaixa1: number
  /** Parcela fixa acima do limite da faixa 2 (teto). */
  teto: number
  /** Onde a tabela foi publicada. */
  fonte: string
  fonteUrl: string
}

/**
 * Tabelas conhecidas, da mais antiga para a mais nova. **A de 2027 sai em
 * janeiro** (reajuste pelo INPC de 2026): acrescentar aqui com a vigência
 * publicada pelo MTE, e atualizar o MDX, o `llms.txt` e os testes.
 */
export const TABELAS_SEGURO_DESEMPREGO: TabelaSeguroDesemprego[] = [
  {
    vigenciaInicio: '2026-01-11',
    limiteFaixa1: 2222.17,
    limiteFaixa2: 3703.99,
    parcelaNoLimiteFaixa1: 1777.74,
    teto: 2518.65,
    fonte: 'MTE, tabela do seguro-desemprego de 2026 (vigência a partir de 11/01/2026)',
    fonteUrl:
      'https://www.gov.br/trabalho-e-emprego/pt-br/noticias-e-conteudo/2026/janeiro/mte-reajusta-valores-do-beneficio-seguro-desemprego',
  },
]

/** A tabela que vale no dia (ISO, data de Brasília): a de início mais recente até ele. */
export function getTabelaSeguroDesemprego(
  iso: string = hojeISO(),
  tabelas: TabelaSeguroDesemprego[] = TABELAS_SEGURO_DESEMPREGO,
): TabelaSeguroDesemprego {
  let vigente: TabelaSeguroDesemprego | undefined
  for (const t of tabelas) {
    if (t.vigenciaInicio <= iso && (!vigente || t.vigenciaInicio > vigente.vigenciaInicio)) {
      vigente = t
    }
  }
  // Antes da primeira tabela conhecida, usa a primeira: não há dado mais antigo.
  return vigente ?? (tabelas[0] as TabelaSeguroDesemprego)
}

/** 1ª, 2ª ou 3ª (vale para a 3ª e as seguintes). */
export type SolicitacaoSeguroDesemprego = '1' | '2' | '3'

export interface SeguroDesempregoParams {
  /** Último salário antes da dispensa (obrigatório). */
  salario1: number
  /** Penúltimo salário. 0 ou ausente = não informado (fica fora da média). */
  salario2?: number
  /** Antepenúltimo salário. 0 ou ausente = não informado (fica fora da média). */
  salario3?: number
  /** Meses com carteira assinada nos 36 meses antes da dispensa (15 dias ou mais contam como mês). */
  mesesTrabalhados: number
  solicitacao: SolicitacaoSeguroDesemprego
  /** Dia de referência das tabelas (ISO). Padrão: hoje, em Brasília. */
  data?: string
}

export interface SeguroDesempregoResultado {
  temDireito: boolean
  salarioMedio: number
  /** Faixa da tabela em que caiu o salário médio. */
  faixa: 1 | 2 | 3
  /** A conta da faixa deu menos que o salário mínimo, e vale o mínimo. */
  piso: boolean
  valorParcela: number
  parcelas: number
  total: number
  /** Meses exigidos para a solicitação escolhida. */
  mesesExigidos: number
}

/** Meses exigidos por solicitação (Lei 7.998/1990, art. 3º, I). */
const MESES_EXIGIDOS: Record<SolicitacaoSeguroDesemprego, number> = { '1': 12, '2': 9, '3': 6 }

/** Janela em que os meses exigidos têm de estar (art. 3º, I, "a" a "c"). */
const JANELA_EXIGIDA: Record<SolicitacaoSeguroDesemprego, string> = {
  '1': '12 meses dentro dos 18 meses antes da demissão',
  '2': '9 meses dentro dos 12 meses antes da demissão',
  '3': 'cada um dos 6 meses antes da demissão',
}

const NOME_SOLICITACAO: Record<SolicitacaoSeguroDesemprego, string> = {
  '1': '1ª solicitação',
  '2': '2ª solicitação',
  '3': '3ª solicitação ou seguinte',
}

/**
 * Número de parcelas pelo tempo de vínculo nos 36 meses antes da dispensa
 * (Lei 7.998/1990, art. 4º §2º). 0 = não cumpre o mínimo da solicitação.
 */
export function parcelasSeguroDesemprego(
  meses: number,
  solicitacao: SolicitacaoSeguroDesemprego,
): number {
  if (meses < MESES_EXIGIDOS[solicitacao]) return 0
  if (meses >= 24) return 5
  if (meses >= 12) return 4
  return 3
}

/**
 * Valor de uma parcela para um salário médio (Resolução CODEFAT 957/2022,
 * art. 17), já com o piso do salário mínimo (Lei 7.998/1990, art. 5º §2º).
 */
export function valorParcelaSeguroDesemprego(
  salarioMedio: number,
  tabela: TabelaSeguroDesemprego,
  salarioMinimo: number,
): { valor: number; faixa: 1 | 2 | 3; conta: number; piso: boolean } {
  let conta: number
  let faixa: 1 | 2 | 3
  if (salarioMedio <= tabela.limiteFaixa1) {
    conta = arredondar(salarioMedio * 0.8)
    faixa = 1
  } else if (salarioMedio <= tabela.limiteFaixa2) {
    conta = arredondar(tabela.parcelaNoLimiteFaixa1 + (salarioMedio - tabela.limiteFaixa1) * 0.5)
    faixa = 2
  } else {
    conta = tabela.teto
    faixa = 3
  }
  const piso = conta < salarioMinimo
  return { valor: piso ? salarioMinimo : conta, faixa, conta, piso }
}

function plural(n: number, um: string, varios: string): string {
  return `${n} ${n === 1 ? um : varios}`
}

export function calcularSeguroDesemprego(
  params: SeguroDesempregoParams,
): ResultadoOuErro<SeguroDesempregoResultado> {
  const erros: ErroValidacao[] = []
  if (!Number.isFinite(params.salario1) || params.salario1 <= 0) {
    erros.push({ campo: 'salario1', mensagem: 'Informe o último salário antes da demissão' })
  }
  for (const campo of ['salario2', 'salario3'] as const) {
    const v = params[campo]
    if (v !== undefined && (!Number.isFinite(v) || v < 0)) {
      erros.push({ campo, mensagem: 'O salário não pode ser negativo' })
    }
  }
  if (
    !Number.isFinite(params.mesesTrabalhados) ||
    params.mesesTrabalhados < 0 ||
    params.mesesTrabalhados > 36
  ) {
    erros.push({ campo: 'mesesTrabalhados', mensagem: 'Informe de 0 a 36 meses' })
  }
  if (!(params.solicitacao in MESES_EXIGIDOS)) {
    erros.push({ campo: 'solicitacao', mensagem: 'Escolha a solicitação' })
  }
  if (erros.length > 0) return { sucesso: false, erros }

  const dia = params.data ?? hojeISO()
  const tabela = getTabelaSeguroDesemprego(dia)
  const salarioMinimo = getTabelasDoDia(dia).salarioMinimo
  const solicitacao = params.solicitacao
  const meses = Math.floor(params.mesesTrabalhados)
  const mesesExigidos = MESES_EXIGIDOS[solicitacao]

  // Média dos salários informados (Resolução 957, art. 39 §3º: faltando algum,
  // a média dos que houver).
  const salarios = [params.salario1, params.salario2 ?? 0, params.salario3 ?? 0].filter(
    (s) => s > 0,
  )
  const salarioMedio = arredondar(salarios.reduce((a, b) => a + b, 0) / salarios.length)
  const { valor: valorParcela, faixa, conta: contaFaixa, piso } = valorParcelaSeguroDesemprego(
    salarioMedio,
    tabela,
    salarioMinimo,
  )
  const parcelas = parcelasSeguroDesemprego(meses, solicitacao)
  const temDireito = parcelas > 0
  const total = arredondar(valorParcela * parcelas)

  const contaDaFaixa =
    faixa === 1
      ? `${formatarBRL(salarioMedio)} × 0,8`
      : faixa === 2
        ? `${formatarBRL(tabela.parcelaNoLimiteFaixa1)} + (${formatarBRL(salarioMedio)} − ${formatarBRL(tabela.limiteFaixa1)}) × 0,5`
        : `média acima de ${formatarBRL(tabela.limiteFaixa2)}: valor fixo (teto)`
  const formulaFaixa = piso
    ? `${contaDaFaixa} = ${formatarBRL(contaFaixa)}, abaixo do salário mínimo: vale ${formatarBRL(salarioMinimo)}`
    : contaDaFaixa

  const detalhamento: ItemDetalhamento[] = [
    {
      descricao: `Salário médio (${plural(salarios.length, 'salário informado', 'últimos salários')})`,
      valor: salarioMedio,
      tipo: 'neutro',
      ...(salarios.length > 1
        ? { formula: `(${salarios.map(formatarBRL).join(' + ')}) ÷ ${salarios.length}` }
        : {}),
    },
    {
      descricao: 'Valor de cada parcela',
      valor: valorParcela,
      tipo: 'credito',
      formula: formulaFaixa,
    },
    {
      descricao: 'Número de parcelas',
      valor: parcelas,
      tipo: 'neutro',
      valorTexto: temDireito
        ? `${parcelas} parcelas (${NOME_SOLICITACAO[solicitacao]}, ${plural(meses, 'mês', 'meses')} trabalhados)`
        : `nenhuma: a ${NOME_SOLICITACAO[solicitacao]} exige ${JANELA_EXIGIDA[solicitacao]}`,
    },
    ...(temDireito
      ? [
          {
            descricao: 'Total do seguro-desemprego',
            valor: total,
            tipo: 'credito' as const,
            formula: `${formatarBRL(valorParcela)} × ${parcelas}`,
          },
        ]
      : []),
  ]

  const avisos: string[] = []
  if (temDireito) {
    avisos.push(
      `A ${NOME_SOLICITACAO[solicitacao]} exige ${JANELA_EXIGIDA[solicitacao]} (Lei 7.998/1990, art. 3º). O número de parcelas conta os meses dos últimos 36, mas sem os empregos já usados num seguro-desemprego anterior.`,
    )
  } else {
    avisos.push(
      `Com ${plural(meses, 'mês', 'meses')} não há direito na ${NOME_SOLICITACAO[solicitacao]}: ela exige ${JANELA_EXIGIDA[solicitacao]}. O valor da parcela fica acima como referência.`,
    )
  }
  avisos.push(
    'Só tem direito quem foi demitido sem justa causa (ou saiu por rescisão indireta). Pedido de demissão, justa causa e acordo mútuo não dão seguro-desemprego.',
    'O pedido vai do 7º ao 120º dia depois da demissão, e a 1ª parcela sai 30 dias depois do pedido (Resolução CODEFAT 957/2022, arts. 41 e 12).',
  )
  if (piso) {
    avisos.push(
      'Quem recebe o piso ganha o salário mínimo em vigor no pagamento: se o mínimo subir enquanto as parcelas correm, elas sobem junto (Resolução CODEFAT 957/2022, art. 18).',
    )
  }

  const somaSalarios = contaSoma(salarios)
  const acimaDaFaixa1 = conta(salarioMedio, '−', tabela.limiteFaixa1)
  const passos: PassoConferencia[] = [
    ...(salarios.length > 1
      ? [
          passo(
            'Salário médio',
            `Some os salários e divida por ${salarios.length}: ${formatarBRL(salarioMedio)}.`,
            somaSalarios,
            conta(somaSalarios.valor, '÷', salarios.length),
          ),
        ]
      : []),
    faixa === 1
      ? passo(
          'Valor da parcela',
          `Média de até ${formatarBRL(tabela.limiteFaixa1)}: multiplique por 0,8, que são 80%: ${formatarBRL(contaFaixa)}.`,
          conta(salarioMedio, '×', 0.8),
        )
      : faixa === 2
        ? passo(
            'Valor da parcela',
            `Metade do que passa de ${formatarBRL(tabela.limiteFaixa1)}, mais ${formatarBRL(tabela.parcelaNoLimiteFaixa1)}, o valor fixo da faixa: ${formatarBRL(contaFaixa)}.`,
            acimaDaFaixa1,
            conta(acimaDaFaixa1.valor, '×', 0.5, '+', tabela.parcelaNoLimiteFaixa1),
          )
        : passo(
            'Valor da parcela',
            `Com média acima de ${formatarBRL(tabela.limiteFaixa2)}, não há conta: a parcela é o teto, ${formatarBRL(tabela.teto)}.`,
          ),
    ...(piso
      ? [
          passo(
            'Piso',
            `Deu menos que o salário mínimo, e a parcela nunca fica abaixo dele. Vale ${formatarBRL(salarioMinimo)}.`,
          ),
        ]
      : []),
    ...(temDireito
      ? [
          passo(
            'Total',
            `A parcela vezes o número de parcelas: ${formatarBRL(total)}.`,
            conta(valorParcela, '×', parcelas),
          ),
        ]
      : []),
  ]

  return {
    sucesso: true,
    dados: {
      resultado: valorParcela,
      rotuloResultado: temDireito
        ? `Valor de cada parcela (${parcelas} parcelas, total de ${formatarBRL(total)})`
        : 'Valor da parcela (sem direito nesta solicitação)',
      avisos,
      detalhamento,
      ...(temDireito
        ? {
            evolucao: {
              titulo: 'Parcela a parcela',
              colunas: [
                { chave: 'parcela', rotulo: 'Parcela', formato: 'integer' as const },
                { chave: 'valor', rotulo: 'Valor' },
                { chave: 'acumulado', rotulo: 'Recebido até aqui' },
              ],
              linhas: Array.from({ length: parcelas }, (_, i) => ({
                parcela: i + 1,
                valor: valorParcela,
                acumulado: arredondar(valorParcela * (i + 1)),
              })),
            },
          }
        : {}),
      ...comConferencia(passos),
      baseCalculo: `Média dos últimos 3 salários; até ${formatarBRL(tabela.limiteFaixa1)} × 0,8; até ${formatarBRL(tabela.limiteFaixa2)}, ${formatarBRL(tabela.parcelaNoLimiteFaixa1)} + excedente × 0,5; acima, ${formatarBRL(tabela.teto)}; nunca abaixo do salário mínimo`,
      fonteJuridica: 'Lei 7.998/1990, arts. 3º a 5º | Resolução CODEFAT 957/2022',
      dataReferencia: tabela.vigenciaInicio,
      dados: {
        temDireito,
        salarioMedio,
        faixa,
        piso,
        valorParcela,
        parcelas,
        total,
        mesesExigidos,
      },
    },
  }
}
