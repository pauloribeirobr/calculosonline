/**
 * Cálculo de horas extras.
 *
 * Base legal:
 *  - CLT art. 59: jornada máxima 8h/dia, 44h/semana, máx. 2h extras/dia
 *  - CLT art. 59 §1º: adicional mínimo de 50% em dias úteis
 *  - CF/88 art. 7º, XVI: adicional de 100% em domingos e feriados
 *  - CLT art. 73: adicional noturno de 20% (22h–5h)
 *  - CLT art. 73 §1º: hora noturna reduzida — 52min30s valem 1 hora
 *  - Lei 605/49 art. 7º "a" + Súmula 172 do TST: horas extras habituais
 *    refletem no descanso semanal remunerado (DSR)
 *  - CCT/ACT pode definir adicional maior — sempre prevalece o mais favorável
 */

import type { ErroValidacao, ItemDetalhamento, PassoConferencia, ResultadoOuErro } from '../types'
import {
  arredondar,
  conta,
  contaSoma,
  formatarBRL,
  hojeISO,
  numeroBR,
  passo,
  porcento,
  validarSalario,
} from '../utils'
import {
  MAX_LANCAMENTOS_HORAS as MAX_LANCAMENTOS_POR_DIA,
  formatarHorasMinutos,
  lerHorasPorDia,
} from '../tempo/horas'

// A leitura das horas nasceu aqui (F102) e mudou para `tempo/horas.ts` na F73.
export { MAX_LANCAMENTOS_POR_DIA, formatarHorasMinutos, lerHorasPorDia }

export type TipoHoraExtra = 'util' | 'domingo' | 'feriado' | 'noturna'
export type TipoJornada = '44h' | '40h' | '36h' | '30h' | 'personalizada'

/** Reflexo das horas extras no descanso semanal remunerado. */
export interface DsrParams {
  /** Dias úteis do mês (a base sobre a qual as horas extras se diluem). */
  diasUteis: number
  /** Domingos + feriados do mês (os dias de repouso a remunerar). */
  diasDescanso: number
}

export interface HoraExtraParams {
  salarioBruto: number
  /** Jornada contratual mensal — string conhecida ou número (em horas) */
  jornadaMensalHoras: TipoJornada | number
  quantidadeHoras: number
  /**
   * Minutos além das horas cheias (0–59). "1h30 de hora extra" é
   * `quantidadeHoras: 1` + `quantidadeMinutos: 30`.
   *
   * Existe porque ninguém tem "1,5 hora extra" no cartão de ponto — tem
   * "1h30". Obrigar a conversão mental para decimal é o atrito que os
   * concorrentes que rankeiam já removeram.
   */
  quantidadeMinutos?: number
  tipoHora: TipoHoraExtra
  /** Adicional negociado em CCT/ACT — ex.: 0.6 = 60% (sobrepõe o mínimo legal) */
  adicionalNegociado?: number
  /** Reflexo do DSR. Omitir = não calcular (o padrão histórico). */
  dsr?: DsrParams
  /**
   * Aplica a hora noturna reduzida (52min30s = 1h). Só faz sentido em
   * `tipoHora: 'noturna'`; ignorado nos demais.
   *
   * Fica opcional porque depende do que o usuário tem em mãos: quem lê o
   * cartão de ponto informa horas de relógio (e quer a redução aplicada);
   * quem lê o holerite já recebe horas noturnas convertidas.
   */
  horaNoturnaReduzida?: boolean
  /**
   * Horas extras de cada dia, como digitadas ("1h30 45min 2:15"). Quando vem, a soma substitui
   * `quantidadeHoras` e `quantidadeMinutos` (18/12/2026; leitura em `lerHorasPorDia`).
   */
  horasPorDia?: string
}

export interface HoraExtraResultado {
  valorTotal: number
  valorPorHora: number
  valorHoraNormal: number
  jornadaMensal: number
  adicionalAplicado: number
  /** Horas extras em decimal, já somados os minutos e a redução noturna. */
  horasTotais: number
  /** 0.2 quando `tipoHora` é noturna, 0 nos demais. */
  adicionalNoturnoAplicado: number
  /** Reflexo no DSR. 0 quando não solicitado. */
  valorDsr: number
  /** `valorTotal + valorDsr`. É este o número apresentado como resultado. */
  valorTotalComDsr: number
  /** Com `horasPorDia`: quantos lançamentos foram somados e o total em minutos. */
  diasSomados?: number
  minutosSomados?: number
}

const JORNADAS: Record<Exclude<TipoJornada, 'personalizada'>, number> = {
  '44h': 220,
  '40h': 200,
  '36h': 180,
  '30h': 150,
}

const ADICIONAIS_MINIMOS: Record<TipoHoraExtra, number> = {
  util: 0.5,
  domingo: 1.0,
  feriado: 1.0,
  noturna: 0.5,
}

