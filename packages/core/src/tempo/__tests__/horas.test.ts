import { describe, expect, it } from 'vitest'
import {
  calcularHoras,
  formatarHorario,
  formatarHorasMinutos,
  lerContaDeHoras,
  lerHorario,
  lerHorasPorDia,
  type CalculoHorasParams,
} from '../horas'

// F73. `lerHorasPorDia` nasceu na F102 e segue coberta em `trabalhista/__tests__/hora-extra.test.ts`;
// aqui ficam o sinal, o horário do relógio e os três modos.

function ok(params: CalculoHorasParams) {
  const r = calcularHoras(params)
  if (!r.sucesso) throw new Error(r.erros.map((e) => e.mensagem).join(' / '))
  return r.dados
}

function erros(params: CalculoHorasParams) {
  const r = calcularHoras(params)
  if (r.sucesso) throw new Error(`esperava erro, veio ${r.dados.resultadoTexto}`)
  return r.erros
}

describe('lerContaDeHoras', () => {
  it.each([
    ['8h30 + 7h45 - 1h15', [510, 465, -75]],
    ['8h-1h30', [480, -90]],
    ['8h menos 45 minutos mais 2h', [480, -45, 120]],
    // Hífen tipográfico, travessão e sinal de menos.
    ['8h – 1h', [480, -60]],
    ['8h — 1h', [480, -60]],
    ['8h − 1h', [480, -60]],
    ['-1h + 2h', [-60, 120]],
  ])('"%s" → %j', (texto, parcelas) => {
    expect(lerContaDeHoras(texto)).toEqual({ parcelas, invalidos: [], acimaDe24h: [] })
  })

  it('o menos vale só para a hora seguinte da lista', () => {
    expect(lerContaDeHoras('8h\n-1h\n6h').parcelas).toEqual([480, -60, 360])
  })
})

describe('lerHorario', () => {
  it.each([
    ['08:30', 510],
    ['8h30', 510],
    ['8h30min', 510],
    ['8 horas e 30 minutos', 510],
    ['0830', 510],
    ['830', 510],
    ['8', 480],
    ['8h', 480],
    ['00:00', 0],
    ['24:00', 1440],
  ])('"%s" → %i', (texto, minutos) => {
    expect(lerHorario(texto)).toBe(minutos)
  })

  it.each(['', '25:00', '24:30', '8:75', '8,5', 'meio-dia'])('"%s" não é horário', (texto) => {
    expect(lerHorario(texto)).toBeNull()
  })
})

describe('formatação', () => {
  it('negativo leva o sinal na frente', () => {
    expect(formatarHorasMinutos(-75)).toBe('−1h15')
    expect(formatarHorasMinutos(-45)).toBe('−0h45')
    expect(formatarHorasMinutos(0)).toBe('0h')
  })

  it('horário passa da meia-noite', () => {
    expect(formatarHorario(1620)).toBe('03:00')
    expect(formatarHorario(-60)).toBe('23:00')
  })
})

describe('calcularHoras — somar e subtrair', () => {
  it.each([
    ['8h30 + 7h45 - 1h15', '15h'],
    ['7h20 + 1h50', '9h10'],
    ['5h10 - 2h45', '2h25'],
    ['8h 7h45 8h10 7h30 8h35', '40h'],
    ['1h20 - 45min + 2h - 30min', '2h05'],
    ['3h - 4h15', '−1h15'],
    // Em decimal arredondado, 1,33 × 3 daria 3,99.
    ['1h20 + 1h20 + 1h20', '4h'],
  ])('%s = %s', (conta, esperado) => {
    expect(ok({ modo: 'somar', conta }).resultadoTexto).toBe(esperado)
  })

  it('o detalhamento separa o que somou do que subtraiu', () => {
    const { detalhamento } = ok({ modo: 'somar', conta: '8h30 + 7h45 - 1h15' })
    expect(detalhamento[0]).toMatchObject({ descricao: 'Horas somadas (2)', valorTexto: '16h15' })
    // Sem sinal no texto: a tela já põe o "−" da linha de débito ("− −1h15" saiu na 1ª versão).
    expect(detalhamento[1]).toMatchObject({
      descricao: 'Horas subtraídas (1)',
      tipo: 'debito',
      valorTexto: '1h15',
    })
  })

  it('22:00 + 5h avisa que no relógio são 03:00 do dia seguinte', () => {
    const r = ok({ modo: 'somar', conta: '22:00 + 5h' })
    expect(r.resultadoTexto).toBe('27h')
    expect(r.avisos?.join(' ')).toContain('03:00 do dia seguinte')
  })

  it('total do mês não é horário do relógio, então não há aviso', () => {
    expect(ok({ modo: 'somar', conta: '176h + 12h30' }).avisos).toEqual([])
  })

  it('resultado negativo aponta o modo de dois horários', () => {
    expect(ok({ modo: 'somar', conta: '8:00 - 17:30' }).avisos?.join(' ')).toContain(
      'Tempo entre dois horários',
    )
  })

  it.each([
    ['', 'Escreva as horas da conta'],
    ['abc + 2h', 'Não entendi "abc"'],
    ['30 + 2h', 'Escreva 30h ou 30min'],
    [Array(63).fill('1h').join(' '), 'no máximo 62'],
  ])('erro em "%s"', (conta, mensagem) => {
    expect(erros({ modo: 'somar', conta })[0]).toMatchObject({
      campo: 'conta',
      mensagem: expect.stringContaining(mensagem) as string,
    })
  })
})

