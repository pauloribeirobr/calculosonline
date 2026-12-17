import { describe, expect, it } from 'vitest'
import {
  calcularAposentadoria,
  idadeProgressiva,
  mesesEntre,
  percentualAposentadoria,
  pontosExigidos,
  somarMeses,
  textoTempo,
  type AposentadoriaParams,
} from '../aposentadoria'

// F101. Regras lidas no Planalto em 17/12/2026 (EC 103/2019, arts. 15, 16, 18, 19 e 26; Lei 8.213/1991, arts. 25 e 33).
// Tabelas de pontos e de idade progressiva de 2026 e 2027 conferidas na notícia do INSS de 26/11/2026:
// https://www.gov.br/inss/pt-br/noticias/inss-2027-conheca-as-novas-regras-para-se-aposentar
// Data fixa: a conta depende de "hoje".
const HOJE = '2026-12-17'

function calc(p: Partial<AposentadoriaParams> = {}) {
  const r = calcularAposentadoria({
    sexo: 'feminino',
    dataNascimento: '1964-05-10',
    anosContribuicao: 20,
    mesesContribuicao: 0,
    mediaSalarios: 2500,
    contribuiaAntesReforma: 'sim',
    continuaContribuindo: 'nao',
    dataReferencia: HOJE,
    ...p,
  })
  if (!r.sucesso) throw new Error(JSON.stringify(r.erros))
  return r.dados
}

function erros(p: Partial<AposentadoriaParams>) {
  const r = calcularAposentadoria({
    sexo: 'masculino',
    dataNascimento: '1980-01-01',
    anosContribuicao: 5,
    mesesContribuicao: 0,
    mediaSalarios: 2000,
    contribuiaAntesReforma: 'nao',
    continuaContribuindo: 'sim',
    dataReferencia: HOJE,
    ...p,
  })
  return r.sucesso ? [] : r.erros.map((e) => e.campo)
}

describe('datas', () => {
  it('soma meses e cai no último dia quando o dia não existe', () => {
    expect(somarMeses('2026-01-31', 1)).toBe('2026-02-28')
    expect(somarMeses('1996-02-29', 65 * 12)).toBe('2061-02-28')
    expect(somarMeses('2026-12-17', 54)).toBe('2031-06-17')
  })
  it('conta meses completos', () => {
    expect(mesesEntre('2026-01-31', '2026-02-28')).toBe(1)
    expect(mesesEntre('2026-01-15', '2026-02-14')).toBe(0)
    expect(mesesEntre('1964-05-10', '2026-12-17')).toBe(62 * 12 + 7)
  })
  it('escreve o tempo por extenso', () => {
    expect(textoTempo(240)).toBe('20 anos')
    expect(textoTempo(33)).toBe('2 anos e 9 meses')
    expect(textoTempo(13)).toBe('1 ano e 1 mês')
    expect(textoTempo(5)).toBe('5 meses')
  })
})

describe('percentual da média (EC 103/2019, art. 26, §§ 2º e 5º)', () => {
  it('60% + 2 pontos por ano acima de 15 (mulher) ou 20 (homem)', () => {
    expect(percentualAposentadoria('feminino', 15 * 12)).toBe(0.6)
    expect(percentualAposentadoria('feminino', 20 * 12)).toBe(0.7)
    expect(percentualAposentadoria('masculino', 20 * 12)).toBe(0.6)
    expect(percentualAposentadoria('masculino', 15 * 12)).toBe(0.6)
    expect(percentualAposentadoria('masculino', 40 * 12)).toBe(1)
  })
  it('só ano completo conta', () => {
    expect(percentualAposentadoria('feminino', 20 * 12 + 11)).toBe(0.7)
  })
  it('passa de 100% sem limite no percentual (o limite é o teto do valor)', () => {
    expect(percentualAposentadoria('feminino', 40 * 12)).toBe(1.1)
  })
})

