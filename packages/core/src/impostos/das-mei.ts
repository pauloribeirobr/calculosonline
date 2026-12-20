/**
 * Cálculo do DAS-MEI (Documento de Arrecadação Simplificada).
 *
 * Base legal:
 *  - LC 123/2006 art. 18-A: regime do Microempreendedor Individual
 *  - Resolução CGSN 140/2018: valores fixos do DAS
 *  - LC 155/2016: limite anual de R$ 81.000 (até 31/12/2026)
 *  - LC 238/2026: limite de R$ 110.000 em 2027 (art. 2º) e R$ 140.000 a partir de 2028 (arts. 1º e 10)
 *  - LC 214/2025, Anexo XXIII (Anexo VII da LC 123): CBS de R$ 0,994 e IBS de R$ 0,006 em 2027 e 2028
 *
 * ICMS e ISS seguem por atividade em 2027 (decisão do Paulo, 18/12/2026). A redação nova da LC 123
 * (art. 18-A, §3º, V, "e") e da Resolução CGSN 140 (art. 101, V) perdeu o "caso seja contribuinte", e o
 * anexo traz um total único de R$ 7,00. Até o PGMEI de 2027 mostrar a guia, o resultado leva um aviso.
 */

import type {
  ErroValidacao,
  ItemDetalhamento,
  PassoConferencia,
  ResultadoOuErro,
} from '../types'
import { getTabelasDoDia } from '../tabelas'
import { arredondar, conta, contaSoma, formatarBRL, hojeISO, passo } from '../utils'

export type AtividadeMEI = 'comercio' | 'industria' | 'servico' | 'comercio_servico'

export interface DASMEIParams {
  atividadePrincipal: AtividadeMEI
  /** Faturamento anual para verificar se permanece dentro do limite MEI */
  faturamentoAnual?: number
  /** Dia que escolhe o salário mínimo e as regras do MEI ("AAAA-MM-DD"). Padrão: hoje, em Brasília. */
  data?: string
}

export interface DASMEIResultado {
  inss: number
  icms: number
  iss: number
  /** CBS + IBS, valor fixo somado ao DAS desde 01/01/2027 (0 antes disso) */
  cbsIbs: number
  total: number
  dentroLimite: boolean
  tetoAnual: number
  tetoMensal: number
}

export const ICMS_FIXO = 1.0
export const ISS_FIXO = 5.0

export interface RegrasMEI {
  /** Primeiro ano em que a regra vale */
  desde: number
  tetoAnual: number
  cbs: number
  ibs: number
}

/**
 * Da mais recente para a mais antiga. Em 2029 o anexo da LC 214 volta a mudar (ICMS de R$ 0,90, ISS de
 * R$ 4,50, CBS de R$ 1,00 e IBS de R$ 0,20): acrescentar a linha e tirar ICMS e ISS das constantes.
 */
export const REGRAS_MEI: readonly RegrasMEI[] = [
  { desde: 2028, tetoAnual: 140000, cbs: 0.994, ibs: 0.006 },
  { desde: 2027, tetoAnual: 110000, cbs: 0.994, ibs: 0.006 },
]

const REGRAS_MEI_ATE_2026: RegrasMEI = { desde: 2018, tetoAnual: 81000, cbs: 0, ibs: 0 }

export function getRegrasMEI(ano: number): RegrasMEI {
  return REGRAS_MEI.find((r) => ano >= r.desde) ?? REGRAS_MEI_ATE_2026
}

