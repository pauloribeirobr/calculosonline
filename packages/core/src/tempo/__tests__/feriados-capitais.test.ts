import { describe, it, expect } from 'vitest'
import {
  ANO_INICIO_FERIADOS_CAPITAIS,
  CAPITAIS,
  capitalPorSlug,
  feriadosDaCapital,
  feriadosLocaisDoDia,
} from '../feriados-capitais'
import { listarFeriados } from '../feriados'

const datas = (slug: string, ano: number) =>
  feriadosDaCapital(capitalPorSlug(slug)!, ano).map((f) => f.data)

describe('CAPITAIS', () => {
  it('tem as 27 capitais, uma por unidade da federação', () => {
    expect(CAPITAIS).toHaveLength(27)
    expect(new Set(CAPITAIS.map((c) => c.uf)).size).toBe(27)
    expect(new Set(CAPITAIS.map((c) => c.slug)).size).toBe(27)
  })

  it('todo feriado tem fonte https/http oficial e fundamento', () => {
    for (const c of CAPITAIS) {
      for (const f of c.feriados) {
        expect(f.fonte.url, `${c.cidade}: ${f.nome}`).toMatch(/^https?:\/\//)
        expect(f.fonte.titulo.length).toBeGreaterThan(10)
        expect(f.fundamento.length).toBeGreaterThan(5)
      }
    }
  })

  it('nenhum feriado local cai, em 2026 ou 2027, num feriado nacional (exceto o 21/04 de Brasília)', () => {
    for (const ano of [2026, 2027]) {
      const nacionais = new Set(listarFeriados(ano).map((f) => f.data))
      for (const c of CAPITAIS) {
        for (const f of feriadosDaCapital(c, ano)) {
          if (c.slug === 'brasilia' && f.nome === 'Aniversário de Brasília') continue
          expect(nacionais.has(f.data), `${c.cidade} ${f.data} ${f.nome}`).toBe(false)
        }
      }
    }
  })
})

describe('feriadosDaCapital', () => {
  it('confere 2026 com o calendário oficial de São Paulo (Decreto 64.862/2025)', () => {
    expect(datas('sao-paulo', 2026)).toEqual(['2026-01-25', '2026-06-04', '2026-07-09'])
  })

  it('Corpus Christi é 60 dias depois da Páscoa (04/06/2026, 27/05/2027)', () => {
    expect(datas('curitiba', 2026)).toContain('2026-06-04')
    expect(datas('curitiba', 2027)).toContain('2027-05-27')
  })

  it('terça de Carnaval em Manaus e no Rio: 17/02/2026 e 09/02/2027', () => {
    expect(datas('manaus', 2026)).toContain('2026-02-17')
    expect(datas('rio-de-janeiro', 2026)).toContain('2026-02-17')
    expect(datas('manaus', 2027)).toContain('2027-02-09')
  })

  it('Nossa Senhora da Penha (Vitória) é a segunda-feira 8 dias depois da Páscoa', () => {
    const penha = (ano: number) =>
      feriadosDaCapital(capitalPorSlug('vitoria')!, ano).find((f) => f.nome.includes('Penha'))!
    expect(penha(2026).data).toBe('2026-04-13')
    expect(penha(2027).data).toBe('2027-04-05')
    expect(penha(2027).diaSemana).toBe('segunda-feira')
  })

  it('Data Magna de Santa Catarina vai para o domingo seguinte ao 11 de agosto', () => {
    const sc = (ano: number) =>
      feriadosDaCapital(capitalPorSlug('florianopolis')!, ano).find((f) =>
        f.nome.includes('Data Magna'),
      )!
    expect(sc(2026).data).toBe('2026-08-16')
    expect(sc(2027).data).toBe('2027-08-15')
    expect(sc(2027).diaSemana).toBe('domingo')
    expect(sc(2027).fimDeSemana).toBe(true)
    // 11/08/2030 é domingo: fica no próprio dia.
    expect(sc(2030).data).toBe('2030-08-11')
  })

  it('volta em ordem de data, com o dia da semana', () => {
    const lista = feriadosDaCapital(capitalPorSlug('rio-branco')!, 2026)
    expect(lista.map((f) => f.data)).toEqual([...lista.map((f) => f.data)].sort())
    expect(lista.at(-1)).toMatchObject({
      data: '2026-12-28',
      nome: 'Aniversário de Rio Branco',
      esfera: 'municipal',
      diaSemana: 'segunda-feira',
      fimDeSemana: false,
    })
  })

  it('antes de 2026 (ano não conferido) e com ano inválido, lista vazia', () => {
    const sp = capitalPorSlug('sao-paulo')!
    expect(feriadosDaCapital(sp, ANO_INICIO_FERIADOS_CAPITAIS - 1)).toEqual([])
    expect(feriadosDaCapital(sp, 2026.5)).toEqual([])
  })
})

describe('Amapá e Goiás (17/12/2026)', () => {
  it('Macapá tem os três estaduais do Amapá, cada um com a sua lei', () => {
    const estaduais = (ano: number) =>
      feriadosDaCapital(capitalPorSlug('macapa')!, ano).filter((f) => f.esfera === 'estadual')
    expect(estaduais(2026).map((f) => [f.data, f.diaSemana, f.fundamento])).toEqual([
      ['2026-03-19', 'quinta-feira', 'Lei estadual nº 667/2002'],
      ['2026-05-15', 'sexta-feira', 'Lei estadual nº 2.213/2017'],
      ['2026-09-13', 'domingo', 'Constituição do Estado do Amapá, art. 355'],
    ])
    expect(estaduais(2027).map((f) => [f.data, f.diaSemana])).toEqual([
      ['2027-03-19', 'sexta-feira'],
      ['2027-05-15', 'sábado'],
      ['2027-09-13', 'segunda-feira'],
    ])
    expect(capitalPorSlug('macapa')!.nota).toBeUndefined()
  })

  it('Goiânia não tem estadual, e a nota cita a lei do servidor', () => {
    const goiania = capitalPorSlug('goiania')!
    expect(goiania.feriados.some((f) => f.esfera === 'estadual')).toBe(false)
    expect(goiania.nota?.texto).toContain('Lei estadual nº 20.756/2020')
    expect(goiania.nota?.fonte?.url).toMatch(/^https:\/\/legisla\.casacivil\.go\.gov\.br\//)
  })

  it('nenhuma capital ficou com nota de pendência', () => {
    for (const c of CAPITAIS) {
      expect(c.nota?.texto ?? '', c.cidade).not.toMatch(/não foram conferidos|não foi conferido/)
    }
  })

  it('15/05/2026 e 13/09/2027: feriado estadual em Macapá', () => {
    for (const dia of ['2026-05-15', '2027-09-13']) {
      expect(feriadosLocaisDoDia(dia).map((x) => x.capital.cidade), dia).toContain('Macapá')
    }
  })
})

describe('feriadosLocaisDoDia', () => {
  it('08/12/2026: as 11 capitais com feriado de Nossa Senhora da Conceição', () => {
    expect(feriadosLocaisDoDia('2026-12-08').map((x) => x.capital.cidade)).toEqual([
      'Aracaju',
      'Belém',
      'Belo Horizonte',
      'Cuiabá',
      'Macapá',
      'Maceió',
      'Manaus',
      'Recife',
      'Salvador',
      'São Luís',
      'Teresina',
    ])
  })

  it('25/01/2027 é feriado só em São Paulo', () => {
    const lista = feriadosLocaisDoDia('2027-01-25')
    expect(lista).toHaveLength(1)
    expect(lista[0]).toMatchObject({
      capital: { cidade: 'São Paulo', uf: 'SP' },
      feriado: { nome: 'Aniversário de São Paulo', esfera: 'municipal' },
    })
  })

  it('dia de feriado nacional devolve lista vazia (21/04: Tiradentes e Aniversário de Brasília)', () => {
    expect(feriadosLocaisDoDia('2026-04-21')).toEqual([])
  })

  it('05/08: João Pessoa aparece duas vezes, uma pelo estado e outra pelo município', () => {
    const jp = feriadosLocaisDoDia('2026-08-05').filter((x) => x.capital.slug === 'joao-pessoa')
    expect(jp.map((x) => x.feriado.esfera).sort()).toEqual(['estadual', 'municipal'])
  })

  it('data inválida devolve lista vazia', () => {
    expect(feriadosLocaisDoDia('2026-02-30')).toEqual([])
  })
})