describe('tabelas das regras de transição (arts. 15 e 16), iguais às do INSS', () => {
  it('pontos', () => {
    expect(pontosExigidos('feminino', 2026)).toBe(93)
    expect(pontosExigidos('masculino', 2026)).toBe(103)
    expect(pontosExigidos('feminino', 2027)).toBe(94)
    expect(pontosExigidos('masculino', 2027)).toBe(104)
    expect(pontosExigidos('masculino', 2028)).toBe(105)
    expect(pontosExigidos('masculino', 2040)).toBe(105)
    expect(pontosExigidos('feminino', 2033)).toBe(100)
    expect(pontosExigidos('feminino', 2040)).toBe(100)
  })
  it('idade mínima progressiva', () => {
    expect(idadeProgressiva('feminino', 2026)).toBe(59.5)
    expect(idadeProgressiva('masculino', 2026)).toBe(64.5)
    expect(idadeProgressiva('feminino', 2027)).toBe(60)
    expect(idadeProgressiva('masculino', 2027)).toBe(65)
    expect(idadeProgressiva('feminino', 2031)).toBe(62)
    expect(idadeProgressiva('feminino', 2040)).toBe(62)
  })
})

describe('regra por idade (arts. 18 e 19)', () => {
  it('mulher com 62 anos e 20 de contribuição já pode pedir: 70% da média', () => {
    const d = calc()
    expect(d.dados.jaPodePedir).toBe(true)
    expect(d.resultado).toBe(1750)
    expect(d.rotuloResultado).toContain('já pode pedir')
  })

  it('homem que já contribuía: 65 anos e 15 de contribuição, e 2% só acima de 20', () => {
    const d = calc({ sexo: 'masculino', dataNascimento: '1961-01-01', anosContribuicao: 15, mediaSalarios: 3000 })
    expect(d.dados.tempoMinimoAnos).toBe(15)
    expect(d.dados.idadeMinima).toBe(65)
    expect(d.dados.percentual).toBe(0.6)
    expect(d.resultado).toBe(1800)
  })

  it('homem que começou depois de 13/11/2019 precisa de 20 anos', () => {
    const d = calc({
      sexo: 'masculino',
      dataNascimento: '1996-02-29',
      anosContribuicao: 5,
      mediaSalarios: 2000,
      contribuiaAntesReforma: 'nao',
      continuaContribuindo: 'sim',
    })
    expect(d.dados.tempoMinimoAnos).toBe(20)
    expect(d.dados.dataAposentadoria).toBe('2061-02-28')
    // 5 anos hoje + 34 anos e 2 meses até a idade = 39 anos e 2 meses: 60% + 2% × 19 = 98%
    expect(d.dados.mesesNaAposentadoria).toBe(39 * 12 + 2)
    expect(d.dados.percentual).toBe(0.98)
    expect(d.resultado).toBe(1960)
    expect(d.dados.transicao).toBeNull()
  })

  it('quem continua contribuindo chega à idade com mais tempo e mais percentual', () => {
    const d = calc({ sexo: 'masculino', dataNascimento: '1968-03-01', anosContribuicao: 25, mediaSalarios: 4000, continuaContribuindo: 'sim' })
    expect(d.dados.dataAposentadoria).toBe('2033-03-01')
    expect(d.dados.mesesNaAposentadoria).toBe(31 * 12 + 2)
    expect(d.dados.percentual).toBe(0.82)
    expect(d.resultado).toBe(3280)
  })

  it('a data é a mais tarde entre idade e tempo mínimo', () => {
    const d = calc({ dataNascimento: '1963-01-15', anosContribuicao: 12, mesesContribuicao: 3, continuaContribuindo: 'sim', mediaSalarios: 1800 })
    // Idade cumprida em 2025; faltam 2 anos e 9 meses de contribuição a partir de hoje.
    expect(d.dados.dataAposentadoria).toBe('2029-09-17')
    expect(d.dados.mesesNaAposentadoria).toBe(180)
  })

  it('sem contribuir mais e sem o tempo mínimo: diz quanto falta', () => {
    const d = calc({ dataNascimento: '1963-01-15', anosContribuicao: 12, mesesContribuicao: 3, mediaSalarios: 1800 })
    expect(d.dados.temDireito).toBe(false)
    expect(d.resultado).toBe(0)
    expect(d.resultadoTexto).toBe('Faltam 2 anos e 9 meses')
    expect(d.dados.mesesFaltando).toBe(33)
    expect((d.avisos ?? []).join(' ')).toContain('faltam 2 anos e 9 meses para os 15 anos')
  })
})

