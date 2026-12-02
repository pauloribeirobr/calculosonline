import { describe, expect, it } from 'vitest'
import { calcularRescisao } from '../rescisao'
import { calcularINSSProgressivo, calcularIRRFMensal } from '../../tabelas'
import { arredondar } from '../../utils'

describe('calcularRescisao', () => {
  const BASE = {
    salarioBruto: 3000,
    dataAdmissao: '2023-01-01',
    dataRescisao: '2026-03-15',
    saldoFGTS: 9000,
    numeroDependentesIRRF: 0,
  } as const

  describe('validação', () => {
    it('rejeita salário inválido', () => {
      const r = calcularRescisao({ ...BASE, salarioBruto: 0, motivoRescisao: 'sem_justa_causa' })
      expect(r.sucesso).toBe(false)
    })

    it('rejeita FGTS negativo', () => {
      const r = calcularRescisao({ ...BASE, saldoFGTS: -1, motivoRescisao: 'sem_justa_causa' })
      expect(r.sucesso).toBe(false)
    })

    it('rejeita data de rescisão anterior à admissão', () => {
      const r = calcularRescisao({
        ...BASE,
        dataAdmissao: '2026-01-01',
        dataRescisao: '2025-12-31',
        motivoRescisao: 'sem_justa_causa',
      })
      expect(r.sucesso).toBe(false)
    })

    it('rejeita data inválida', () => {
      const r = calcularRescisao({
        ...BASE,
        dataAdmissao: 'data-invalida',
        motivoRescisao: 'sem_justa_causa',
      })
      expect(r.sucesso).toBe(false)
    })

    it('rejeita dependentes negativos', () => {
      const r = calcularRescisao({
        ...BASE,
        numeroDependentesIRRF: -1,
        motivoRescisao: 'sem_justa_causa',
      })
      expect(r.sucesso).toBe(false)
    })
  })

  describe('sem justa causa', () => {
    it('paga todas as verbas + multa FGTS de 40%', () => {
      const r = calcularRescisao({ ...BASE, motivoRescisao: 'sem_justa_causa' })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.multaFGTS).toBe(3600)
        expect(r.dados.dados.percentualMultaFGTS).toBe(0.4)
        expect(r.dados.dados.feriasProporcionais).toBeGreaterThan(0)
        expect(r.dados.dados.decimoTerceiroProporcional).toBeGreaterThan(0)
      }
    })

    it('aviso prévio = 30 + 3×anos completos (39 dias para 3 anos)', () => {
      const r = calcularRescisao({ ...BASE, motivoRescisao: 'sem_justa_causa' })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) expect(r.dados.dados.diasAvisoPrevio).toBe(39)
    })

    it('aviso prévio é indenizado por padrão', () => {
      const r = calcularRescisao({ ...BASE, motivoRescisao: 'sem_justa_causa' })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.avisoPrevioIndenizado).toBe(true)
        expect(r.dados.dados.avisoPrevio).toBeGreaterThan(0)
      }
    })

    it('aviso prévio trabalhado não soma valor indenizado', () => {
      const r = calcularRescisao({
        ...BASE,
        motivoRescisao: 'sem_justa_causa',
        avisoPrevisTrabalhado: true,
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.avisoPrevio).toBe(0)
        expect(r.dados.dados.avisoPrevioIndenizado).toBe(false)
      }
    })
  })

  describe('justa causa do empregado', () => {
    it('não recebe aviso, férias proporcionais, 13º nem multa', () => {
      const r = calcularRescisao({ ...BASE, motivoRescisao: 'justa_causa' })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.avisoPrevio).toBe(0)
        expect(r.dados.dados.diasAvisoPrevio).toBe(0)
        expect(r.dados.dados.feriasProporcionais).toBe(0)
        expect(r.dados.dados.decimoTerceiroProporcional).toBe(0)
        expect(r.dados.dados.multaFGTS).toBe(0)
      }
    })

    it('ainda recebe saldo de salário e férias vencidas', () => {
      const r = calcularRescisao({
        ...BASE,
        feriasVencidas: 1,
        motivoRescisao: 'justa_causa',
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.saldoSalario).toBeGreaterThan(0)
        expect(r.dados.dados.feriasVencidas).toBeGreaterThan(0)
      }
    })
  })

  describe('pedido de demissão', () => {
    it('sem aviso indenizado, sem multa FGTS, recebe férias e 13º proporcionais', () => {
      const r = calcularRescisao({ ...BASE, motivoRescisao: 'pedido_demissao' })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.diasAvisoPrevio).toBe(0)
        expect(r.dados.dados.avisoPrevio).toBe(0)
        expect(r.dados.dados.multaFGTS).toBe(0)
        expect(r.dados.dados.feriasProporcionais).toBeGreaterThan(0)
        expect(r.dados.dados.decimoTerceiroProporcional).toBeGreaterThan(0)
      }
    })
  })

  describe('acordo mútuo (CLT art. 484-A)', () => {
    it('aviso de 15 dias e multa FGTS de 20%', () => {
      const r = calcularRescisao({ ...BASE, motivoRescisao: 'acordo_mutuo' })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.diasAvisoPrevio).toBe(15)
        expect(r.dados.dados.multaFGTS).toBe(1800)
        expect(r.dados.dados.percentualMultaFGTS).toBe(0.2)
      }
    })

    // F40: "metade do aviso prévio" (art. 484-A, I) comporta duas leituras —
    // metade do mínimo de 30 dias (15 fixos) ou metade do proporcional da Lei
    // 12.506/2011. A calculadora resolve pela primeira e expõe a segunda.
    describe('segunda leitura do aviso prévio', () => {
      it('expõe a leitura proporcional sem mudar o resultado principal', () => {
        // 2023-01-01 → 2026-03-15 = 3 anos completos → proporcional 39 dias
        const r = calcularRescisao({ ...BASE, motivoRescisao: 'acordo_mutuo' })
        expect(r.sucesso).toBe(true)
        if (!r.sucesso) return

        const { diasAvisoPrevio, avisoPrevioLeituraProporcional } = r.dados.dados
        expect(diasAvisoPrevio).toBe(15)

        expect(avisoPrevioLeituraProporcional).not.toBeNull()
        expect(avisoPrevioLeituraProporcional?.diasAvisoPrevio).toBe(19.5)
        expect(avisoPrevioLeituraProporcional?.diferencaLiquido).toBeGreaterThan(0)
        expect(avisoPrevioLeituraProporcional?.totalLiquido).toBeGreaterThan(
          r.dados.dados.totalLiquido,
        )
      })

      it('não expõe segunda leitura quando as duas coincidem (até 1 ano de casa)', () => {
        const r = calcularRescisao({
          ...BASE,
          dataAdmissao: '2026-01-01',
          dataRescisao: '2026-06-15',
          motivoRescisao: 'acordo_mutuo',
        })
        expect(r.sucesso).toBe(true)
        if (!r.sucesso) return

        // 0 ano completo → proporcional 30 dias → metade = 15 = leitura praticada
        expect(r.dados.dados.diasAvisoPrevio).toBe(15)
        expect(r.dados.dados.avisoPrevioLeituraProporcional).toBeNull()
      })

      it('não expõe segunda leitura em motivos que não sejam acordo mútuo', () => {
        for (const motivo of ['sem_justa_causa', 'pedido_demissao', 'justa_causa'] as const) {
          const r = calcularRescisao({ ...BASE, motivoRescisao: motivo })
          expect(r.sucesso).toBe(true)
          if (r.sucesso) expect(r.dados.dados.avisoPrevioLeituraProporcional).toBeNull()
        }
      })

      it('as duas leituras aparecem no detalhamento, a segunda como neutra', () => {
        const r = calcularRescisao({ ...BASE, motivoRescisao: 'acordo_mutuo' })
        expect(r.sucesso).toBe(true)
        if (!r.sucesso) return

        const neutras = r.dados.detalhamento.filter((i) => i.tipo === 'neutro')
        expect(neutras).toHaveLength(2)
        expect(neutras[0]?.descricao).toContain('484-A')
        expect(neutras[1]?.descricao).toContain('Total Líquido')

        // A linha informativa não pode entrar na soma do total praticado.
        const creditos = r.dados.detalhamento.filter((i) => i.tipo === 'credito')
        const totalLiquidoLinha = creditos.find((i) => i.descricao === 'Total Líquido')
        expect(totalLiquidoLinha?.valor).toBe(r.dados.dados.totalLiquido)
      })

      it('aviso trabalhado zera o valor nas duas leituras', () => {
        const r = calcularRescisao({
          ...BASE,
          motivoRescisao: 'acordo_mutuo',
          avisoPrevisTrabalhado: true,
        })
        expect(r.sucesso).toBe(true)
        if (!r.sucesso) return
        expect(r.dados.dados.avisoPrevio).toBe(0)
        expect(r.dados.dados.avisoPrevioLeituraProporcional?.avisoPrevio).toBe(0)
      })
    })
  })

  // A premissa antiga era que aposentar-se é, por si, um modo de terminar o
  // contrato — e o cálculo saía idêntico ao da demissão sem justa causa. O
  // STF (ADI 1.721/1.770) e a OJ 361 da SDI-1 do TST dizem o contrário: a
  // aposentadoria não extingue o contrato, e a multa de 40% é da **dispensa**.
  describe('aposentadoria', () => {
    const aposentadoria = { ...BASE, motivoRescisao: 'aposentadoria' as const }

    it('não tem multa de 40%: a saída é a pedido do trabalhador', () => {
      const r = calcularRescisao(aposentadoria)
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      expect(r.dados.dados.percentualMultaFGTS).toBe(0)
      expect(r.dados.dados.multaFGTS).toBe(0)
    })

    it('não tem aviso prévio indenizado', () => {
      const r = calcularRescisao(aposentadoria)
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      expect(r.dados.dados.diasAvisoPrevio).toBe(0)
      expect(r.dados.dados.avisoPrevio).toBe(0)
    })

    it('mantém saldo, férias e 13º — o que se perde é só a multa e o aviso', () => {
      const r = calcularRescisao(aposentadoria)
      const pedido = calcularRescisao({ ...BASE, motivoRescisao: 'pedido_demissao' })
      expect(r.sucesso && pedido.sucesso).toBe(true)
      if (!r.sucesso || !pedido.sucesso) return
      expect(r.dados.dados.totalLiquido).toBe(pedido.dados.dados.totalLiquido)
    })

    it('mostra a multa de 40% como linha neutra, fora da soma', () => {
      const r = calcularRescisao(aposentadoria)
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return

      const linha = r.dados.detalhamento.find((i) => i.descricao.includes('Multa de 40%'))
      expect(linha?.tipo).toBe('neutro')
      expect(linha?.valor).toBe(arredondar(BASE.saldoFGTS * 0.4))

      // A invariante que protege o número: `neutro` não entra no total, senão
      // a linha informativa viraria dinheiro que a pessoa não vai receber.
      const creditos = r.dados.detalhamento.filter((i) => i.tipo === 'credito')
      expect(creditos.find((i) => i.descricao === 'Total Líquido')?.valor).toBe(
        r.dados.dados.totalLiquido,
      )
    })

    it('declara a premissa assumida nos avisos', () => {
      const r = calcularRescisao(aposentadoria)
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      expect(r.dados.avisos?.join(' ')).toContain('não extingue o contrato')
      expect(r.dados.avisos?.join(' ')).toContain('sem justa causa')
    })

    it('nenhum outro motivo herda os avisos da aposentadoria', () => {
      for (const motivo of ['sem_justa_causa', 'pedido_demissao', 'acordo_mutuo'] as const) {
        const r = calcularRescisao({ ...BASE, motivoRescisao: motivo })
        expect(r.sucesso).toBe(true)
        if (r.sucesso) expect(r.dados.avisos ?? []).toHaveLength(0)
      }
    })
  })

  describe('com justa causa do empregador', () => {
    it('multa FGTS 40%', () => {
      const r = calcularRescisao({ ...BASE, motivoRescisao: 'com_justa_causa_emp' })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) expect(r.dados.dados.percentualMultaFGTS).toBe(0.4)
    })
  })

  describe('aviso prévio máximo (Lei 12.506/2011)', () => {
    it('cap de 90 dias mesmo com 26+ anos de serviço', () => {
      const r = calcularRescisao({
        ...BASE,
        dataAdmissao: '2000-01-01',
        motivoRescisao: 'sem_justa_causa',
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) expect(r.dados.dados.diasAvisoPrevio).toBe(90)
    })
  })

  describe('detalhamento e total', () => {
    it('detalhamento começa em "Saldo de Salário" e termina em "Total Líquido"', () => {
      const r = calcularRescisao({ ...BASE, motivoRescisao: 'sem_justa_causa' })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        const linhas = r.dados.detalhamento
        expect(linhas[0]?.descricao).toContain('Saldo de Salário')
        expect(linhas[linhas.length - 1]?.descricao).toBe('Total Líquido')
      }
    })

    it('total bruto = soma de todas as verbas creditadas', () => {
      const r = calcularRescisao({ ...BASE, motivoRescisao: 'sem_justa_causa' })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        const d = r.dados.dados
        const soma =
          d.saldoSalario +
          d.avisoPrevio +
          d.feriasVencidas +
          d.feriasPeriodoFechado +
          d.feriasProporcionais +
          d.decimoTerceiroProporcional +
          d.multaFGTS
        expect(d.totalBruto).toBeCloseTo(soma, 1)
      }
    })

    it('férias vencidas plurais aparecem no detalhamento', () => {
      const r = calcularRescisao({
        ...BASE,
        feriasVencidas: 2,
        motivoRescisao: 'sem_justa_causa',
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        const desc = r.dados.detalhamento.find((l) => l.descricao.includes('Vencidas'))
        expect(desc?.descricao).toContain('períodos')
      }
    })
  })

  describe('saldo de salário customizado', () => {
    it('respeita diasTrabalhados informado', () => {
      const padrao = calcularRescisao({ ...BASE, motivoRescisao: 'sem_justa_causa' })
      const custom = calcularRescisao({
        ...BASE,
        diasTrabalhados: 5,
        motivoRescisao: 'sem_justa_causa',
      })
      expect(padrao.sucesso && custom.sucesso).toBe(true)
      if (padrao.sucesso && custom.sucesso) {
        expect(custom.dados.dados.saldoSalario).toBeLessThan(padrao.dados.dados.saldoSalario)
      }
    })

    it('justa causa com saldo zero: detalhamento omite linhas de INSS/IRRF', () => {
      const r = calcularRescisao({
        ...BASE,
        diasTrabalhados: 0,
        motivoRescisao: 'justa_causa',
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.descontoINSS).toBe(0)
        expect(r.dados.dados.descontoIRRF).toBe(0)
        const desc = r.dados.detalhamento.map((d) => d.descricao)
        expect(desc.some((d) => d.startsWith('(-) INSS'))).toBe(false)
        expect(desc.some((d) => d.startsWith('(-) IRRF'))).toBe(false)
      }
    })
  })

  describe('parâmetros opcionais omitidos', () => {
    it('omitir numeroDependentesIRRF assume zero dependentes', () => {
      const r = calcularRescisao({
        salarioBruto: 3000,
        dataAdmissao: '2023-01-01',
        dataRescisao: '2026-03-15',
        saldoFGTS: 9000,
        motivoRescisao: 'sem_justa_causa',
      })
      expect(r.sucesso).toBe(true)
    })

    it('contrato curto, até 14 dias: zero avo de férias', () => {
      // 15/01 → 25/01 = 11 dias, abaixo da "fração superior a 14 dias" do art. 146.
      const r = calcularRescisao({
        salarioBruto: 3000,
        dataAdmissao: '2026-01-15',
        dataRescisao: '2026-01-25',
        saldoFGTS: 0,
        motivoRescisao: 'pedido_demissao',
        avisoPrevisTrabalhado: true,
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.feriasProporcionais).toBe(0)
      }
    })

    it('contrato curto, 17 dias: 1/12 de férias (F92; antes saía zero)', () => {
      // 15/01 → 31/01 = 17 dias > 14 → 1/12 (CLT art. 146, parágrafo único).
      const r = calcularRescisao({
        salarioBruto: 3000,
        dataAdmissao: '2026-01-15',
        dataRescisao: '2026-01-31',
        saldoFGTS: 0,
        motivoRescisao: 'pedido_demissao',
        avisoPrevisTrabalhado: true,
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.feriasProporcionais).toBe(333.33)
      }
    })

    it('exatamente 12 meses → férias do período inteiro', () => {
      // 15/01/2025 → 14/01/2026: o último dia trabalhado fecha o período.
      const r = calcularRescisao({
        salarioBruto: 3000,
        dataAdmissao: '2025-01-15',
        dataRescisao: '2026-01-14',
        saldoFGTS: 3000,
        motivoRescisao: 'sem_justa_causa',
        avisoPrevisTrabalhado: true,
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.feriasPeriodoFechado).toBe(4000)
        expect(r.dados.dados.feriasProporcionais).toBe(0)
      }
    })

    it('saída no aniversário do contrato → férias do período que acabou de fechar', () => {
      // 15/01/2025 → 15/01/2026: 1 dia no período novo (0/12). O período que
      // fechou em 14/01 ainda não pode ter sido gozado: entra inteiro, numa
      // linha própria (ver `periodoRecemFechado`).
      const r = calcularRescisao({
        salarioBruto: 3000,
        dataAdmissao: '2025-01-15',
        dataRescisao: '2026-01-15',
        saldoFGTS: 3000,
        motivoRescisao: 'sem_justa_causa',
        avisoPrevisTrabalhado: true,
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) {
        expect(r.dados.dados.feriasPeriodoFechado).toBe(4000) // 3.000 + 1/3
        expect(r.dados.dados.feriasProporcionais).toBe(0)
        const linha = r.dados.detalhamento.find((l) => l.descricao === 'Férias do Período Completo + 1/3')
        expect(linha?.formula).toContain('de 15/01/2025 a 14/01/2026')
        expect(linha?.formula).toContain('não o conte de novo em férias vencidas')
      }
    })
  })

  // F92 (01/12/2026): o motor somava saldo de salário e 13º numa base só para
  // INSS e IRRF e projetava o aviso indenizado em meses arredondados para
  // cima. As duas coisas são por lei separadas/por dias.
  describe('F92 — tributação em separado do 13º', () => {
    const CASO = {
      salarioBruto: 5000,
      dataAdmissao: '2023-03-01',
      dataRescisao: '2026-06-30',
      saldoFGTS: 0,
      motivoRescisao: 'sem_justa_causa' as const,
    }

    it('INSS do saldo e do 13º em contas separadas (Decreto 3.048, art. 214, §7º)', () => {
      const r = calcularRescisao(CASO)
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      const d = r.dados.dados
      const separado = arredondar(
        calcularINSSProgressivo(d.saldoSalario).valorINSS +
          calcularINSSProgressivo(d.decimoTerceiroProporcional).valorINSS,
      )
      expect(d.descontoINSS).toBe(separado)
      expect(d.descontoINSS).toBe(740.11) // 501,51 + 238,60; somados numa base só davam 968,18
    })

    it('IRRF do 13º separado, com o redutor de 2026 sobre cada parte (Lei 8.134/1990, art. 16, III)', () => {
      const r = calcularRescisao(CASO)
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      // Saldo de R$ 5.000 e 13º de R$ 2.916,67: os dois ficam na faixa do redutor.
      // Na base somada (R$ 7.916,67) o imposto era R$ 1.116,69.
      expect(r.dados.dados.descontoIRRF).toBe(0)
      expect(r.dados.dados.totalLiquido).toBe(16454.34)
    })

    it('IRRF do 13º igual ao da tabela mensal aplicada só ao 13º', () => {
      const r = calcularRescisao({ ...CASO, salarioBruto: 8000, numeroDependentesIRRF: 1 })
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      const d = r.dados.dados
      const inss13 = calcularINSSProgressivo(d.decimoTerceiroProporcional).valorINSS
      const irrf13 = calcularIRRFMensal({
        salarioBruto: d.decimoTerceiroProporcional,
        inss: inss13,
        numeroDependentes: 1,
      }).valorIRRF
      const inssSaldo = calcularINSSProgressivo(d.saldoSalario).valorINSS
      const irrfSaldo = calcularIRRFMensal({
        salarioBruto: d.saldoSalario,
        inss: inssSaldo,
        numeroDependentes: 1,
      }).valorIRRF
      expect(d.descontoIRRF).toBe(arredondar(irrfSaldo + irrf13))
      expect(d.descontoIRRF).toBe(985.72) // só o saldo de R$ 8.000 paga; o 13º de R$ 4.666,67 fica no redutor
    })

    it('detalhamento mostra as duas contas, cada uma na sua linha', () => {
      const r = calcularRescisao({ ...CASO, salarioBruto: 8000 })
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      const desc = r.dados.detalhamento.map((l) => l.descricao)
      expect(desc).toContain('(-) INSS sobre o saldo de salário')
      expect(desc).toContain('(-) INSS sobre o 13º (em separado)')
      expect(desc).toContain('(-) IRRF sobre o saldo de salário')
    })
  })

  describe('F92 — avos pela regra dos 15 dias, com o aviso projetado em dias', () => {
    const base = { salarioBruto: 3000, dataAdmissao: '2023-03-01', saldoFGTS: 0 }

    it('aviso de 39 dias a partir de 30/06 vai até 08/08: 13º de 7/12, não 8/12', () => {
      const r = calcularRescisao({ ...base, dataRescisao: '2026-06-30', motivoRescisao: 'sem_justa_causa' })
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      expect(r.dados.dados.decimoTerceiroProporcional).toBe(1750)
      expect(r.dados.dados.feriasProporcionais).toBe(1666.67) // 5/12: agosto tem só 8 dias
      const aviso = r.dados.detalhamento.find((l) => l.descricao.startsWith('Aviso Prévio'))
      expect(aviso?.formula).toContain('até 08/08/2026')
    })

    it('13º: 14 dias no mês não contam, 15 contam (Lei 4.090/1962, art. 1º, §2º)', () => {
      const r14 = calcularRescisao({ ...base, dataRescisao: '2026-07-14', motivoRescisao: 'pedido_demissao' })
      const r15 = calcularRescisao({ ...base, dataRescisao: '2026-07-15', motivoRescisao: 'pedido_demissao' })
      expect(r14.sucesso && r15.sucesso).toBe(true)
      if (!r14.sucesso || !r15.sucesso) return
      expect(r14.dados.dados.decimoTerceiroProporcional).toBe(1500) // 6/12
      expect(r15.dados.dados.decimoTerceiroProporcional).toBe(1750) // 7/12
    })

    it('admissão no próprio ano: o 13º começa na admissão, não em janeiro', () => {
      const r = calcularRescisao({
        ...base,
        dataAdmissao: '2026-05-01',
        dataRescisao: '2026-06-30',
        motivoRescisao: 'pedido_demissao',
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) expect(r.dados.dados.decimoTerceiroProporcional).toBe(500) // 2/12; antes 6/12
    })

    it('aviso que entra no ano seguinte soma o avo do 13º de lá', () => {
      // 15/12/2026 + 39 dias = 23/01/2027: 12/12 de 2026 + 1/12 de 2027.
      const r = calcularRescisao({
        ...base,
        dataAdmissao: '2023-01-01',
        dataRescisao: '2026-12-15',
        motivoRescisao: 'sem_justa_causa',
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) expect(r.dados.dados.decimoTerceiroProporcional).toBe(3250)
    })

    it('exemplo da página: R$ 3.000, 01/03/2023 → 30/06/2026, FGTS R$ 9.600', () => {
      // Travado: a seção "Exemplo completo" do MDX da rescisão usa estes números.
      const r = calcularRescisao({ ...base, saldoFGTS: 9600, dataRescisao: '2026-06-30', motivoRescisao: 'sem_justa_causa' })
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      const d = r.dados.dados
      expect(d.saldoSalario).toBe(3000)
      expect(d.diasAvisoPrevio).toBe(39)
      expect(d.avisoPrevio).toBe(3900)
      expect(d.feriasProporcionais).toBe(1666.67)
      expect(d.decimoTerceiroProporcional).toBe(1750)
      expect(d.multaFGTS).toBe(3840)
      expect(d.totalBruto).toBe(14156.67)
      expect(d.descontoINSS).toBe(381.79) // 248,60 + 133,19
      expect(d.descontoIRRF).toBe(0)
      expect(d.totalLiquido).toBe(13774.88)
    })
  })

  // Decisão do Paulo (01/12/2026): o período que fecha na saída é pago em
  // todos os motivos. Antes, na dispensa no aniversário do contrato, o aviso
  // empurrava o fim para o período novo e essas férias sumiam.
  describe('F92 — período aquisitivo que fecha na saída', () => {
    const aniversario = {
      salarioBruto: 3000,
      dataAdmissao: '2021-09-30',
      dataRescisao: '2026-09-30',
      saldoFGTS: 14400,
    }

    it('dispensa sem justa causa: período fechado + proporcionais do período novo', () => {
      const r = calcularRescisao({ ...aniversario, motivoRescisao: 'sem_justa_causa' })
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      expect(r.dados.dados.feriasPeriodoFechado).toBe(4000)
      // aviso de 45 dias até 14/11: 30/09–29/10 completo + 16 dias → 2/12
      expect(r.dados.dados.feriasProporcionais).toBe(666.67)
      expect(r.dados.dados.totalLiquido).toBe(19977.38)
    })

    it('pedido de demissão: o mesmo período fechado, sem proporcionais', () => {
      const r = calcularRescisao({ ...aniversario, motivoRescisao: 'pedido_demissao' })
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      expect(r.dados.dados.feriasPeriodoFechado).toBe(4000)
      expect(r.dados.dados.feriasProporcionais).toBe(0)
      expect(r.dados.dados.totalLiquido).toBe(8823.21)
    })

    it('justa causa também recebe o período fechado (direito já adquirido, CLT art. 146)', () => {
      const r = calcularRescisao({ ...aniversario, motivoRescisao: 'justa_causa' })
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      expect(r.dados.dados.feriasPeriodoFechado).toBe(4000)
      expect(r.dados.dados.feriasProporcionais).toBe(0)
      expect(r.dados.dados.totalLiquido).toBe(6751.4)
    })

    it('acordo mútuo paga o período fechado inteiro, não pela metade', () => {
      const r = calcularRescisao({ ...aniversario, motivoRescisao: 'acordo_mutuo' })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) expect(r.dados.dados.feriasPeriodoFechado).toBe(4000)
    })

    it('saída 15 dias ou mais depois do aniversário: fora da janela, nada automático', () => {
      // 15/10/2026 = 16º dia do período novo: o período fechado pode ter sido
      // gozado; se não foi, a pessoa informa em férias vencidas.
      const r = calcularRescisao({ ...aniversario, dataRescisao: '2026-10-15', motivoRescisao: 'pedido_demissao' })
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      expect(r.dados.dados.feriasPeriodoFechado).toBe(0)
      expect(r.dados.dados.feriasProporcionais).toBe(333.33) // 16 dias > 14 → 1/12
    })

    it('contrato de menos de 1 ano não tem período fechado', () => {
      const r = calcularRescisao({
        ...aniversario,
        dataAdmissao: '2026-01-10',
        dataRescisao: '2026-09-30',
        motivoRescisao: 'pedido_demissao',
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) expect(r.dados.dados.feriasPeriodoFechado).toBe(0)
    })
  })

  describe('F92 — saldo de salário no mês da admissão', () => {
    it('admitido em 15/01 e demitido em 31/01: 17 dias, não 31', () => {
      const r = calcularRescisao({
        salarioBruto: 3000,
        dataAdmissao: '2026-01-15',
        dataRescisao: '2026-01-31',
        saldoFGTS: 0,
        motivoRescisao: 'pedido_demissao',
        avisoPrevisTrabalhado: true,
      })
      expect(r.sucesso).toBe(true)
      if (!r.sucesso) return
      expect(r.dados.dados.saldoSalario).toBe(1645.16) // 3.000 ÷ 31 × 17
      expect(r.dados.detalhamento[0]?.descricao).toBe('Saldo de Salário (17 dias)')
    })

    it('diasTrabalhados informado continua valendo', () => {
      const r = calcularRescisao({
        salarioBruto: 3000,
        dataAdmissao: '2026-01-15',
        dataRescisao: '2026-01-31',
        saldoFGTS: 0,
        motivoRescisao: 'pedido_demissao',
        diasTrabalhados: 10,
      })
      expect(r.sucesso).toBe(true)
      if (r.sucesso) expect(r.dados.detalhamento[0]?.descricao).toBe('Saldo de Salário (10 dias)')
    })
  })
})
