/**
 * Aritmética de horas (F73): somar e subtrair, medir o tempo entre dois
 * horários e converter hora em decimal.
 *
 * **Por que existe.** `calculadora de horas` tem 165 mil buscas/mês com KD 19
 * (Semrush, 22/09/2026), e a página de hora extra já recebia essas buscas sem
 * ter o que entregar (ver `lerHorasPorDia`, que nasceu lá na F102 e mudou para
 * cá na F73).
 *
 * **Tudo em minutos inteiros.** Somar horas em decimal acumula erro (1h20 é
 * 1,3333…), e o erro aparece justamente no total do mês. O decimal só existe na
 * saída, arredondado a duas casas.
 */

import { type ContaConferencia, conta, contaSoma, numeroBR, passo } from '../utils'
import type { ErroValidacao, ItemDetalhamento, PassoConferencia, ResultadoOuErro } from '../types'

const MINUTOS_DIA = 24 * 60

/** Lançamentos por conta: dois por dia num mês de 31 dias. */
export const MAX_LANCAMENTOS_HORAS = 62

/* -------------------------------------------------------------------------
 * Leitura
 * ---------------------------------------------------------------------- */

export interface HorasPorDiaLidas {
  /** Minutos de cada lançamento, na ordem digitada. */
  minutos: number[]
  /** Trechos que não deu para ler, como foram digitados. */
  invalidos: string[]
  /** Números sem unidade acima do limite (por padrão, 24: um dia não tem tanto). */
  acimaDe24h: string[]
}

/** "1.5" ou "1,3333" → 1.5 / 1.3333. */
function decimal(inteiro: string | undefined, fracao: string | undefined): number {
  return Number(`${inteiro}.${fracao ?? 0}`)
}

/**
 * Lê horas como a pessoa as tem no cartão de ponto (F102, 18/12/2026).
 *
 * **O que aceita**, separado por espaço, ponto e vírgula, "+" ou quebra de linha: `1:30`,
 * `1h30`, `1h30min`, `1 hora e 30`, `45min`, `45 minutos`, `2h`, e número sem unidade como
 * horas (`2`, `1,5`). Número sem unidade acima de `limiteSemUnidade` vira erro, porque quem
 * digita "30" quase sempre quis dizer 30 minutos. O conversor passa `Infinity`: lá, "175,5"
 * é o total do mês em decimal.
 */
export function lerHorasPorDia(texto: string, limiteSemUnidade = 24): HorasPorDiaLidas {
  const normalizado = texto
    .toLowerCase()
    .replace(/(\d)\s*(?:horas|hora|hrs|hr)\b/g, '$1h')
    .replace(/(\d)\s*(?:minutos|minuto|mins|min)\b/g, '$1m')
    .replace(/(\d)\s+(h|m)\b/g, '$1$2')
    // "1h e 30" e "1h 30m" são um dia só; "1h 30" não (o 30 sem unidade vira erro, abaixo).
    .replace(/h\s*e\s*(\d{1,2})(?!\d)/g, 'h$1')
    .replace(/h\s+(\d{1,2}m)\b/g, 'h$1')
    .replace(/,\s+/g, ' ')
  const trechos = normalizado.split(/[\s;+\n]+/).filter((t) => t !== '')
  const minutos: number[] = []
  const invalidos: string[] = []
  const acimaDe24h: string[] = []
  for (const t of trechos) {
    let m: RegExpMatchArray | null
    if ((m = t.match(/^(\d{1,4}):([0-5]\d)$/))) {
      minutos.push(Number(m[1]) * 60 + Number(m[2]))
    } else if ((m = t.match(/^(\d{1,4})h(?:([0-5]?\d)m?)?$/))) {
      minutos.push(Number(m[1]) * 60 + Number(m[2] ?? 0))
    } else if ((m = t.match(/^(\d{1,6})m$/))) {
      minutos.push(Number(m[1]))
    } else if (
      // Com vírgula, até 4 casas (8,3333 sai de planilha); com ponto, até 2, porque "1.500" pode
      // ser mil e quinhentos.
      (m = t.match(/^(\d{1,4}),(\d{1,4})(h)?$/) ?? t.match(/^(\d{1,4})\.(\d{1,2})(h)?$/)) ||
      (m = t.match(/^(\d{1,4})$/))
    ) {
      const horas = decimal(m[1], m[2])
      if (!m[3] && horas > limiteSemUnidade) acimaDe24h.push(t)
      else minutos.push(Math.round(horas * 60))
    } else {
      invalidos.push(t)
    }
  }
  return { minutos, invalidos, acimaDe24h }
}

