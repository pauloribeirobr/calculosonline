import { describe, expect, it } from 'vitest'
import {
  calcularAbonoSalarial,
  getCalendarioAbono,
  valorAbonoSalarial,
  type AbonoSalarialParams,
} from '../abono-salarial'
import { TABELAS_2026, type TabelasLegislativas } from '../../tabelas'

// Calendário de 2027 transcrito da notícia do MTE de 09/12/2026 (lida em 17/12/2026):
// https://www.gov.br/trabalho-e-emprego/pt-br/noticias-e-conteudo/2026/dezembro/abono-salarial-2027-comeca-a-ser-pago-em-15-de-fevereiro-a-25-4-milhoes-de-trabalhadores
const CAL = getCalendarioAbono()

function calc(p: Partial<AbonoSalarialParams> = {}) {
  const r = calcularAbonoSalarial({
    mesesTrabalhados: 12,
    mediaMensal: 2000,
    pisCincoAnos: 'sim',
    mesNascimento: '1',
    ...p,
  })
  if (!r.sucesso) throw new Error(JSON.stringify(r.erros))
  return r.dados
}

describe('calendário do abono 2027 (ano-base 2025)', () => {
  it('é o publicado pelo MTE', () => {
    expect(CAL.anoPagamento).toBe(2027)
    expect(CAL.anoBase).toBe(2025)
    expect(CAL.limiteMedia).toBe(2874)
    expect(CAL.pagamento).toEqual({
      '1': '2027-02-15',
      '2': '2027-03-15',
      '3-4': '2027-04-15',
      '5-6': '2027-05-17',
      '7-8': '2027-06-15',
      '9-10': '2027-07-15',
      '11-12': '2027-08-16',
    })
    expect(CAL.prazoSaque).toBe('2027-12-30')
  })

  it('o limite é o de 2026 (R$ 2.766) corrigido pelo INPC de 2025 (3,90%), e não fica abaixo de 1,5 mínimo', () => {
    expect(Math.round(2766 * 1.039)).toBe(CAL.limiteMedia)
    expect(CAL.limiteMedia).toBeGreaterThanOrEqual(1.5 * 1518) // mínimo de 2025, o do período trabalhado
  })
})

describe('valor (Lei 7.998/1990, art. 9º, §§ 2º e 4º)', () => {
  it('1/12 do mínimo por mês, arredondado para o real acima', () => {
    expect(valorAbonoSalarial(1621, 1)).toBe(136) // 135,08
    expect(valorAbonoSalarial(1621, 6)).toBe(811) // 810,50
    expect(valorAbonoSalarial(1621, 8)).toBe(1081) // 1.080,67
    expect(valorAbonoSalarial(1621, 12)).toBe(1621) // sem virar 1.622 por ponto flutuante
  })

  it('valor exato fica como está', () => {
    expect(valorAbonoSalarial(1200, 3)).toBe(300)
  })
})

describe('mínimo do ano do pagamento', () => {
  it('sem a tabela de 2027, usa o de 2026 e marca como provisório', () => {
    const d = calc()
    expect(d.dados.salarioMinimo).toBe(1621)
    expect(d.dados.minimoProvisorio).toBe(true)
    expect(d.resultado).toBe(1621)
    expect(d.rotuloResultado).toContain('com o mínimo de 2026')
    expect(d.avisos?.some((a) => a.includes('ainda não foi publicado'))).toBe(true)
  })

  it('com a tabela de 2027, usa o mínimo novo e tira o aviso', async () => {
    // Simula o dia do decreto: a tabela do ano entra no histórico.
    const tabelas = await import('../../tabelas')
    const t2027: TabelasLegislativas = { ...TABELAS_2026, vigenciaInicio: '2027-01-01', salarioMinimo: 1700 }
    const original = [...tabelas.TABELAS_HISTORICAS]
    tabelas.TABELAS_HISTORICAS.push(t2027)
    try {
      const d = calc({ mesesTrabalhados: 6 })
      expect(d.dados.salarioMinimo).toBe(1700)
      expect(d.dados.minimoProvisorio).toBe(false)
      expect(d.resultado).toBe(850)
      expect(d.avisos?.some((a) => a.includes('ainda não foi publicado'))).toBe(false)
    } finally {
      tabelas.TABELAS_HISTORICAS.splice(0, tabelas.TABELAS_HISTORICAS.length, ...original)
    }
  })
})

describe('direito (Constituição, art. 239, §3º; Lei 7.998/1990, art. 9º, I)', () => {
  it('média igual ao limite tem direito; um centavo acima, não', () => {
    expect(calc({ mediaMensal: 2874 }).dados.temDireito).toBe(true)
    const fora = calc({ mediaMensal: 2874.01 })
    expect(fora.dados.temDireito).toBe(false)
    expect(fora.resultado).toBe(0)
    expect(fora.resultadoTexto).toBe('Sem direito')
    expect(fora.avisos?.[0]).toContain('passa do limite')
  })

  it('PIS com menos de 5 anos não tem direito', () => {
    const d = calc({ pisCincoAnos: 'nao' })
    expect(d.dados.temDireito).toBe(false)
    expect(d.avisos?.[0]).toContain('5 anos')
  })

  it('sem nenhum mês trabalhado no ano-base não tem direito', () => {
    expect(calc({ mesesTrabalhados: 0 }).dados.temDireito).toBe(false)
  })

  it('junta os motivos quando há mais de um', () => {
    const d = calc({ mediaMensal: 5000, pisCincoAnos: 'nao' })
    expect(d.avisos?.[0]).toContain('passa do limite')
    expect(d.avisos?.[0]).toContain('5 anos')
  })
})

describe('data do pagamento', () => {
  it('segue o mês de nascimento', () => {
    expect(calc({ mesNascimento: '1' }).dados.dataPagamento).toBe('2027-02-15')
    expect(calc({ mesNascimento: '5-6' }).dados.dataPagamento).toBe('2027-05-17')
    const linha = calc({ mesNascimento: '11-12' }).detalhamento.find((i) => i.descricao === 'Data do pagamento')
    expect(linha?.valorTexto).toBe('16/08/2027 (nascidos em novembro e dezembro)')
  })
})

describe('validação', () => {
  it('rejeita meses fora de 0 a 12 e média zerada', () => {
    const base: AbonoSalarialParams = { mesesTrabalhados: 12, mediaMensal: 2000, pisCincoAnos: 'sim', mesNascimento: '1' }
    expect(calcularAbonoSalarial({ ...base, mesesTrabalhados: 13 }).sucesso).toBe(false)
    expect(calcularAbonoSalarial({ ...base, mesesTrabalhados: -1 }).sucesso).toBe(false)
    expect(calcularAbonoSalarial({ ...base, mediaMensal: 0 }).sucesso).toBe(false)
  })
})
