/**
 * Abono salarial (PIS/Pasep): quem tem direito, quanto recebe e quando
 * (Raio-X de 17/12/2026, proposta 2; F100).
 *
 * Base legal (conferida no texto oficial em 17/12/2026):
 *  - Constituição, art. 239, §3º e §3º-A (EC 135/2024): limite de 2 salários
 *    mínimos do ano-base do pagamento de 2025 (R$ 2.640), corrigido pelo INPC
 *    a partir de 2026, nunca abaixo de 1,5 salário mínimo.
 *  - Lei 7.998/1990, art. 9º: 1/12 do salário mínimo vigente na data do
 *    pagamento por mês trabalhado no ano-base (§2º); 15 dias ou mais contam
 *    como mês (§3º); valor em reais inteiros, arredondado para cima (§4º);
 *    ao menos 30 dias trabalhados no ano-base (inciso I).
 *  - Calendário, limite e requisitos de cada ano: notícia do MTE (a de 2027,
 *    ano-base 2025, saiu em 09/12/2026).
 *
 * **O mínimo é o do ano do pagamento.** Enquanto o decreto do ano não sai, a
 * conta usa o último conhecido e avisa (`minimoProvisorio`): pela decisão do
 * Paulo de 17/12/2026, a página foi ao ar com o mínimo de 2026 e o aviso, e
 * troca sozinha quando `TABELAS_2027` entrar em `tabelas/index.ts`.
 */

import type {
  ErroValidacao,
  ItemDetalhamento,
  PassoConferencia,
  ResultadoOuErro,
} from '../types'
import { getTabelasDoDia } from '../tabelas'
import { arredondar, comConferencia, conta, formatarBRL, passo } from '../utils'

/** Grupos de mês de nascimento do calendário (os meses de cada data de pagamento). */
export type GrupoNascimentoAbono = '1' | '2' | '3-4' | '5-6' | '7-8' | '9-10' | '11-12'

export interface CalendarioAbono {
  /** Ano em que o abono é pago. */
  anoPagamento: number
  /** Ano trabalhado que dá o direito. */
  anoBase: number
  /** Remuneração média mensal máxima no ano-base (R$). */
  limiteMedia: number
  /** Data de pagamento (ISO) por grupo de mês de nascimento. */
  pagamento: Record<GrupoNascimentoAbono, string>
  /** Último dia para sacar (ISO). */
  prazoSaque: string
  fonte: string
  fonteUrl: string
}

/**
 * Calendários conhecidos. **O de 2028 (ano-base 2026) sai em dezembro de
 * 2027**: acrescentar com o limite e as datas publicados pelo MTE.
 */
export const CALENDARIOS_ABONO: CalendarioAbono[] = [
  {
    anoPagamento: 2027,
    anoBase: 2025,
    limiteMedia: 2874.0,
    pagamento: {
      '1': '2027-02-15',
      '2': '2027-03-15',
      '3-4': '2027-04-15',
      '5-6': '2027-05-17',
      '7-8': '2027-06-15',
      '9-10': '2027-07-15',
      '11-12': '2027-08-16',
    },
    prazoSaque: '2027-12-30',
    fonte: 'MTE, calendário do abono salarial 2027 (divulgado em 09/12/2026)',
    fonteUrl:
      'https://www.gov.br/trabalho-e-emprego/pt-br/noticias-e-conteudo/2026/dezembro/abono-salarial-2027-comeca-a-ser-pago-em-15-de-fevereiro-a-25-4-milhoes-de-trabalhadores',
  },
]

/** O calendário mais recente (o do próximo pagamento). */
export function getCalendarioAbono(
  calendarios: CalendarioAbono[] = CALENDARIOS_ABONO,
): CalendarioAbono {
  return calendarios.reduce((a, b) => (b.anoPagamento > a.anoPagamento ? b : a))
}

/**
 * Valor do abono: 1/12 do mínimo por mês, em reais inteiros arredondados
 * para cima (Lei 7.998/1990, art. 9º, §§ 2º e 4º). Com R$ 1.621: 1 mês =
 * R$ 136 (135,08 → 136); 12 meses = R$ 1.621.
 */
