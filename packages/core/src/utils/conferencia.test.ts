import { describe, expect, it } from 'vitest'
import { calcularINSS } from '../impostos/inss'
import type { ResultadoOuErro } from '../types'
import { CASOS } from './__tests__/casos-conferencia'
import { refazerContas } from './__tests__/refazer-contas'
import { comConferencia, conta, contaSoma, numeroDigitado, passo } from './index'

// F107 — refaz cada conta do passo a passo como a pessoa faria, lendo só o que está na tela.

function dados<T>(r: ResultadoOuErro<T>) {
  if (!r.sucesso) throw new Error(JSON.stringify(r.erros))
  return r.dados
}

describe('contas na calculadora', () => {
  it('escreve como se digita: vírgula, sem milhar, sem erro binário, reticências no corte', () => {
    expect(numeroDigitado(8475.55)).toBe('8475,55')
    expect(numeroDigitado(1 - 0.3 - 0.05)).toBe('0,65')
    expect(numeroDigitado(-20)).toBe('−20')
    expect(conta(60, '÷', 0.65).texto).toBe('60 ÷ 0,65 = 92,307692…')
    expect(contaSoma([50, 8, -2]).texto).toBe('50 + 8 − 2 = 56')
  })

  it('número no meio da conta sai inteiro, porque a pessoa vai digitar', () => {
    expect(conta(1.1475, '^', 7 / 12).texto).toMatch(/^1,1475 \^ 0,5833333333 = /)
    // No começo, reticências = continue do que está no visor.
    expect(conta(1.02 ** 24, '×', 2).texto).toMatch(/^1,608437… × 2 = /)
  })

  it('sem conta para refazer, ou com número que não cabe no visor, o bloco some', () => {
    expect(comConferencia([passo('Teto', 'Valor fixo.')])).toEqual({})
    expect(comConferencia([passo('a', 'b', conta(1, '+', 1))], 1e12)).toEqual({})
    expect(comConferencia([passo('a', 'b', conta(1, '+', 1))], 2).conferencia).toHaveLength(1)
  })

  it('no teto do INSS, soma sem arredondar as faixas: 988,09, e não 988,10', () => {
    const r = dados(calcularINSS({ salarioBruto: 9000, categoria: 'empregado' }))
    expect((r.conferencia ?? []).flatMap((p) => p.contas ?? [])).toContain(
      '121,575 + 115,3656 + 174,1716 + 576,9792 = 988,0914',
    )
  })
})

describe('todas as calculadoras: cada conta fecha e chega ao resultado da tela', () => {
  for (const [slug, casos] of Object.entries(CASOS)) {
    it(`${slug} (${casos.length} casos)`, () => {
      const problemas: string[] = []
      let comPasso = 0
      casos.forEach((calcular, i) => {
        const r = dados(calcular())
        if (r.conferencia) comPasso++
        problemas.push(...refazerContas(r).map((p) => `caso ${i}: ${p}`))
      })
      expect(problemas).toEqual([])
      // Poucos casos ficam sem o bloco: só os que não têm conta (ver `comConferencia`).
      expect(comPasso).toBeGreaterThan(casos.length * 0.8)
    })
  }
})