describe('mínimo e teto (Lei 8.213/1991, art. 33; EC 103, art. 26, §1º)', () => {
  it('valor abaixo do mínimo sobe para o mínimo', () => {
    const d = calc({ dataNascimento: '1960-01-01', anosContribuicao: 15, mediaSalarios: 1200 })
    expect(d.resultado).toBe(1621)
  })
  it('média acima do teto entra pelo teto, e o valor não passa dele', () => {
    const d = calc({ sexo: 'masculino', dataNascimento: '1960-01-01', anosContribuicao: 40, mediaSalarios: 12000 })
    expect(d.dados.mediaUsada).toBe(8475.55)
    expect(d.resultado).toBe(8475.55)
    expect((d.avisos ?? []).join(' ')).toContain('passa do teto')
  })
  it('percentual acima de 100% fica limitado pelo teto', () => {
    const d = calc({ dataNascimento: '1960-01-01', anosContribuicao: 40, mediaSalarios: 8475.55 })
    expect(d.dados.percentual).toBe(1.1)
    expect(d.resultado).toBe(8475.55)
  })
})

describe('regras de transição de pontos e de idade progressiva', () => {
  it('idade progressiva: mulher com 59 anos e 7 meses e 31 de contribuição já cumpre em 2026', () => {
    const d = calc({ dataNascimento: '1967-05-01', anosContribuicao: 31, mediaSalarios: 2800 })
    expect(d.dados.dataAposentadoria).toBe('2029-05-01')
    expect(d.dados.transicao).toMatchObject({ data: HOJE, regra: 'idade progressiva', percentual: 0.92, valor: 2576 })
    expect(d.avisos?.[0]).toContain('já hoje')
  })
  it('pontos: homem com 60 anos e 36 de contribuição cumpre 105 pontos um mês antes dos 65', () => {
    const d = calc({ sexo: 'masculino', dataNascimento: '1966-04-05', anosContribuicao: 36, mediaSalarios: 5000, continuaContribuindo: 'sim' })
    expect(d.dados.dataAposentadoria).toBe('2031-04-05')
    expect(d.dados.transicao).toMatchObject({ data: '2031-03-01', regra: 'pontos' })
    expect(d.avisos?.[0]).toContain('03/2031')
  })
  it('sem ganho de data, sem aviso de transição com data', () => {
    const d = calc({ dataNascimento: '1971-06-10', anosContribuicao: 30, mediaSalarios: 3500, continuaContribuindo: 'sim' })
    expect(d.dados.transicao).toBeNull()
    expect((d.avisos ?? []).join(' ')).toContain('quatro regras de transição')
  })
  it('quem começou depois da reforma não tem transição', () => {
    const d = calc({ dataNascimento: '1990-01-01', anosContribuicao: 5, contribuiaAntesReforma: 'nao', continuaContribuindo: 'sim' })
    expect(d.dados.transicao).toBeNull()
    expect((d.avisos ?? []).join(' ')).not.toContain('regras de transição')
  })
})

describe('validação', () => {
  it('campos obrigatórios e faixas', () => {
    expect(erros({ dataNascimento: '' })).toContain('dataNascimento')
    expect(erros({ dataNascimento: '2030-01-01' })).toContain('dataNascimento')
    expect(erros({ anosContribuicao: -1 })).toContain('anosContribuicao')
    expect(erros({ mesesContribuicao: 12 })).toContain('mesesContribuicao')
    expect(erros({ mediaSalarios: 0 })).toContain('mediaSalarios')
  })
  it('tempo maior que o possível para a idade', () => {
    expect(erros({ dataNascimento: '2006-01-01', anosContribuicao: 10, contribuiaAntesReforma: 'sim' })).toContain('anosContribuicao')
  })
  it('tempo maior que o tempo desde a reforma, marcado como "começou depois"', () => {
    expect(erros({ anosContribuicao: 10 })).toContain('contribuiaAntesReforma')
  })
})