describe('calcularHoras — entre dois horários', () => {
  it.each([
    ['08:00', '12:00', 0, '4h'],
    ['08:00', '17:00', 60, '8h'],
    ['08:00', '17:30', 60, '8h30'],
    ['08:30', '17:45', 75, '8h'],
    ['13:15', '18:00', 0, '4h45'],
    ['22:00', '06:00', 0, '8h'],
    ['18:00', '24:00', 0, '6h'],
    ['18:00', '00:00', 0, '6h'],
  ])('%s às %s, %i min de intervalo = %s', (horaInicial, horaFinal, intervaloMinutos, texto) => {
    const r = ok({ modo: 'diferenca', horaInicial, horaFinal, intervaloMinutos })
    expect(r.resultadoTexto).toBe(texto)
  })

  it('diz quando passa da meia-noite', () => {
    const r = ok({ modo: 'diferenca', horaInicial: '22h', horaFinal: '6h' })
    expect(r.dados.viraODia).toBe(true)
    expect(r.avisos?.join(' ')).toContain('meia-noite')
  })

  it('recusa horário ilegível, horários iguais e intervalo maior que o período', () => {
    const modo = 'diferenca' as const
    expect(erros({ modo, horaInicial: 'x', horaFinal: '25:00' }).map((e) => e.campo)).toEqual([
      'horaInicial',
      'horaFinal',
    ])
    expect(erros({ modo, horaInicial: '8h', horaFinal: '08:00' })[0]?.campo).toBe('horaFinal')
    expect(
      erros({ modo, horaInicial: '9h', horaFinal: '10h', intervaloMinutos: 60 })[0]?.campo,
    ).toBe('intervaloMinutos')
  })
})

describe('calcularHoras — converter', () => {
  it.each([
    ['7h30', '7,50 horas', 450],
    ['450min', '7,50 horas', 450],
    ['1h20', '1,33 horas', 80],
    ['7,5', '7h30', 450],
    ['8,75', '8h45', 525],
    ['175,5', '175h30', 10530],
    ['8,3333', '8h20', 500],
  ])('%s → %s', (valor, texto, minutos) => {
    const r = ok({ modo: 'converter', valor })
    expect(r.resultadoTexto).toBe(texto)
    expect(r.dados.totalMinutos).toBe(minutos)
  })

  it('número inteiro é hora, com aviso de que podia ser minuto', () => {
    const r = ok({ modo: 'converter', valor: '30' })
    expect(r.resultadoTexto).toBe('30h')
    expect(r.avisos?.join(' ')).toContain('30min')
  })

  it('uma hora por vez, e "1.500" não vira 1h30', () => {
    expect(erros({ modo: 'converter', valor: '2h 3h' })[0]?.mensagem).toContain('uma hora por vez')
    expect(erros({ modo: 'converter', valor: '1.500' })[0]?.mensagem).toContain('Não entendi')
  })
})

describe('lerHorasPorDia sem limite', () => {
  it('o padrão segue recusando número solto acima de 24', () => {
    expect(lerHorasPorDia('175,5').acimaDe24h).toEqual(['175,5'])
    expect(lerHorasPorDia('175,5', Infinity).minutos).toEqual([10530])
  })
})
