/**
 * Passos do INSS e do IRRF para "Confira este cálculo na sua calculadora" (F107), usados por
 * todas as calculadoras que descontam os dois. A do INSS tem a versão dela, faixa por faixa.
 */

import type { PassoConferencia } from '../types'
import { type ContaConferencia, conta, contaSoma, formatarBRL, passo, porcento } from '../utils'
import type { IRRFMensalResultado, TabelasLegislativas } from './index'

/** INSS progressivo num passo só. Vazio quando não há contribuição. */
export function passosINSS(
  base: number,
  valorINSS: number,
  tabelas: TabelasLegislativas,
  nome = 'INSS',
): PassoConferencia[] {
  if (valorINSS <= 0) return []
  const teto = tabelas.inss[tabelas.inss.length - 1]?.ate ?? Number.POSITIVE_INFINITY
  const limitada = Math.min(base, teto)
  const contas: ContaConferencia[] = []
  const partes: number[] = []
  for (const faixa of tabelas.inss) {
    const fim = Math.min(limitada, faixa.ate ?? limitada)
    if (fim <= faixa.de) continue
    let parcela = fim
    if (faixa.de > 0) {
      const c = conta(fim, '−', faixa.de)
      contas.push(c)
      parcela = c.valor
    }
    const valor = conta(parcela, '×', faixa.aliquota)
    contas.push(valor)
    partes.push(valor.valor)
  }
  if (partes.length > 1) contas.push(contaSoma(partes))
  const acimaDoTeto =
    base > teto ? ` O que passa do teto, de ${formatarBRL(teto)}, não paga INSS.` : ''
  return [
    passo(
      nome,
      partes.length > 1
        ? `Cada alíquota vale só para a parte dentro da faixa.${acimaDoTeto} Some as partes sem arredondar e, no fim, arredonde para centavos: ${formatarBRL(valorINSS)}.`
        : `O valor cabe na 1ª faixa, de ${porcento(tabelas.inss[0]?.aliquota ?? 0)}: ${formatarBRL(valorINSS)}.`,
      ...contas,
    ),
  ]
}

export interface PassosIRRFParams {
  /** Rendimento que entra na tabela (salário, férias + 1/3, 13º, aluguel já sem as despesas). */
  rendimento: number
  inss: number
  numeroDependentes: number
  outrasDeducoes?: number
  ir: IRRFMensalResultado
  tabelas: TabelasLegislativas
  /** "IRRF", "IRRF do 13º"… */
  nome?: string
}

/** IRRF mensal na ordem da lei: maior dedução, tabela, redutor de 2026. */
export function passosIRRF({
  rendimento,
  inss,
  numeroDependentes,
  outrasDeducoes = 0,
  ir,
  tabelas,
  nome = 'IRRF',
}: PassosIRRFParams): PassoConferencia[] {
  if (rendimento <= 0) return []
  const passos: PassoConferencia[] = []
  const simplificado = formatarBRL(tabelas.descontoSimplificadoIRRF)

  // 1. A dedução: legais (INSS, dependentes, outras) ou o desconto simplificado.
  const partes = [inss, numeroDependentes * tabelas.deducaoDependenteIRRF, outrasDeducoes].filter(
    (v) => v > 0,
  )
  const nomes = [
    ...(inss > 0 ? ['INSS'] : []),
    ...(numeroDependentes > 0
      ? [`dependentes (${formatarBRL(tabelas.deducaoDependenteIRRF)} cada)`]
      : []),
    ...(outrasDeducoes > 0 ? ['outras deduções'] : []),
  ]
  const contasDeducao: ContaConferencia[] = []
  if (numeroDependentes > 1)
    contasDeducao.push(conta(numeroDependentes, '×', tabelas.deducaoDependenteIRRF))
  if (partes.length > 1) contasDeducao.push(contaSoma(partes))
  passos.push(
    passo(
      `${nome}: dedução`,
      partes.length === 0
        ? `Sem outras deduções, vale o desconto simplificado de ${simplificado}.`
        : `Compare ${nomes.join(' + ')}, que ${nomes.length > 1 || numeroDependentes > 1 ? 'dão' : 'dá'} ${formatarBRL(ir.deducoesLegais)}, com o desconto simplificado de ${simplificado}. Vale o maior, ${formatarBRL(ir.deducaoAplicada)}.`,
      ...contasDeducao,
    ),
  )

  // 2. A base e a tabela.
  if (rendimento <= ir.deducaoAplicada) {
    passos.push(passo(nome, 'A dedução cobre o valor inteiro: não há imposto.'))
    return passos
  }
  const base = conta(rendimento, '−', ir.deducaoAplicada)
  if (ir.aliquota === 0) {
    passos.push(
      passo(
        nome,
        `Tire a dedução. A base de ${formatarBRL(ir.baseCalculo)} fica na faixa isenta, que vai até ${formatarBRL(tabelas.limiteIsencaoIRRF)}: não há imposto.`,
        base,
      ),
    )
    return passos
  }
  passos.push(
    passo(
      `${nome}: tabela`,
      `Tire a dedução para achar a base, que cai na faixa de ${porcento(ir.aliquota)}. Multiplique por ela e tire a parcela a deduzir da tabela, ${formatarBRL(ir.deducao)}: ${formatarBRL(ir.impostoApurado)}.`,
      base,
      conta(ir.baseCalculo, '×', ir.aliquota, '−', ir.deducao),
    ),
  )

  // 3. O redutor da Lei 15.270/2025.
  const r = tabelas.redutorIRRF
  if (!r || ir.redutor <= 0) return passos
  if (rendimento <= r.limiteIntegral) {
    passos.push(
      passo(
        `${nome}: redutor de 2026`,
        `Até ${formatarBRL(r.limiteIntegral)} por mês, a lei tira até ${formatarBRL(r.valorMaximo)} do imposto, sem passar dele. Aqui tira ${formatarBRL(ir.redutor)}.`,
      ),
    )
  } else {
    const proporcional = conta(rendimento, '×', r.fator)
    const limitado = ir.redutor === ir.impostoApurado
    passos.push(
      passo(
        `${nome}: redutor de 2026`,
        limitado
          ? `Entre ${formatarBRL(r.limiteIntegral)} e ${formatarBRL(r.limiteParcial)}, a lei tira uma parte do imposto, sem passar dele. Aqui tira ${formatarBRL(ir.redutor)}.`
          : `Entre ${formatarBRL(r.limiteIntegral)} e ${formatarBRL(r.limiteParcial)}, a lei tira uma parte do imposto, que diminui conforme o valor sobe: ${formatarBRL(ir.redutor)}.`,
        proporcional,
        conta(r.constante, '−', proporcional.valor),
      ),
    )
  }
  passos.push(
    passo(
      nome,
      `O imposto da tabela menos o redutor: ${formatarBRL(ir.valorIRRF)}.`,
      conta(ir.impostoApurado, '−', ir.redutor),
    ),
  )
  return passos
}