export interface ContaDeHorasLida {
  /** Minutos de cada parcela, com o sinal: `8h - 1h30` vira `[480, -90]`. */
  parcelas: number[]
  invalidos: string[]
  acimaDe24h: string[]
}

/**
 * Lê uma conta de horas com sinal: "8h30 + 7h45 - 1h15".
 *
 * O sinal vale só para a hora seguinte: numa lista separada por espaço ou por
 * linha, "8h -1h 6h" subtrai a 1h e soma as 6h.
 */
export function lerContaDeHoras(texto: string): ContaDeHorasLida {
  const normalizado = texto
    .toLowerCase()
    // Hífen tipográfico, travessão e sinal de menos chegam colados de planilha e de celular.
    .replace(/[\u2010-\u2015\u2212]/g, '-')
    .replace(/\bmenos\b/g, '-')
    .replace(/\bmais\b/g, '+')
  const conta: ContaDeHorasLida = { parcelas: [], invalidos: [], acimaDe24h: [] }
  normalizado.split('-').forEach((trecho, i) => {
    const lido = lerHorasPorDia(trecho)
    conta.invalidos.push(...lido.invalidos)
    conta.acimaDe24h.push(...lido.acimaDe24h)
    lido.minutos.forEach((m, j) => conta.parcelas.push(i > 0 && j === 0 ? -m : m))
  })
  return conta
}

/**
 * Lê um horário do relógio e devolve os minutos desde a meia-noite: `08:30`,
 * `8h30`, `8h`, `8` e `0830` (no celular, os dois-pontos estão noutro teclado).
 * `24:00` vale como fim do dia. `null` quando não é um horário.
 */
export function lerHorario(texto: string): number | null {
  const t = texto
    .trim()
    .toLowerCase()
    .replace(/\s*(?:horas|hora|hrs|hr|h)\s*(?:e\s*)?/, 'h')
    .replace(/\s*(?:minutos|min|m)$/, '')
  const m =
    t.match(/^(\d{1,2})[:h.]([0-5]\d)$/) ??
    t.match(/^(\d{1,2})([0-5]\d)$/) ??
    t.match(/^(\d{1,2})h?$/)
  if (!m) return null
  const total = Number(m[1]) * 60 + Number(m[2] ?? 0)
  return total <= MINUTOS_DIA ? total : null
}

/* -------------------------------------------------------------------------
 * Escrita
 * ---------------------------------------------------------------------- */

/** "16h25", "0h45", "2h"; negativo com o sinal na frente: "−1h15". */
export function formatarHorasMinutos(totalMinutos: number): string {
  const abs = Math.abs(totalMinutos)
  const h = Math.floor(abs / 60)
  const m = abs % 60
  const sinal = totalMinutos < 0 ? '−' : ''
  return m > 0 ? `${sinal}${h}h${String(m).padStart(2, '0')}` : `${sinal}${h}h`
}

/** "08:30". Passa da meia-noite sem acusar: 1.500 minutos são 01:00. */
export function formatarHorario(minutos: number): string {
  const doDia = ((minutos % MINUTOS_DIA) + MINUTOS_DIA) % MINUTOS_DIA
  const dois = (n: number) => String(n).padStart(2, '0')
  return `${dois(Math.floor(doDia / 60))}:${dois(doDia % 60)}`
}

/** Minutos → horas em decimal com duas casas: 450 → 7,5. */
export function minutosParaDecimal(minutos: number): number {
  return Math.round((minutos / 60) * 100) / 100
}

