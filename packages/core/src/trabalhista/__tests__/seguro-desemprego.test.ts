import { describe, expect, it } from 'vitest'
import {
  TABELAS_SEGURO_DESEMPREGO,
  calcularSeguroDesemprego,
  getTabelaSeguroDesemprego,
  parcelasSeguroDesemprego,
  valorParcelaSeguroDesemprego,
  type SeguroDesempregoParams,
} from '../seguro-desemprego'

// Tabela de 2026 transcrita da notícia oficial do MTE de 12/01/2026 (vigência a
// partir de 11/01/2026), lida em 17/12/2026:
// https://www.gov.br/trabalho-e-emprego/pt-br/noticias-e-conteudo/2026/janeiro/mte-reajusta-valores-do-beneficio-seguro-desemprego
const DIA = '2026-12-17'
const T2026 = getTabelaSeguroDesemprego(DIA)

function calc(p: Omit<SeguroDesempregoParams, 'data'>) {
  const r = calcularSeguroDesemprego({ ...p, data: DIA })
  if (!r.sucesso) throw new Error(JSON.stringify(r.erros))
  return r.dados
}

describe('tabela do seguro-desemprego de 2026', () => {
  it('é a publicada pelo MTE', () => {
    expect(T2026.vigenciaInicio).toBe('2026-01-11')
    expect(T2026.limiteFaixa1).toBe(2222.17)
    expect(T2026.limiteFaixa2).toBe(3703.99)
    expect(T2026.parcelaNoLimiteFaixa1).toBe(1777.74)
    expect(T2026.teto).toBe(2518.65)
  })

  it('as faixas fecham: 0,8 × limite da faixa 1 e o teto no limite da faixa 2', () => {
    expect(Math.round(T2026.limiteFaixa1 * 0.8 * 100) / 100).toBe(T2026.parcelaNoLimiteFaixa1)
    const noLimite2 = valorParcelaSeguroDesemprego(T2026.limiteFaixa2, T2026, 1621)
    expect(noLimite2.valor).toBe(T2026.teto)
  })

  it('escolhe a tabela de início mais recente até o dia', () => {
    const t2027 = { ...T2026, vigenciaInicio: '2027-01-11', teto: 9999 }
    const lista = [...TABELAS_SEGURO_DESEMPREGO, t2027]
    expect(getTabelaSeguroDesemprego('2027-01-10', lista).teto).toBe(2518.65)
    expect(getTabelaSeguroDesemprego('2027-01-11', lista).teto).toBe(9999)
  })
})

describe('número de parcelas (Lei 7.998/1990, art. 4º §2º)', () => {
  it('1ª solicitação: 12 a 23 meses → 4; 24 ou mais → 5; menos de 12 → nada', () => {
    expect(parcelasSeguroDesemprego(11, '1')).toBe(0)
    expect(parcelasSeguroDesemprego(12, '1')).toBe(4)
    expect(parcelasSeguroDesemprego(23, '1')).toBe(4)
    expect(parcelasSeguroDesemprego(24, '1')).toBe(5)
  })

  it('2ª solicitação: 9 a 11 → 3; 12 a 23 → 4; 24 ou mais → 5; menos de 9 → nada', () => {
    expect(parcelasSeguroDesemprego(8, '2')).toBe(0)
    expect(parcelasSeguroDesemprego(9, '2')).toBe(3)
    expect(parcelasSeguroDesemprego(11, '2')).toBe(3)
    expect(parcelasSeguroDesemprego(12, '2')).toBe(4)
    expect(parcelasSeguroDesemprego(24, '2')).toBe(5)
  })

  it('3ª em diante: 6 a 11 → 3; 12 a 23 → 4; 24 ou mais → 5; menos de 6 → nada', () => {
    expect(parcelasSeguroDesemprego(5, '3')).toBe(0)
    expect(parcelasSeguroDesemprego(6, '3')).toBe(3)
    expect(parcelasSeguroDesemprego(12, '3')).toBe(4)
    expect(parcelasSeguroDesemprego(36, '3')).toBe(5)
  })
})

