import { describe, it, expect } from 'vitest'
import {
  PORTARIAS_ANUAIS,
  calcularPascoa,
  facultativoDoDia,
  feriadosDoCalendario,
  listarFeriados,
  proximoFeriado,
  respostaDoDia,
} from '../feriados'

describe('calcularPascoa', () => {
  it.each([
    [2000, '2000-04-23'],
    [2024, '2024-03-31'],
    [2025, '2025-04-20'],
    [2026, '2026-04-05'],
    [2027, '2027-03-28'],
    [2028, '2028-04-16'],
    // Os extremos do calendário gregoriano: a mais tardia e a mais cedo.
    [2038, '2038-04-25'],
    [2285, '2285-03-22'],
  ])('Páscoa de %i é %s', (ano, esperado) => {
    expect(calcularPascoa(ano)).toBe(esperado)
  })
})

describe('listarFeriados — conferido contra a fonte oficial', () => {
  it('2026 bate data a data com o art. 1º da Portaria MGI nº 11.460/2025', () => {
    // Transcrito do DOU de 30/12/2025, seção 1, p. 59. É a única lista
    // oficial do ano: se a lei mudar, este teste é o que avisa.
    const portaria = [
      ['2026-01-01', 'Confraternização Universal'],
      ['2026-04-03', 'Paixão de Cristo'],
      ['2026-04-21', 'Tiradentes'],
      ['2026-05-01', 'Dia Mundial do Trabalho'],
      ['2026-09-07', 'Independência do Brasil'],
      ['2026-10-12', 'Nossa Senhora Aparecida'],
      ['2026-11-02', 'Finados'],
      ['2026-11-15', 'Proclamação da República'],
      ['2026-11-20', 'Dia Nacional de Zumbi e da Consciência Negra'],
      ['2026-12-25', 'Natal'],
    ]
    expect(listarFeriados(2026).map((f) => [f.data, f.nome])).toEqual(portaria)
  })

  it('os facultativos calculados de 2026 estão todos na portaria', () => {
    const daPortaria = new Set(PORTARIAS_ANUAIS[2026]?.facultativos.map((f) => f.data))
    const calculados = listarFeriados(2026, { incluirFacultativos: true }).filter(
      (f) => f.tipo === 'facultativo',
    )
    expect(calculados.map((f) => f.data)).toEqual(['2026-02-16', '2026-02-17', '2026-06-04'])
    for (const f of calculados) expect(daPortaria.has(f.data)).toBe(true)
  })

  it('2027: datas móveis da Páscoa de 28/03', () => {
    const datas = Object.fromEntries(
      listarFeriados(2027, { incluirFacultativos: true }).map((f) => [f.nome, f.data]),
    )
    expect(datas['Segunda-feira de Carnaval']).toBe('2027-02-08')
    expect(datas['Terça-feira de Carnaval']).toBe('2027-02-09')
    expect(datas['Paixão de Cristo']).toBe('2027-03-26')
    expect(datas['Corpus Christi']).toBe('2027-05-27')
  })

  it('o 20 de novembro só é feriado a partir de 2024 (Lei 14.759, de 21/12/2023)', () => {
    expect(listarFeriados(2023).some((f) => f.data === '2023-11-20')).toBe(false)
    expect(listarFeriados(2024).some((f) => f.data === '2024-11-20')).toBe(true)
    expect(listarFeriados(2023)).toHaveLength(9)
    expect(listarFeriados(2024)).toHaveLength(10)
  })

  it('marca os que caem no fim de semana — em 2027 são três, todos no sábado', () => {
    const fds = listarFeriados(2027).filter((f) => f.fimDeSemana)
    expect(fds.map((f) => f.data)).toEqual(['2027-05-01', '2027-11-20', '2027-12-25'])
    expect(fds.every((f) => f.diaSemana === 'sábado')).toBe(true)
  })

  it('todo feriado cita a lei com link para o texto oficial', () => {
    for (const f of listarFeriados(2026, { incluirFacultativos: true })) {
      expect(f.fundamento).not.toBe('')
      expect(f.fonteUrl).toMatch(/^https:\/\/www\.(planalto\.gov\.br|in\.gov\.br)\//)
    }
  })

  // 13/12/2026: a fonte dos facultativos era sempre a portaria de 2026, inclusive em 2027.
  it('o facultativo cita a portaria do próprio ano', () => {
    const carnaval2026 = listarFeriados(2026, { incluirFacultativos: true }).find(
      (f) => f.tipo === 'facultativo',
    )
    expect(carnaval2026?.fonteUrl).toBe(PORTARIAS_ANUAIS[2026]?.url)
    expect(carnaval2026?.fundamento).toContain('11.460')
  })

  it('ano sem portaria publicada: facultativo sem link e dizendo isso', () => {
    // Quando a portaria de 2027 entrar em PORTARIAS_ANUAIS, este teste passa a usar um ano sem ela.
    const ano = PORTARIAS_ANUAIS[2027] ? 2030 : 2027
    for (const f of listarFeriados(ano, { incluirFacultativos: true }).filter(
      (x) => x.tipo === 'facultativo',
    )) {
      expect(f.fonteUrl).toBe('')
      expect(f.fundamento).toContain(`a portaria de ${ano}`)
      expect(f.fundamento).toContain('ainda não foi publicada')
    }
  })

  it('fora do intervalo suportado devolve lista vazia', () => {
    expect(listarFeriados(999)).toEqual([])
    expect(listarFeriados(2026.5)).toEqual([])
  })

  it('o calendário "nenhum" não devolve feriado', () => {
    expect(feriadosDoCalendario(2026, 'nenhum')).toEqual([])
    expect(feriadosDoCalendario(2026, 'nacionais')).toHaveLength(10)
    expect(feriadosDoCalendario(2026, 'nacionais-facultativos')).toHaveLength(13)
  })
})

describe('proximoFeriado', () => {
  it('devolve o próximo feriado e quantos dias faltam', () => {
    const r = proximoFeriado('2026-10-04')
    expect(r?.feriado.nome).toBe('Nossa Senhora Aparecida')
    expect(r?.diasAte).toBe(8)
  })

  it('no próprio dia, o feriado é hoje', () => {
    expect(proximoFeriado('2026-12-25')?.diasAte).toBe(0)
  })

  it('depois do Natal, atravessa para o ano seguinte', () => {
    const r = proximoFeriado('2026-12-26')
    expect(r?.feriado.data).toBe('2027-01-01')
    expect(r?.diasAte).toBe(6)
  })

  it('com facultativos, o Carnaval entra na fila', () => {
    expect(proximoFeriado('2026-02-02', { incluirFacultativos: true })?.feriado.data).toBe(
      '2026-02-16',
    )
    expect(proximoFeriado('2026-02-02')?.feriado.data).toBe('2026-04-03')
  })

  it('data inválida devolve null', () => {
    expect(proximoFeriado('2026-02-30')).toBeNull()
  })
})

// 13/12/2026: o /feriados responde "amanhã é feriado?" no HTML do servidor (título, descrição, H1).
describe('respostaDoDia', () => {
  it('num dia comum: nem hoje nem amanhã, e o próximo conta a partir de hoje', () => {
    const r = respostaDoDia('2026-12-13')
    expect(r?.amanha).toBe('2026-12-14')
    expect(r?.feriadoHoje).toBeNull()
    expect(r?.feriadoAmanha).toBeNull()
    expect(r?.proximo?.feriado.nome).toBe('Natal')
    expect(r?.proximo?.diasAte).toBe(12)
  })

  it('na véspera, amanhã é feriado e é também o próximo', () => {
    const r = respostaDoDia('2026-12-24')
    expect(r?.feriadoHoje).toBeNull()
    expect(r?.feriadoAmanha?.nome).toBe('Natal')
    expect(r?.proximo?.diasAte).toBe(1)
  })

  it('no feriado, o próximo é o seguinte, não o próprio dia', () => {
    const r = respostaDoDia('2026-12-25')
    expect(r?.feriadoHoje?.nome).toBe('Natal')
    expect(r?.feriadoAmanha).toBeNull()
    expect(r?.proximo?.feriado.data).toBe('2027-01-01')
    expect(r?.proximo?.diasAte).toBe(7)
  })

  it('31/12: amanhã é o feriado do ano seguinte', () => {
    const r = respostaDoDia('2026-12-31')
    expect(r?.amanha).toBe('2027-01-01')
    expect(r?.feriadoAmanha?.nome).toBe('Confraternização Universal')
  })

  it('data inválida devolve null', () => {
    expect(respostaDoDia('2026-02-30')).toBeNull()
  })

  // 17/12/2026: a resposta passa a dizer quando o dia é ponto facultativo.
  it('23/12: amanhã não é feriado, é ponto facultativo a partir das 13h', () => {
    const r = respostaDoDia('2026-12-23')
    expect(r?.feriadoAmanha).toBeNull()
    expect(r?.facultativoAmanha?.nome).toBe('Véspera de Natal')
    expect(r?.facultativoAmanha?.observacao).toBe('a partir das 13h')
    expect(r?.facultativoHoje).toBeNull()
  })

  it('24/12: hoje é ponto facultativo e amanhã é o Natal', () => {
    const r = respostaDoDia('2026-12-24')
    expect(r?.facultativoHoje?.nome).toBe('Véspera de Natal')
    expect(r?.feriadoAmanha?.nome).toBe('Natal')
    expect(r?.facultativoAmanha).toBeNull()
  })

  it('num dia comum, nenhum ponto facultativo', () => {
    const r = respostaDoDia('2026-12-13')
    expect(r?.facultativoHoje).toBeNull()
    expect(r?.facultativoAmanha).toBeNull()
  })
})

describe('facultativoDoDia', () => {
  it('ano com portaria: o dia como ela lista, com o horário e o link do DOU', () => {
    const f = facultativoDoDia('2026-12-31')
    expect(f?.nome).toBe('Véspera de Ano-Novo')
    expect(f?.observacao).toBe('a partir das 13h')
    expect(f?.portaria).toBe(PORTARIAS_ANUAIS[2026]?.titulo)
    expect(f?.fonteUrl).toMatch(/^https:\/\/www\.in\.gov\.br\//)
  })

  it('ano com portaria: o que só ela prevê (Quarta-feira de Cinzas até as 14h, ponte)', () => {
    expect(facultativoDoDia('2026-02-18')?.observacao).toBe('até as 14h')
    expect(facultativoDoDia('2026-06-05')?.nome).toBe('Dia seguinte a Corpus Christi')
  })

  it('ano sem portaria: só o que a Páscoa define, sem link', () => {
    expect(PORTARIAS_ANUAIS[2027]).toBeUndefined()
    const f = facultativoDoDia('2027-02-08')
    expect(f?.nome).toBe('Segunda-feira de Carnaval')
    expect(f?.portaria).toBeNull()
    expect(f?.fonteUrl).toBe('')
    expect(facultativoDoDia('2027-02-09')?.nome).toBe('Terça-feira de Carnaval')
    expect(facultativoDoDia('2027-05-27')?.nome).toBe('Corpus Christi')
    // Sem a portaria, a Quarta-feira de Cinzas e a véspera de Natal não entram.
    expect(facultativoDoDia('2027-02-10')).toBeNull()
    expect(facultativoDoDia('2027-12-24')).toBeNull()
  })

  it('feriado nacional não é ponto facultativo; data inválida devolve null', () => {
    expect(facultativoDoDia('2026-12-25')).toBeNull()
    expect(facultativoDoDia('2026-02-30')).toBeNull()
  })
})
