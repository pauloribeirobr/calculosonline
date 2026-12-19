import { describe, expect, it } from 'vitest'
import { calcularDASMEI as calcular, getRegrasMEI, type DASMEIParams } from '../das-mei'

// Os casos de 2026 fixam o dia: sem isso, mudariam de resultado em 01/01/2027.
const calcularDASMEI = (params: DASMEIParams) => calcular({ data: '2026-12-31', ...params })
const TETO_2026 = 81000

describe('calcularDASMEI', () => {
  describe('validação', () => {
    it('rejeita faturamento anual negativo', () => {
      const r = calcularDASMEI({
        atividadePrincipal: 'comercio',
        faturamentoAnual: -100,
      })
      expect(r.sucesso).toBe(false)
    })
  })

  describe('cálculo por atividade', () => {
    it('comércio: INSS + ICMS', () => {
      const r = calcularDASMEI({ atividadePrincipal: 'comercio' })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.inss).toBe(81.05)
        expect(r.dados.dados.icms).toBe(1)
        expect(r.dados.dados.iss).toBe(0)
        expect(r.dados.dados.total).toBe(82.05)
      }
    })

    it('indústria: INSS + ICMS', () => {
      const r = calcularDASMEI({ atividadePrincipal: 'industria' })
      if (r.sucesso) {
        expect(r.dados.dados.icms).toBe(1)
        expect(r.dados.dados.iss).toBe(0)
      }
    })

    it('serviço: INSS + ISS', () => {
      const r = calcularDASMEI({ atividadePrincipal: 'servico' })
      if (r.sucesso) {
        expect(r.dados.dados.icms).toBe(0)
        expect(r.dados.dados.iss).toBe(5)
        expect(r.dados.dados.total).toBe(86.05)
      }
    })

    it('comércio + serviço: INSS + ICMS + ISS', () => {
      const r = calcularDASMEI({ atividadePrincipal: 'comercio_servico' })
      if (r.sucesso) {
        expect(r.dados.dados.icms).toBe(1)
        expect(r.dados.dados.iss).toBe(5)
        expect(r.dados.dados.total).toBe(87.05)
      }
    })
  })

  describe('limite anual MEI', () => {
    it('faturamento dentro do limite', () => {
      const r = calcularDASMEI({
        atividadePrincipal: 'comercio',
        faturamentoAnual: 50000,
      })
      if (r.sucesso) {
        expect(r.dados.dados.dentroLimite).toBe(true)
        expect(r.dados.dados.tetoAnual).toBe(TETO_2026)
        expect(r.dados.dados.tetoMensal).toBe(6750)
      }
    })

    it('faturamento acima do limite emite aviso', () => {
      const r = calcularDASMEI({
        atividadePrincipal: 'servico',
        faturamentoAnual: 100000,
      })
      if (r.sucesso) {
        expect(r.dados.dados.dentroLimite).toBe(false)
        const aviso = r.dados.detalhamento.find((d) => d.descricao.includes('ATENÇÃO'))
        expect(aviso).toBeDefined()
      }
    })

    it('sem faturamento informado: dentroLimite = true por padrão', () => {
      const r = calcularDASMEI({ atividadePrincipal: 'comercio' })
      if (r.sucesso) {
        expect(r.dados.dados.dentroLimite).toBe(true)
        // Não deve ter linha de aviso no detalhamento
        const aviso = r.dados.detalhamento.find((d) => d.descricao.includes('ATENÇÃO'))
        expect(aviso).toBeUndefined()
      }
    })

    it('limite exato no teto = dentro do limite', () => {
      const r = calcularDASMEI({
        atividadePrincipal: 'servico',
        faturamentoAnual: TETO_2026,
      })
      if (r.sucesso) expect(r.dados.dados.dentroLimite).toBe(true)
    })
  })

  describe('virada para 2027 (LC 238/2026 e LC 214/2025, Anexo XXIII)', () => {
    const dados = (params: DASMEIParams) => {
      const r = calcular(params)
      if (!r.sucesso) throw new Error('cálculo falhou')
      return r.dados
    }

    it('teto por ano: 81 mil até 2026, 110 mil em 2027, 140 mil a partir de 2028', () => {
      expect([2025, 2026, 2027, 2028, 2029].map((ano) => getRegrasMEI(ano).tetoAnual)).toEqual([
        81000, 81000, 110000, 140000, 140000,
      ])
    })

    it('troca o teto na virada do dia 31/12 para 01/01', () => {
      const params = { atividadePrincipal: 'servico', faturamentoAnual: 100000 } as const
      expect(dados({ ...params, data: '2026-12-31' }).dados.dentroLimite).toBe(false)
      expect(dados({ ...params, data: '2027-01-01' }).dados.dentroLimite).toBe(true)
    })

    it('soma R$ 1,00 de CBS + IBS além do ICMS e do ISS por atividade', () => {
      const casos = [
        { atividadePrincipal: 'comercio', fixos: 2 },
        { atividadePrincipal: 'industria', fixos: 2 },
        { atividadePrincipal: 'servico', fixos: 6 },
        { atividadePrincipal: 'comercio_servico', fixos: 7 },
      ] as const
      for (const { atividadePrincipal, fixos } of casos) {
        const { dados: d } = dados({ atividadePrincipal, data: '2027-01-15' })
        expect(d.cbsIbs).toBe(1)
        expect(d.total - d.inss, atividadePrincipal).toBeCloseTo(fixos, 2)
      }
    })

    it('em 2026 não há CBS/IBS nem aviso', () => {
      const r = dados({ atividadePrincipal: 'comercio', data: '2026-12-31' })
      expect(r.dados.cbsIbs).toBe(0)
      expect(r.avisos).toBeUndefined()
      expect(r.detalhamento.some((d) => d.descricao.includes('CBS'))).toBe(false)
    })

    it('em 2027 o resultado avisa para conferir a guia no PGMEI', () => {
      const r = dados({ atividadePrincipal: 'comercio', data: '2027-01-15' })
      expect(r.avisos?.some((a) => a.includes('PGMEI'))).toBe(true)
      expect(r.fonteJuridica).toContain('LC 238/2026')
    })
  })

  describe('metadata', () => {
    it('fonte jurídica é LC 123/2006', () => {
      const r = calcularDASMEI({ atividadePrincipal: 'servico' })
      if (r.sucesso) expect(r.dados.fonteJuridica).toContain('LC 123')
    })
  })
})