const TIPO_LABEL: Record<TipoHoraExtra, string> = {
  util: 'dia útil (50%)',
  domingo: 'domingo (100%)',
  feriado: 'feriado (100%)',
  noturna: 'noturna (50%+)',
}

/** CLT art. 73: adicional noturno de 20% sobre a hora diurna. */
const ADICIONAL_NOTURNO = 0.2

/** CLT art. 73 §1º: a hora noturna dura 52min30s, não 60min. */
const MINUTOS_HORA_NOTURNA = 52.5

export function calcularHoraExtra(params: HoraExtraParams): ResultadoOuErro<HoraExtraResultado> {
  const erros: ErroValidacao[] = []
  const erroSalario = validarSalario(params.salarioBruto)
  if (erroSalario) erros.push(erroSalario)

  // Dia a dia: a soma dos lançamentos vira as horas e os minutos do mês.
  const somadas = params.horasPorDia !== undefined ? lerHorasPorDia(params.horasPorDia) : null
  const totalSomado = somadas ? somadas.minutos.reduce((t, m) => t + m, 0) : 0
  if (somadas) {
    if (somadas.invalidos.length > 0) {
      erros.push({
        campo: 'horasPorDia',
        mensagem: `Não entendi ${somadas.invalidos.map((t) => `"${t}"`).join(', ')}. Escreva cada dia como 1h30, 1:30, 45min ou 2h.`,
      })
    }
    if (somadas.acimaDe24h.length > 0) {
      erros.push({
        campo: 'horasPorDia',
        mensagem: `${somadas.acimaDe24h.map((t) => `"${t}"`).join(', ')} ${somadas.acimaDe24h.length > 1 ? 'passam' : 'passa'} de 24 horas num dia. Se eram minutos, escreva ${somadas.acimaDe24h[0]}min.`,
      })
    }
    if (somadas.minutos.length > MAX_LANCAMENTOS_POR_DIA) {
      erros.push({
        campo: 'horasPorDia',
        mensagem: `Use no máximo ${MAX_LANCAMENTOS_POR_DIA} lançamentos (dois por dia num mês de 31 dias).`,
      })
    }
  }

  const minutos = somadas ? totalSomado % 60 : (params.quantidadeMinutos ?? 0)
  if (!Number.isFinite(minutos) || minutos < 0 || minutos >= 60) {
    erros.push({
      campo: 'quantidadeMinutos',
      mensagem: 'Minutos devem estar entre 0 e 59',
    })
  }

  // Horas e minutos são validados juntos: "0h" é válido desde que haja
  // minutos, e vice-versa. O que não pode é o total ser zero.
  const horas = somadas
    ? Math.floor(totalSomado / 60)
    : Number.isFinite(params.quantidadeHoras)
      ? params.quantidadeHoras
      : 0
  const horasInformadas = horas + (Number.isFinite(minutos) ? minutos / 60 : 0)
  if (somadas && erros.length === 0 && totalSomado <= 0) {
    erros.push({ campo: 'horasPorDia', mensagem: 'Informe as horas extras de ao menos um dia' })
  } else if (!somadas && (horas < 0 || horasInformadas <= 0)) {
    erros.push({
      campo: 'quantidadeHoras',
      mensagem: 'Quantidade de horas deve ser maior que zero',
    })
  }

  if ((params.adicionalNegociado ?? 0) < 0) {
    erros.push({
      campo: 'adicionalNegociado',
      mensagem: 'Adicional negociado não pode ser negativo',
    })
  }

  if (params.dsr) {
    if (!Number.isFinite(params.dsr.diasUteis) || params.dsr.diasUteis <= 0) {
      erros.push({ campo: 'diasUteis', mensagem: 'Dias úteis devem ser maiores que zero' })
    }
    if (!Number.isFinite(params.dsr.diasDescanso) || params.dsr.diasDescanso < 0) {
      erros.push({
        campo: 'diasDescanso',
        mensagem: 'Domingos e feriados não podem ser negativos',
      })
    }
  }

  // Resolve jornada mensal
  let jornadaMensal: number
  if (typeof params.jornadaMensalHoras === 'number') {
    jornadaMensal = params.jornadaMensalHoras
  } else if (params.jornadaMensalHoras === 'personalizada') {
    erros.push({
      campo: 'jornadaMensalHoras',
      mensagem: 'Jornada personalizada exige passar o número de horas',
    })
    jornadaMensal = 0
  } else {
    jornadaMensal = JORNADAS[params.jornadaMensalHoras]
  }
  if (!Number.isFinite(jornadaMensal) || jornadaMensal <= 0) {
    if (typeof params.jornadaMensalHoras === 'number') {
      erros.push({ campo: 'jornadaMensalHoras', mensagem: 'Jornada mensal inválida' })
    }
  }

  if (erros.length > 0) return { sucesso: false, erros }

  const valorHoraNormal = params.salarioBruto / jornadaMensal

  const ehNoturna = params.tipoHora === 'noturna'
  const adicionalNoturnoAplicado = ehNoturna ? ADICIONAL_NOTURNO : 0

  // Hora noturna reduzida: 52min30s de relógio já valem 1 hora de pagamento,
  // então cada hora cheia trabalhada rende 60/52,5 ≈ 1,1429 hora paga.
  const fatorHoraReduzida = ehNoturna && params.horaNoturnaReduzida ? 60 / MINUTOS_HORA_NOTURNA : 1
  const horasTotais = arredondar(horasInformadas * fatorHoraReduzida)

  const adicionalMinimo = ADICIONAIS_MINIMOS[params.tipoHora]
  const adicionalAplicado = Math.max(adicionalMinimo, params.adicionalNegociado ?? 0)

  // O adicional noturno incide sobre a hora normal e a hora extra incide sobre
  // essa base já adicionada — por isso os fatores se multiplicam (1,2 × 1,5 =
  // 1,8) em vez de somar. Até 2026-08-27 o adicional noturno simplesmente não
  // era aplicado: o código cobrava 1,5× enquanto o conteúdo editorial da
  // página afirmava 1,8×, e o conteúdo é que estava certo.
  const valorPorHora = arredondar(
    valorHoraNormal * (1 + adicionalNoturnoAplicado) * (1 + adicionalAplicado),
  )
  const valorTotal = arredondar(valorPorHora * horasTotais)

  // DSR (Lei 605/49 art. 7º "a", Súmula 172 do TST): as horas extras do mês se
  // diluem pelos dias úteis e essa média é paga também nos dias de repouso.
  const valorDsr = params.dsr
    ? arredondar((valorTotal / params.dsr.diasUteis) * params.dsr.diasDescanso)
    : 0
  const valorTotalComDsr = arredondar(valorTotal + valorDsr)

  const rotuloQuantidade =
    minutos > 0 ? `${horas}h${String(minutos).padStart(2, '0')}` : `${horas}h`

  const detalhamento: ItemDetalhamento[] = []
  if (somadas) {
    const partes = somadas.minutos.map(formatarHorasMinutos)
    // Um lançamento só (ex.: "985min", o total do mês em minutos): a fórmula é a conversão.
    const lista =
      partes.length === 1
        ? `${somadas.minutos[0]} min`
        : partes.length > 10
          ? `${partes.slice(0, 10).join(' + ')} + …`
          : partes.join(' + ')
    detalhamento.push({
      descricao: `Horas extras somadas (${somadas.minutos.length} ${somadas.minutos.length === 1 ? 'dia' : 'dias'})`,
      valor: arredondar(totalSomado / 60),
      tipo: 'neutro',
      valorTexto: formatarHorasMinutos(totalSomado),
      formula: `${lista} = ${formatarHorasMinutos(totalSomado)}`,
    })
  }
  detalhamento.push(
    { descricao: 'Salário Bruto', valor: params.salarioBruto, tipo: 'neutro' },
    {
      descricao: 'Jornada Mensal',
      valor: jornadaMensal,
      tipo: 'neutro',
      formula: `${jornadaMensal}h/mês`,
    },
    {
      descricao: 'Valor da Hora Normal',
      valor: arredondar(valorHoraNormal),
      tipo: 'neutro',
      formula: `${formatarBRL(params.salarioBruto)} ÷ ${jornadaMensal}h`,
    },
  )

  if (adicionalNoturnoAplicado > 0) {
    detalhamento.push({
      descricao: 'Adicional Noturno (CLT art. 73)',
      valor: arredondar(adicionalNoturnoAplicado * 100),
      tipo: 'credito',
      formula: `${(adicionalNoturnoAplicado * 100).toFixed(0)}% sobre a hora diurna`,
    })
  }

  detalhamento.push(
    {
      descricao: `Adicional (${TIPO_LABEL[params.tipoHora]})`,
      valor: arredondar(adicionalAplicado * 100),
      tipo: 'credito',
      formula: `${(adicionalAplicado * 100).toFixed(0)}%`,
    },
    {
      descricao: 'Valor da Hora Extra',
      valor: valorPorHora,
      tipo: 'credito',
      formula:
        adicionalNoturnoAplicado > 0
          ? `${formatarBRL(arredondar(valorHoraNormal))} × ${(1 + adicionalNoturnoAplicado).toFixed(2)} × ${(1 + adicionalAplicado).toFixed(2)}`
          : `${formatarBRL(arredondar(valorHoraNormal))} × ${(1 + adicionalAplicado).toFixed(2)}`,
    },
  )

  if (fatorHoraReduzida > 1) {
    detalhamento.push({
      descricao: 'Hora Noturna Reduzida (CLT art. 73 §1º)',
      valor: horasTotais,
      tipo: 'neutro',
      formula: `${rotuloQuantidade} de relógio ÷ 52min30s = ${horasTotais}h pagas`,
    })
  }

  detalhamento.push({
    descricao: `Total (${rotuloQuantidade})`,
    valor: valorTotal,
    tipo: 'credito',
    formula: `${formatarBRL(valorPorHora)} × ${horasTotais}h`,
  })

  if (params.dsr) {
    detalhamento.push({
      descricao: 'Reflexo no DSR (Súmula 172 do TST)',
      valor: valorDsr,
      tipo: 'credito',
      formula: `${formatarBRL(valorTotal)} ÷ ${params.dsr.diasUteis} dias úteis × ${params.dsr.diasDescanso} de descanso`,
    })
    detalhamento.push({
      descricao: 'Total com DSR',
      valor: valorTotalComDsr,
      tipo: 'credito',
      formula: `${formatarBRL(valorTotal)} + ${formatarBRL(valorDsr)}`,
    })
  }

  const adicionalTexto = porcento(adicionalAplicado)
  const contaDasHoras = somadas
    ? conta(totalSomado, '÷', 60)
    : minutos > 0
      ? conta(minutos, '÷', 60, '+', horas)
      : null
  const conferencia: PassoConferencia[] = [
    passo(
      'Valor da hora extra',
      ehNoturna
        ? `Divida o salário pelas horas do mês (${numeroBR(jornadaMensal)}). Multiplique por 1,2, do adicional noturno, e pelo adicional de ${adicionalTexto}: ${formatarBRL(valorPorHora)}.`
        : `Divida o salário pelas horas do mês (${numeroBR(jornadaMensal)}) e some o adicional de ${adicionalTexto}: ${formatarBRL(valorPorHora)}.`,
      ehNoturna
        ? conta(
            params.salarioBruto,
            '÷',
            jornadaMensal,
            '×',
            1 + adicionalNoturnoAplicado,
            '×',
            1 + adicionalAplicado,
          )
        : conta(params.salarioBruto, '÷', jornadaMensal, '×', 1 + adicionalAplicado),
    ),
    ...(somadas && somadas.minutos.length > 1
      ? [passo('Horas somadas', 'Some todos os dias, em minutos.', contaSoma(somadas.minutos))]
      : []),
    ...(contaDasHoras || fatorHoraReduzida > 1
      ? [
          passo(
            'Horas em decimal',
            fatorHoraReduzida > 1
              ? `A hora noturna tem 52,5 minutos, então cada hora do relógio vale mais. Arredonde para 2 casas: ${numeroBR(horasTotais)}.`
              : `Divida os minutos por 60 e arredonde para 2 casas: ${numeroBR(horasTotais)}.`,
            ...(contaDasHoras ? [contaDasHoras] : []),
            ...(fatorHoraReduzida > 1
              ? [conta(contaDasHoras?.valor ?? horas, '×', 60, '÷', MINUTOS_HORA_NOTURNA)]
              : []),
          ),
        ]
      : []),
    passo(
      'Total das horas extras',
      `O valor de cada hora vezes as horas: ${formatarBRL(valorTotal)}.`,
      conta(valorPorHora, '×', horasTotais),
    ),
    ...(params.dsr
      ? [
          passo(
            'Reflexo no descanso (DSR)',
            `Divida pelos dias úteis (${params.dsr.diasUteis}) e multiplique pelos domingos e feriados (${params.dsr.diasDescanso}): ${formatarBRL(valorDsr)}.`,
            conta(valorTotal, '÷', params.dsr.diasUteis, '×', params.dsr.diasDescanso),
          ),
          passo(
            'Total com o DSR',
            `Some os dois: ${formatarBRL(valorTotalComDsr)}.`,
            conta(valorTotal, '+', valorDsr),
          ),
        ]
      : []),
  ]

  return {
    sucesso: true,
    dados: {
      resultado: valorTotalComDsr,
      detalhamento,
      conferencia,
      baseCalculo:
        '(Salário ÷ Jornada Mensal) × (1 + Adicional Noturno) × (1 + Adicional) × Horas Extras + DSR',
      fonteJuridica: 'CLT arts. 59 e 73 | CF/88 art. 7º, XVI | Súmula 172 do TST',
      dataReferencia: hojeISO(),
      dados: {
        valorTotal,
        valorPorHora,
        valorHoraNormal: arredondar(valorHoraNormal),
        jornadaMensal,
        adicionalAplicado,
        horasTotais,
        adicionalNoturnoAplicado,
        valorDsr,
        valorTotalComDsr,
        ...(somadas ? { diasSomados: somadas.minutos.length, minutosSomados: totalSomado } : {}),
      },
    },
  }
}
