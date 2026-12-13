import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { calcularRescisao } from '../rescisao'
import { calcularDecimoTerceiro } from '../decimo-terceiro'
import { calcularFerias } from '../ferias'
import {
  TABELAS_2026,
  TABELAS_HISTORICAS,
  getTabelasDoDia,
  type TabelasLegislativas,
} from '../../tabelas'

// Decisão do Paulo (13/12/2026, opção (a) de docs/virada-2027.md): rescisão, 13º e férias usam
// as tabelas da data do evento, não as de hoje. Uma rescisão com saída em 30/06/2026 continua com
// as tabelas de 2026 quando calculada em 2027 (o exemplo completo da F92 não muda).
//
// A tabela de 2027 abaixo é HIPOTÉTICA (INSS com alíquota zero), só para distinguir os anos. Os
// números reais entram quando o decreto e a portaria saírem. Todo cálculo aqui passa a data
// explícita: sem ela, depois de 01/01/2027 o teste dependeria do relógio.
const TABELA_2027_HIPOTETICA: TabelasLegislativas = {
  ...TABELAS_2026,
  vigenciaInicio: '2027-01-01',
  vigenciaFim: null,
  inss: TABELAS_2026.inss.map((f) => ({ ...f, aliquota: 0 })),
}

describe('tabelas pela data do evento', () => {
  beforeEach(() => {
    TABELAS_HISTORICAS.push(TABELA_2027_HIPOTETICA)
  })
  afterEach(() => {
    TABELAS_HISTORICAS.splice(TABELAS_HISTORICAS.indexOf(TABELA_2027_HIPOTETICA), 1)
  })

  it('getTabelasDoDia: 31/12/2026 é 2026 e 01/01/2027 é 2027', () => {
    expect(getTabelasDoDia('2026-12-31').vigenciaInicio).toBe('2026-01-01')
    expect(getTabelasDoDia('2027-01-01')).toBe(TABELA_2027_HIPOTETICA)
  })

  describe('rescisão: tabela da data da saída', () => {
    // O exemplo completo da página (F92): R$ 3.000, 01/03/2023 → 30/06/2026, FGTS R$ 9.600.
    const exemploF92 = {
      salarioBruto: 3000,
      dataAdmissao: '2023-03-01',
      saldoFGTS: 9600,
      motivoRescisao: 'sem_justa_causa' as const,
    }

    it('saída em 30/06/2026 segue com o INSS de 2026 (R$ 248,60 + R$ 133,19)', () => {
      const r = calcularRescisao({ ...exemploF92, dataRescisao: '2026-06-30' })
      if (!r.sucesso) throw new Error('rescisão inválida')
      expect(r.dados.dados.descontoINSS).toBe(381.79)
      expect(r.dados.dataReferencia).toBe('2026-01-01')
    })

    it('saída em 2027 usa a tabela de 2027', () => {
      const r = calcularRescisao({ ...exemploF92, dataRescisao: '2027-02-26' })
      if (!r.sucesso) throw new Error('rescisão inválida')
      expect(r.dados.dados.descontoINSS).toBe(0)
      expect(r.dados.dataReferencia).toBe('2027-01-01')
    })
  })

  describe('13º: tabela do ano da 2ª parcela', () => {
    const base = {
      salarioBruto: 3000,
      mesAdmissao: null,
      numeroDependentesIRRF: 0,
      parcela: 'total' as const,
    }

    it('13º de 2026 usa a tabela de 2026', () => {
      const r = calcularDecimoTerceiro({ ...base, anoReferencia: 2026 })
      if (!r.sucesso) throw new Error('13º inválido')
      expect(r.dados.dados.descontoINSS).toBeGreaterThan(0)
      expect(r.dados.dataReferencia).toBe('2026-01-01')
    })

    it('13º de 2027 usa a tabela de 2027', () => {
      const r = calcularDecimoTerceiro({ ...base, anoReferencia: 2027 })
      if (!r.sucesso) throw new Error('13º inválido')
      expect(r.dados.dados.descontoINSS).toBe(0)
      expect(r.dados.dataReferencia).toBe('2027-01-01')
    })
  })

  describe('férias: tabela da data do pagamento', () => {
    const base = { salarioBruto: 3000, diasFaltas: 0 }

    it('pagas em 10/12/2026: tabela de 2026', () => {
      const r = calcularFerias({ ...base, dataPagamento: '2026-12-10' })
      if (!r.sucesso) throw new Error('férias inválidas')
      expect(r.dados.dados.descontoINSS).toBeGreaterThan(0)
      expect(r.dados.dataReferencia).toBe('2026-12-10')
    })

    it('pagas em 10/01/2027: tabela de 2027', () => {
      const r = calcularFerias({ ...base, dataPagamento: '2027-01-10' })
      if (!r.sucesso) throw new Error('férias inválidas')
      expect(r.dados.dados.descontoINSS).toBe(0)
    })

    it('data inexistente é erro, não cálculo', () => {
      const r = calcularFerias({ ...base, dataPagamento: '2027-02-30' })
      expect(r.sucesso).toBe(false)
    })
  })
})