export function valorAbonoSalarial(salarioMinimo: number, meses: number): number {
  // Arredonda a centavos antes do teto, para 1.621 × 12 ÷ 12 não virar 1.622 por erro de ponto flutuante.
  return Math.ceil(arredondar((salarioMinimo * meses) / 12))
}

export interface AbonoSalarialParams {
  /** Meses trabalhados com carteira no ano-base (15 dias ou mais contam como mês). */
  mesesTrabalhados: number
  /** Remuneração média mensal no ano-base (R$). */
  mediaMensal: number
  /** Inscrito no PIS/Pasep há 5 anos ou mais. */
  pisCincoAnos: 'sim' | 'nao'
  mesNascimento: GrupoNascimentoAbono
}

export interface AbonoSalarialResultado {
  temDireito: boolean
  valor: number
  salarioMinimo: number
  /** O mínimo do ano do pagamento ainda não foi publicado; a conta usa o último conhecido. */
  minimoProvisorio: boolean
  dataPagamento: string
  anoPagamento: number
  anoBase: number
  limiteMedia: number
}

const NOME_GRUPO: Record<GrupoNascimentoAbono, string> = {
  '1': 'janeiro',
  '2': 'fevereiro',
  '3-4': 'março e abril',
  '5-6': 'maio e junho',
  '7-8': 'julho e agosto',
  '9-10': 'setembro e outubro',
  '11-12': 'novembro e dezembro',
}

function dataBR(iso: string): string {
  const [a, m, d] = iso.split('-')
  return `${d}/${m}/${a}`
}

