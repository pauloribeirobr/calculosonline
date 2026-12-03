import { describe, expect, it } from 'vitest'
import { calcularPoupanca } from '../poupanca'

describe('calcularPoupanca', () => {
  describe('validação', () => {
    it('rejeita valor inicial negativo', () => {
      const r = calcularPoupanca({ valorInicial: -1, prazoMeses: 12 })
      expect(r.sucesso).toBe(false)
    })

    it('rejeita prazo zero', () => {
      const r = calcularPoupanca({ valorInicial: 1000, prazoMeses: 0 })
      expect(r.sucesso).toBe(false)
    })

    it('rejeita aporte negativo', () => {
      const r = calcularPoupanca({
        valorInicial: 1000,
        prazoMeses: 12,
        aporteMensal: -1,
      })
      expect(r.sucesso).toBe(false)
    })
  })

  describe('regra antiga (SELIC > 8,5%)', () => {
    it('aplica 0,5%/mês + TR de referência com a Selic acima de 8,5%', () => {
      const r = calcularPoupanca({ valorInicial: 10000, prazoMeses: 12 })
      if (r.sucesso) {
        expect(r.dados.dados.regraAplicada).toBe('antiga')
        // F94: 1,005 × 1,001705 − 1 = 0,6714% ao mês, a série 195 do Banco Central
        // no período de 01/12/2026 a 01/01/2027.
        expect(r.dados.dados.taxaMensalEfetiva).toBe(0.006714)
        expect(r.dados.dados.montanteFinal).toBe(10836.11)
      }
    })

    it('SELIC alta customizada', () => {
      const r = calcularPoupanca({
        valorInicial: 5000,
        prazoMeses: 6,
        selicAnual: 0.15,
      })
      if (r.sucesso) expect(r.dados.dados.regraAplicada).toBe('antiga')
    })
  })

  describe('regra nova (SELIC ≤ 8,5%)', () => {
    it('aplica 70% da SELIC', () => {
      const r = calcularPoupanca({
        valorInicial: 10000,
        prazoMeses: 12,
        selicAnual: 0.08,
      })
      if (r.sucesso) {
        expect(r.dados.dados.regraAplicada).toBe('nova')
        // taxa ≈ (1 + 0.08*0.7)^(1/12) - 1
        expect(r.dados.dados.taxaMensalEfetiva).toBeGreaterThan(0)
      }
    })
  })

  describe('aporte mensal e TR', () => {
    it('aporte mensal aumenta saldo final', () => {
      const sem = calcularPoupanca({ valorInicial: 1000, prazoMeses: 12 })
      const com = calcularPoupanca({
        valorInicial: 1000,
        prazoMeses: 12,
        aporteMensal: 200,
      })
      if (sem.sucesso && com.sucesso) {
        expect(com.dados.dados.montanteFinal).toBeGreaterThan(
          sem.dados.dados.montanteFinal,
        )
        expect(com.dados.dados.totalAportado).toBe(1000 + 200 * 12)
      }
    })

    it('TR > 0 aumenta a taxa mensal', () => {
      const semTR = calcularPoupanca({ valorInicial: 1000, prazoMeses: 12, trMensal: 0 })
      const comTR = calcularPoupanca({
        valorInicial: 1000,
        prazoMeses: 12,
        trMensal: 0.001,
      })
      if (semTR.sucesso && comTR.sucesso) {
        expect(comTR.dados.dados.taxaMensalEfetiva).toBeGreaterThan(
          semTR.dados.dados.taxaMensalEfetiva,
        )
      }
    })
  })

  describe('TR (F94)', () => {
    it('sem TR, fica só o 0,5% ao mês', () => {
      const r = calcularPoupanca({ valorInicial: 10000, prazoMeses: 12, trMensal: 0 })
      if (!r.sucesso) throw new Error('cálculo falhou')
      expect(r.dados.dados.montanteFinal).toBe(10616.78)
    })

    it('rejeita TR negativa', () => {
      expect(calcularPoupanca({ valorInicial: 1000, prazoMeses: 12, trMensal: -0.001 }).sucesso).toBe(
        false,
      )
    })

    it('mostra a taxa do mês em porcentagem, não em reais', () => {
      const r = calcularPoupanca({ valorInicial: 1000, prazoMeses: 12 })
      if (!r.sucesso) throw new Error('cálculo falhou')
      const linha = r.dados.detalhamento.find((d) => d.descricao === 'Rendimento ao mês')
      expect(linha?.valorTexto).toBe('0,6714%')
    })
  })

  describe('evolução e metadata', () => {
    it('evolução contém uma entrada por mês', () => {
      const r = calcularPoupanca({ valorInicial: 1000, prazoMeses: 6 })
      if (r.sucesso) expect(r.dados.dados.evolucao.length).toBe(6)
    })

    it('é isenta de IR (fonte jurídica menciona a Lei 8.981)', () => {
      const r = calcularPoupanca({ valorInicial: 1000, prazoMeses: 12 })
      if (r.sucesso) {
        expect(r.dados.fonteJuridica).toContain('8.981/1995')
      }
    })
  })
})

describe('evolução mês a mês (F86)', () => {
  it('o rendimento de cada mês soma o rendimento total e o saldo final bate', () => {
    const r = calcularPoupanca({ valorInicial: 1000, prazoMeses: 36, aporteMensal: 150 })
    if (!r.sucesso) throw new Error('cálculo falhou')
    const { dados, evolucao } = r.dados
    expect(evolucao?.linhas).toHaveLength(36)
    expect(evolucao!.linhas.at(-1)!.saldo).toBe(dados.montanteFinal)
    const soma = evolucao!.linhas.reduce((t, l) => t + l.rendimentoMes!, 0)
    expect(soma).toBeCloseTo(dados.rendimentoTotal, 2)
  })

  it('sem aporte, não mostra a coluna de aporte', () => {
    const r = calcularPoupanca({ valorInicial: 1000, prazoMeses: 12 })
    if (!r.sucesso) throw new Error('cálculo falhou')
    expect(r.dados.evolucao!.colunas.map((c) => c.chave)).not.toContain('aporte')
  })
})