describe('valor da parcela (Resolução CODEFAT 957/2022, art. 17)', () => {
  it('faixa 1: média × 0,8', () => {
    expect(calc({ salario1: 2222.17, mesesTrabalhados: 18, solicitacao: '1' }).resultado).toBe(1777.74)
  })

  it('faixa 2: R$ 1.777,74 + metade do que passa de R$ 2.222,17', () => {
    // 1.777,74 + (3.000 − 2.222,17) × 0,5 = 1.777,74 + 388,915 = 2.166,655 → 2.166,66
    expect(calc({ salario1: 3000, mesesTrabalhados: 24, solicitacao: '1' }).resultado).toBe(2166.66)
    expect(calc({ salario1: 2500, mesesTrabalhados: 24, solicitacao: '1' }).resultado).toBe(1916.66)
  })

  it('faixa 3: teto de R$ 2.518,65 para qualquer média acima de R$ 3.703,99', () => {
    expect(calc({ salario1: 3704, mesesTrabalhados: 24, solicitacao: '1' }).resultado).toBe(2518.65)
    expect(calc({ salario1: 20000, mesesTrabalhados: 24, solicitacao: '1' }).resultado).toBe(2518.65)
  })

  it('piso: nunca abaixo do salário mínimo de R$ 1.621 (art. 5º §2º)', () => {
    const d = calc({ salario1: 2000, mesesTrabalhados: 12, solicitacao: '1' })
    expect(d.resultado).toBe(1621)
    expect(d.dados.piso).toBe(true)
    expect(d.dados.faixa).toBe(1)
    // A conta da faixa aparece antes do piso: 2.000 × 0,8 = 1.600. Sem o "R$ ": o `formatarBRL`
    // separa o símbolo com espaço não separável (U+00A0), não com espaço comum.
    expect(d.detalhamento[1]?.formula).toContain('1.600,00')
    expect(d.detalhamento[1]?.formula).toContain('abaixo do salário mínimo')
    expect(d.avisos?.some((a) => a.includes('salário mínimo em vigor no pagamento'))).toBe(true)
  })

  it('o piso vale até a média em que 0,8 × média passa o mínimo (R$ 2.026,25)', () => {
    expect(calc({ salario1: 2026.25, mesesTrabalhados: 12, solicitacao: '1' }).dados.piso).toBe(false)
    expect(calc({ salario1: 2026.24, mesesTrabalhados: 12, solicitacao: '1' }).dados.piso).toBe(true)
  })
})

describe('média dos salários (Resolução 957, art. 39)', () => {
  it('usa a média dos três últimos', () => {
    const d = calc({ salario1: 3000, salario2: 2800, salario3: 2900, mesesTrabalhados: 15, solicitacao: '1' })
    expect(d.dados.salarioMedio).toBe(2900)
    expect(d.resultado).toBe(2116.66)
    expect(d.dados.parcelas).toBe(4)
    expect(d.dados.total).toBe(8466.64)
  })

  it('sem o penúltimo e o antepenúltimo, usa só o último (§3º)', () => {
    const d = calc({ salario1: 3000, salario2: 0, mesesTrabalhados: 24, solicitacao: '1' })
    expect(d.dados.salarioMedio).toBe(3000)
  })

  it('com dois informados, a média dos dois', () => {
    const d = calc({ salario1: 3000, salario2: 2000, mesesTrabalhados: 24, solicitacao: '1' })
    expect(d.dados.salarioMedio).toBe(2500)
  })
})

describe('resultado', () => {
  it('total = parcela × parcelas, e a tabela parcela a parcela fecha no total', () => {
    const d = calc({ salario1: 3500, mesesTrabalhados: 30, solicitacao: '1' })
    expect(d.resultado).toBe(2416.66)
    expect(d.dados.total).toBe(12083.3)
    expect(d.evolucao?.linhas).toHaveLength(5)
    expect(d.evolucao?.linhas.at(-1)?.acumulado).toBe(12083.3)
  })

  it('sem o tempo mínimo: sem parcelas, sem total, e o aviso diz o que falta', () => {
    const d = calc({ salario1: 3000, mesesTrabalhados: 11, solicitacao: '1' })
    expect(d.dados.temDireito).toBe(false)
    expect(d.dados.parcelas).toBe(0)
    expect(d.dados.total).toBe(0)
    expect(d.evolucao).toBeUndefined()
    expect(d.detalhamento.some((i) => i.descricao === 'Total do seguro-desemprego')).toBe(false)
    expect(d.avisos?.[0]).toContain('12 meses dentro dos 18 meses')
  })

  it('a linha de parcelas sai em texto, não em moeda', () => {
    const d = calc({ salario1: 3000, mesesTrabalhados: 9, solicitacao: '2' })
    const linha = d.detalhamento.find((i) => i.descricao === 'Número de parcelas')
    expect(linha?.valorTexto).toMatch(/^3 parcelas/)
  })

  it('a data de referência é a vigência da tabela', () => {
    expect(calc({ salario1: 3000, mesesTrabalhados: 12, solicitacao: '1' }).dataReferencia).toBe('2026-01-11')
  })
})

describe('validação', () => {
  it('exige o último salário', () => {
    const r = calcularSeguroDesemprego({ salario1: 0, mesesTrabalhados: 12, solicitacao: '1', data: DIA })
    expect(r.sucesso).toBe(false)
  })

  it('rejeita meses fora de 0 a 36 e salário negativo', () => {
    expect(calcularSeguroDesemprego({ salario1: 3000, mesesTrabalhados: 37, solicitacao: '1', data: DIA }).sucesso).toBe(false)
    expect(calcularSeguroDesemprego({ salario1: 3000, mesesTrabalhados: -1, solicitacao: '1', data: DIA }).sucesso).toBe(false)
    expect(
      calcularSeguroDesemprego({ salario1: 3000, salario2: -1, mesesTrabalhados: 12, solicitacao: '1', data: DIA }).sucesso,
    ).toBe(false)
  })
})