export function calcularAbonoSalarial(
  params: AbonoSalarialParams,
  calendario: CalendarioAbono = getCalendarioAbono(),
): ResultadoOuErro<AbonoSalarialResultado> {
  const erros: ErroValidacao[] = []
  if (
    !Number.isFinite(params.mesesTrabalhados) ||
    params.mesesTrabalhados < 0 ||
    params.mesesTrabalhados > 12
  ) {
    erros.push({ campo: 'mesesTrabalhados', mensagem: 'Informe de 0 a 12 meses' })
  }
  if (!Number.isFinite(params.mediaMensal) || params.mediaMensal <= 0) {
    erros.push({ campo: 'mediaMensal', mensagem: 'Informe a média mensal do ano' })
  }
  if (params.pisCincoAnos !== 'sim' && params.pisCincoAnos !== 'nao') {
    erros.push({ campo: 'pisCincoAnos', mensagem: 'Responda se tem PIS há 5 anos ou mais' })
  }
  if (!(params.mesNascimento in NOME_GRUPO)) {
    erros.push({ campo: 'mesNascimento', mensagem: 'Escolha o mês de nascimento' })
  }
  if (erros.length > 0) return { sucesso: false, erros }

  const { anoPagamento, anoBase, limiteMedia } = calendario
  const meses = Math.floor(params.mesesTrabalhados)
  const dataPagamento = calendario.pagamento[params.mesNascimento]
  // O mínimo do dia do pagamento; sem a tabela daquele ano, `getTabelasDoDia` devolve a mais recente.
  const tabelas = getTabelasDoDia(dataPagamento)
  const salarioMinimo = tabelas.salarioMinimo
  const minimoProvisorio = tabelas.vigenciaInicio < `${anoPagamento}-01-01`

  const motivos: string[] = []
  if (meses < 1) motivos.push(`não houve trabalho com carteira em ${anoBase} (o mínimo é 30 dias no ano)`)
  if (params.mediaMensal > limiteMedia) {
    motivos.push(
      `a média de ${formatarBRL(params.mediaMensal)} passa do limite de ${formatarBRL(limiteMedia)} por mês em ${anoBase}`,
    )
  }
  if (params.pisCincoAnos === 'nao') motivos.push('o PIS/Pasep precisa ter 5 anos ou mais')
  const temDireito = motivos.length === 0
  const valor = valorAbonoSalarial(salarioMinimo, Math.max(meses, 0))

  const rotuloMinimo = minimoProvisorio
    ? `Salário mínimo usado (o de ${tabelas.vigenciaInicio.slice(0, 4)}; o de ${anoPagamento} ainda não saiu)`
    : `Salário mínimo de ${anoPagamento}`

  const detalhamento: ItemDetalhamento[] = [
    {
      descricao: `Meses trabalhados em ${anoBase}`,
      valor: meses,
      tipo: 'neutro',
      valorTexto: `${meses} ${meses === 1 ? 'mês' : 'meses'}`,
    },
    { descricao: rotuloMinimo, valor: salarioMinimo, tipo: 'neutro' },
    {
      descricao: temDireito ? `Abono salarial ${anoPagamento}` : 'Valor pelos meses (sem direito)',
      valor: temDireito ? valor : 0,
      tipo: temDireito ? 'credito' : 'neutro',
      formula: `${formatarBRL(salarioMinimo)} × ${meses} ÷ 12, arredondado para o real acima`,
      ...(temDireito ? {} : { valorTexto: `${formatarBRL(valor)} se tivesse direito` }),
    },
    {
      descricao: 'Data do pagamento',
      valor: 0,
      tipo: 'neutro',
      valorTexto: `${dataBR(dataPagamento)} (nascidos em ${NOME_GRUPO[params.mesNascimento]})`,
    },
    {
      descricao: 'Prazo para sacar',
      valor: 0,
      tipo: 'neutro',
      valorTexto: `até ${dataBR(calendario.prazoSaque)}`,
    },
  ]

  const avisos: string[] = []
  if (!temDireito) avisos.push(`Sem direito ao abono de ${anoPagamento}: ${motivos.join('; ')}.`)
  if (minimoProvisorio) {
    avisos.push(
      `O salário mínimo de ${anoPagamento} ainda não foi publicado. A conta usa o de ${tabelas.vigenciaInicio.slice(0, 4)} (${formatarBRL(salarioMinimo)}); o abono é pago com o mínimo em vigor no dia do pagamento, então o valor sobe quando o mínimo novo sair.`,
    )
  }
  avisos.push(
    'A empresa precisa ter informado o seu vínculo no eSocial. A consulta oficial do valor e da data abre no início de fevereiro, no aplicativo Carteira de Trabalho Digital e no gov.br.',
    'Quem trabalhou no setor privado recebe pelo PIS; servidor público, pelo Pasep. As datas são as mesmas.',
  )

  const passos: PassoConferencia[] = temDireito
    ? [
        passo(
          'Valor do abono',
          `O salário mínimo vezes os meses trabalhados (${meses}), dividido por 12. O abono é pago em reais inteiros, arredondados para cima. Dá ${formatarBRL(valor)}.`,
          conta(salarioMinimo, '×', meses, '÷', 12),
        ),
      ]
    : []

  return {
    sucesso: true,
    dados: {
      resultado: temDireito ? valor : 0,
      rotuloResultado: temDireito
        ? `Abono salarial ${anoPagamento}, pago em ${dataBR(dataPagamento)}${minimoProvisorio ? ` (com o mínimo de ${tabelas.vigenciaInicio.slice(0, 4)})` : ''}`
        : `Sem direito ao abono salarial ${anoPagamento}`,
      ...(temDireito ? {} : { resultadoTexto: 'Sem direito' }),
      avisos,
      detalhamento,
      ...comConferencia(passos),
      baseCalculo: `1/12 do salário mínimo por mês trabalhado em ${anoBase}, em reais inteiros arredondados para cima; média de até ${formatarBRL(limiteMedia)} por mês; PIS/Pasep há 5 anos ou mais`,
      fonteJuridica: 'Constituição, art. 239, §3º (EC 135/2024) | Lei 7.998/1990, art. 9º',
      dataReferencia: tabelas.vigenciaInicio,
      dados: {
        temDireito,
        valor: temDireito ? valor : 0,
        salarioMinimo,
        minimoProvisorio,
        dataPagamento,
        anoPagamento,
        anoBase,
        limiteMedia,
      },
    },
  }
}