/** "7,50 horas". Escrito à mão, sem ICU, como em `datas.ts`. */
function textoDecimal(minutos: number): string {
  const [inteiro = '0', fracao = '00'] = Math.abs(minutosParaDecimal(minutos)).toFixed(2).split('.')
  const milhar = inteiro.replace(/\B(?=(\d{3})+$)/g, '.')
  return `${minutos < 0 ? '−' : ''}${milhar},${fracao} horas`
}

function textoMinutos(minutos: number): string {
  const abs = String(Math.abs(minutos)).replace(/\B(?=(\d{3})+$)/g, '.')
  return `${minutos < 0 ? '−' : ''}${abs} ${Math.abs(minutos) === 1 ? 'minuto' : 'minutos'}`
}

/** "1 dia e 2h15". Só a partir de 24h, que é quando ajuda. */
function textoDias(minutos: number): string {
  const abs = Math.abs(minutos)
  const dias = Math.floor(abs / MINUTOS_DIA)
  const resto = abs % MINUTOS_DIA
  const nome = `${dias} ${dias === 1 ? 'dia' : 'dias'}`
  return `${minutos < 0 ? '−' : ''}${resto > 0 ? `${nome} e ${formatarHorasMinutos(resto)}` : nome}`
}

/* -------------------------------------------------------------------------
 * Cálculo
 * ---------------------------------------------------------------------- */

export type ModoCalculoHoras = 'somar' | 'diferenca' | 'converter'

export interface CalculoHorasParams {
  modo: ModoCalculoHoras
  /** Modo `somar`: "8h30 + 7h45 - 1h15". */
  conta?: string
  /** Modo `diferenca`: horário de início e de fim, "08:00". */
  horaInicial?: string
  horaFinal?: string
  /** Modo `diferenca`: pausa a descontar, em minutos. */
  intervaloMinutos?: number
  /** Modo `converter`: uma hora em qualquer formato ("7h30", "7,5", "450min"). */
  valor?: string
}

export interface CalculoHorasResultado {
  modo: ModoCalculoHoras
  /** O resultado em minutos inteiros, com sinal. */
  totalMinutos: number
  /** O mesmo em horas decimais, com duas casas. */
  horasDecimais: number
  /** Quantas horas entraram na conta (modo `somar`). */
  lancamentos: number
  /** `true` quando o fim cai no dia seguinte ao do início. */
  viraODia: boolean
}

function errosDeLeitura(
  campo: string,
  lido: { invalidos: string[]; acimaDe24h: string[] },
): ErroValidacao[] {
  const erros: ErroValidacao[] = []
  const citar = (lista: string[]) => lista.map((t) => `"${t}"`).join(', ')
  if (lido.invalidos.length > 0) {
    erros.push({
      campo,
      mensagem: `Não entendi ${citar(lido.invalidos)}. Escreva cada hora como 1h30, 1:30, 45min ou 2h.`,
    })
  }
  if (lido.acimaDe24h.length > 0) {
    const t = lido.acimaDe24h[0]
    erros.push({
      campo,
      mensagem: `${citar(lido.acimaDe24h)}: são horas ou minutos? Escreva ${t}h ou ${t}min.`,
    })
  }
  return erros
}

/** "8h30" → "8 × 60 + 30 = 510". Menos de 1 hora já está em minutos. */
function contaEmMinutos(minutos: number): ContaConferencia | null {
  const abs = Math.abs(minutos)
  const h = Math.floor(abs / 60)
  if (h === 0) return null
  return abs % 60 > 0 ? conta(h, '×', 60, '+', abs % 60) : conta(h, '×', 60)
}