export function calcularDASMEI(params: DASMEIParams): ResultadoOuErro<DASMEIResultado> {
  const erros: ErroValidacao[] = []
  if ((params.faturamentoAnual ?? 0) < 0) {
    erros.push({
      campo: 'faturamentoAnual',
      mensagem: 'Faturamento anual não pode ser negativo',
    })
  }
  if (erros.length > 0) return { sucesso: false, erros }

  const data = params.data ?? hojeISO()
  const ano = Number(data.slice(0, 4))
  const regras = getRegrasMEI(ano)
  const tabelas = getTabelasDoDia(data)
  const sm = tabelas.salarioMinimo
  const inss = arredondar(sm * 0.05)

  let icms = 0
  let iss = 0
  if (params.atividadePrincipal === 'comercio' || params.atividadePrincipal === 'industria') {
    icms = ICMS_FIXO
  } else if (params.atividadePrincipal === 'servico') {
    iss = ISS_FIXO
  } else {
    // comercio_servico — ambos
    icms = ICMS_FIXO
    iss = ISS_FIXO
  }

  const cbsIbs = arredondar(regras.cbs + regras.ibs)
  const total = arredondar(inss + icms + iss + cbsIbs)
  const dentroLimite = (params.faturamentoAnual ?? 0) <= regras.tetoAnual
  const minimoProvisorio = ano > 2026 && tabelas.vigenciaInicio < `${ano}-01-01`

  const detalhamento: ItemDetalhamento[] = [
    {
      descricao: 'INSS (5% do Salário Mínimo)',
      valor: inss,
      tipo: 'debito',
      formula: `5% × ${formatarBRL(sm)}`,
    },
    ...(icms > 0
      ? [{ descricao: 'ICMS (fixo)', valor: icms, tipo: 'debito' as const }]
      : []),
    ...(iss > 0 ? [{ descricao: 'ISS (fixo)', valor: iss, tipo: 'debito' as const }] : []),
    ...(cbsIbs > 0
      ? [
          {
            descricao: 'CBS + IBS (fixo)',
            valor: cbsIbs,
            tipo: 'debito' as const,
            formula: 'R$ 0,994 de CBS + R$ 0,006 de IBS',
          },
        ]
      : []),
    { descricao: 'Total DAS mensal', valor: total, tipo: 'debito' },
    { descricao: `Teto anual MEI em ${ano}`, valor: regras.tetoAnual, tipo: 'neutro' },
    ...(params.faturamentoAnual !== undefined
      ? [
          {
            descricao: dentroLimite
              ? 'Dentro do limite MEI'
              : 'ATENÇÃO: faturamento acima do teto MEI',
            valor: params.faturamentoAnual,
            tipo: dentroLimite ? ('neutro' as const) : ('debito' as const),
          },
        ]
      : []),
  ]

  const avisos: string[] = []
  if (minimoProvisorio) {
    avisos.push(
      `O salário mínimo de ${ano} ainda não entrou na conta, que usa o de ${tabelas.vigenciaInicio.slice(0, 4)} (${formatarBRL(sm)}). O INSS do DAS sobe junto com o mínimo novo.`,
    )
  }
  if (cbsIbs > 0) {
    avisos.push(
      'Mantivemos o ICMS só para comércio e indústria e o ISS só para serviços, como em 2026. A lei nova não repete essa separação: confira o valor da sua guia no PGMEI.',
    )
  }

  const fixos = [
    ...(icms > 0 ? [{ nome: 'o ICMS', valor: icms }] : []),
    ...(iss > 0 ? [{ nome: 'o ISS', valor: iss }] : []),
    ...(cbsIbs > 0 ? [{ nome: 'CBS e IBS', valor: cbsIbs }] : []),
  ]
  const conferencia: PassoConferencia[] = [
    passo('INSS', `5% do salário mínimo: ${formatarBRL(inss)}.`, conta(sm, '×', 0.05)),
    passo(
      'Total do DAS',
      `Some os valores fixos: ${fixos.map((f) => `${f.nome} (${formatarBRL(f.valor)})`).join(', ')}. Total: ${formatarBRL(total)}.`,
      contaSoma([inss, ...fixos.map((f) => f.valor)]),
    ),
  ]

  return {
    sucesso: true,
    dados: {
      resultado: total,
      detalhamento,
      ...(avisos.length > 0 ? { avisos } : {}),
      conferencia,
      baseCalculo:
        'INSS 5% SM + ICMS R$1 (comércio/indústria) + ISS R$5 (serviços)' +
        (cbsIbs > 0 ? ' + CBS/IBS R$1' : ''),
      fonteJuridica:
        'LC 123/2006 art. 18-A | Resolução CGSN 140/2018' +
        (cbsIbs > 0 ? ' | LC 214/2025, Anexo XXIII | LC 238/2026' : ''),
      dataReferencia: tabelas.vigenciaInicio,
      dados: {
        inss,
        icms,
        iss,
        cbsIbs,
        total,
        dentroLimite,
        tetoAnual: regras.tetoAnual,
        tetoMensal: arredondar(regras.tetoAnual / 12),
      },
    },
  }
}