export function calcularHoras(params: CalculoHorasParams): ResultadoOuErro<CalculoHorasResultado> {
  const falha = (erros: ErroValidacao[]) => ({ sucesso: false as const, erros })
  const detalhamento: ItemDetalhamento[] = []
  const avisos: string[] = []
  let totalMinutos: number
  let lancamentos = 1
  let viraODia = false
  let rotulo: string
  let baseCalculo: string
  const passosMinutos: PassoConferencia[] = []

  if (params.modo === 'somar') {
    const lido = lerContaDeHoras(params.conta ?? '')
    const erros = errosDeLeitura('conta', lido)
    if (erros.length === 0 && lido.parcelas.length === 0) {
      erros.push({
        campo: 'conta',
        mensagem: 'Escreva as horas da conta, como 8h30 + 7h45 - 1h15.',
      })
    }
    if (lido.parcelas.length > MAX_LANCAMENTOS_HORAS) {
      erros.push({
        campo: 'conta',
        mensagem: `Use no máximo ${MAX_LANCAMENTOS_HORAS} horas por conta.`,
      })
    }
    if (erros.length > 0) return falha(erros)

    const { parcelas } = lido
    lancamentos = parcelas.length
    const somadas = parcelas.filter((p) => p >= 0)
    const tiradas = parcelas.filter((p) => p < 0)
    const soma = (lista: number[]) => lista.reduce((t, p) => t + p, 0)
    totalMinutos = soma(parcelas)
    rotulo = 'Total de horas'
    baseCalculo = 'Soma em minutos; cada 60 minutos viram 1 hora'
    const emMinutos = parcelas
      .slice(0, 10)
      .map(contaEmMinutos)
      .filter((c): c is ContaConferencia => c !== null)
    if (emMinutos.length > 0) {
      passosMinutos.push(
        passo(
          'Tudo em minutos',
          `As horas vezes 60, mais os minutos.${parcelas.length > 10 ? ' Faça o mesmo com as outras.' : ''}`,
          ...emMinutos,
        ),
      )
    }
    if (parcelas.length > 1) {
      passosMinutos.push(
        passo('A conta em minutos', 'Some e subtraia na ordem.', contaSoma(parcelas)),
      )
    }

    const escrever = (lista: number[]) =>
      lista
        .slice(0, 10)
        .map((p) => formatarHorasMinutos(Math.abs(p)))
        .join(' + ') + (lista.length > 10 ? ' + …' : '')
    if (somadas.length > 0) {
      detalhamento.push({
        descricao: `Horas somadas (${somadas.length})`,
        valor: minutosParaDecimal(soma(somadas)),
        tipo: 'credito',
        valorTexto: formatarHorasMinutos(soma(somadas)),
        formula: escrever(somadas),
      })
    }
    if (tiradas.length > 0) {
      detalhamento.push({
        descricao: `Horas subtraídas (${tiradas.length})`,
        // Sem sinal: quem põe o "−" da linha de débito é o `CalculatorResult`.
        valor: minutosParaDecimal(-soma(tiradas)),
        tipo: 'debito',
        valorTexto: formatarHorasMinutos(-soma(tiradas)),
        formula: escrever(tiradas),
      })
    }
    if (totalMinutos < 0) {
      avisos.push(
        'O resultado é negativo: as horas subtraídas passam das somadas. Para medir o tempo entre dois horários, como 22h e 6h, use a opção "Tempo entre dois horários".',
      )
    } else if (
      parcelas.length === 2 &&
      (parcelas[0] as number) < MINUTOS_DIA &&
      totalMinutos >= MINUTOS_DIA
    ) {
      const dias = Math.floor(totalMinutos / MINUTOS_DIA)
      avisos.push(
        `Se a primeira hora é um horário do relógio, a conta termina às ${formatarHorario(totalMinutos)}${dias === 1 ? ' do dia seguinte' : `, ${dias} dias depois`}.`,
      )
    }
  } else if (params.modo === 'diferenca') {
    const inicio = lerHorario(params.horaInicial ?? '')
    const fim = lerHorario(params.horaFinal ?? '')
    const intervalo = params.intervaloMinutos ?? 0
    const erros: ErroValidacao[] = []
    const comoEscrever = 'Escreva como 08:00, 8h ou 17h30.'
    if (inicio === null) {
      erros.push({ campo: 'horaInicial', mensagem: `Informe o horário de início. ${comoEscrever}` })
    }
    if (fim === null) {
      erros.push({ campo: 'horaFinal', mensagem: `Informe o horário de fim. ${comoEscrever}` })
    }
    if (!Number.isInteger(intervalo) || intervalo < 0) {
      erros.push({
        campo: 'intervaloMinutos',
        mensagem: 'Informe o intervalo em minutos inteiros.',
      })
    }
    if (inicio === null || fim === null || erros.length > 0) return falha(erros)
    if (inicio === fim) {
      return falha([
        { campo: 'horaFinal', mensagem: 'O início e o fim são iguais. Mude um dos dois horários.' },
      ])
    }

    viraODia = fim < inicio
    const bruto = viraODia ? fim + MINUTOS_DIA - inicio : fim - inicio
    if (intervalo >= bruto) {
      return falha([
        {
          campo: 'intervaloMinutos',
          mensagem: `O intervalo precisa ser menor que o tempo entre os horários (${formatarHorasMinutos(bruto)}).`,
        },
      ])
    }
    totalMinutos = bruto - intervalo
    rotulo = intervalo > 0 ? 'Tempo sem o intervalo' : 'Tempo entre os horários'
    baseCalculo = 'Horário de fim − horário de início − intervalo'
    const doInicio = contaEmMinutos(inicio)
    const doFim = contaEmMinutos(viraODia ? fim + MINUTOS_DIA : fim)
    const dosHorarios = [doInicio, doFim].filter((c): c is ContaConferencia => c !== null)
    passosMinutos.push(
      ...(dosHorarios.length > 0
        ? [
            passo(
              'Os dois horários em minutos',
              `As horas vezes 60, mais os minutos.${viraODia ? ' O fim é no dia seguinte, então some 24 às horas dele.' : ''}`,
              ...dosHorarios,
            ),
          ]
        : []),
      passo(
        'O tempo em minutos',
        `O fim menos o início${intervalo > 0 ? ', menos o intervalo' : ''}: ${numeroBR(totalMinutos)}.`,
        contaSoma([viraODia ? fim + MINUTOS_DIA : fim, -inicio, -intervalo].filter((v) => v !== 0)),
      ),
    )
    detalhamento.push({
      descricao: 'Do início ao fim',
      valor: minutosParaDecimal(bruto),
      tipo: 'neutro',
      valorTexto: formatarHorasMinutos(bruto),
      formula: `das ${formatarHorario(inicio)} às ${fim === MINUTOS_DIA ? '24:00' : formatarHorario(fim)}${viraODia ? ' do dia seguinte' : ''}`,
    })
    if (intervalo > 0) {
      detalhamento.push({
        descricao: 'Intervalo',
        valor: minutosParaDecimal(intervalo),
        tipo: 'debito',
        valorTexto: formatarHorasMinutos(intervalo),
      })
    }
    if (viraODia) {
      avisos.push('O fim é mais cedo que o início, então a conta passa da meia-noite.')
    }
  } else {
    const lido = lerHorasPorDia(params.valor ?? '', Infinity)
    const erros = errosDeLeitura('valor', lido)
    if (erros.length === 0 && lido.minutos.length !== 1) {
      erros.push({
        campo: 'valor',
        mensagem:
          lido.minutos.length === 0
            ? 'Escreva a hora para converter, como 7h30, 7,5 ou 450min.'
            : 'Converta uma hora por vez. Para juntar várias, use a opção "Somar e subtrair horas".',
      })
    }
    if (erros.length > 0) return falha(erros)
    totalMinutos = lido.minutos[0] as number
    // Quem digita o decimal quer ver horas e minutos; quem digita horas ou minutos quer o decimal.
    const digitouDecimal = /^\s*\d+(?:[.,]\d+)?\s*(?:h|hora|horas)?\s*$/i.test(params.valor ?? '')
    rotulo = digitouDecimal ? 'Em horas e minutos' : 'Em horas decimais'
    baseCalculo = 'Minutos ÷ 60 = parte decimal da hora'
    const digitado = /^\s*(\d+(?:[.,]\d+)?)/.exec(params.valor ?? '')?.[1]
    const daHora = digitouDecimal
      ? conta(Number((digitado ?? '0').replace(',', '.')), '×', 60)
      : contaEmMinutos(totalMinutos)
    if (daHora) {
      passosMinutos.push(
        passo(
          'Em minutos',
          digitouDecimal
            ? `A hora em decimal vezes 60, sem quebrar o minuto. Dá ${numeroBR(totalMinutos)}.`
            : `As horas vezes 60, mais os minutos: ${numeroBR(totalMinutos)}.`,
          daHora,
        ),
      )
    }
    if (/^\s*\d+\s*$/.test(params.valor ?? '')) {
      avisos.push(
        `Li ${totalMinutos / 60} como horas. Se eram minutos, escreva ${totalMinutos / 60}min.`,
      )
    }
  }

  detalhamento.push(
    {
      descricao: 'Em horas e minutos',
      valor: minutosParaDecimal(totalMinutos),
      tipo: 'neutro',
      valorTexto: formatarHorasMinutos(totalMinutos),
    },
    {
      descricao: 'Em horas decimais',
      valor: minutosParaDecimal(totalMinutos),
      tipo: 'neutro',
      valorTexto: textoDecimal(totalMinutos),
      formula: `${textoMinutos(totalMinutos)} ÷ 60`,
    },
    {
      descricao: 'Em minutos',
      valor: totalMinutos,
      tipo: 'neutro',
      valorTexto: textoMinutos(totalMinutos),
    },
  )
  if (Math.abs(totalMinutos) >= MINUTOS_DIA) {
    detalhamento.push({
      descricao: 'Em dias de 24 horas',
      valor: Math.floor(Math.abs(totalMinutos) / MINUTOS_DIA),
      tipo: 'neutro',
      valorTexto: textoDias(totalMinutos),
    })
  }

  const absoluto = Math.abs(totalMinutos)
  const inteiras = Math.floor(absoluto / 60)
  const semSinal = totalMinutos < 0 ? ' O resultado é negativo: faça a conta sem o sinal.' : ''
  const emDecimal = passo(
    'Em horas decimais',
    `Divida os minutos por 60 e arredonde para 2 casas.${semSinal} Dá: ${numeroBR(minutosParaDecimal(absoluto))}.`,
    conta(absoluto, '÷', 60),
  )
  const contaInteiras = conta(inteiras, '×', 60)
  const emHoras = passo(
    'Em horas e minutos',
    `${inteiras} ${inteiras === 1 ? 'hora inteira cabe' : 'horas inteiras cabem'} em ${numeroBR(absoluto)} minutos. O que sobra são os minutos: ${numeroBR(absoluto % 60)}.`,
    contaInteiras,
    conta(absoluto, '−', contaInteiras.valor),
  )
  // Sem horas inteiras, os minutos já são a resposta.
  const passoHoras = inteiras > 0 ? [emHoras] : []
  const conferencia: PassoConferencia[] = [
    ...passosMinutos,
    ...(rotulo === 'Em horas decimais' ? [...passoHoras, emDecimal] : [emDecimal, ...passoHoras]),
  ]

  return {
    sucesso: true,
    dados: {
      resultado: minutosParaDecimal(totalMinutos),
      rotuloResultado: rotulo,
      resultadoTexto:
        rotulo === 'Em horas decimais'
          ? textoDecimal(totalMinutos)
          : formatarHorasMinutos(totalMinutos),
      detalhamento,
      conferencia,
      avisos,
      baseCalculo,
      // Sem base legal, como em `datas.ts`: as strings vazias escondem o selo.
      fonteJuridica: '',
      dataReferencia: '',
      dados: {
        modo: params.modo,
        totalMinutos,
        horasDecimais: minutosParaDecimal(totalMinutos),
        lancamentos,
        viraODia,
      },
    },
  }
}
