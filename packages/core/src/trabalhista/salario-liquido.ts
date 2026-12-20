/**
 * Cálculo de salário líquido CLT.
 *
 * Base legal:
 *  - INSS progressivo: EC 103/2019, art. 28, e Portaria MPS/MF nº 13/2026
 *  - IRRF: RIR/2018 (Decreto 9.580/2018), tabela mensal vigente em 2026
 *  - Vale-transporte: Lei 7.418/1985, art. 9º, II (desconto máx. 6%)
 */

import type {
  ErroValidacao,
  ItemDetalhamento,
  ItemValor,
  PassoConferencia,
  ResultadoOuErro,
} from '../types'
import { somarItens } from '../types'
import {
  calcularINSSProgressivo,
  calcularIRRFMensal,
  getTabelasVigentes,
} from '../tabelas'
import { passosINSS, passosIRRF } from '../tabelas/conferencia'
import { arredondar, conta, contaSoma, formatarBRL, passo, validarSalario } from '../utils'

export interface SalarioLiquidoParams {
  salarioBruto: number
  numeroDependentesIRRF: number
  /**
   * Plano de saúde, previdência privada, etc. — reduzem a base do IRRF E
   * também o salário líquido (é dinheiro descontado do contracheque, não
   * só um abatimento fiscal). Lista itemizada: cada item vira uma linha no
   * detalhamento, com a descrição informada pelo usuário.
   */
  outrasDeducoes?: ItemValor[]
  /** Se true, desconta 6% do salário (limite legal) a título de vale-transporte */
  temValeTransporte?: boolean
  /** Outros descontos que NÃO afetam a base do IRRF (ex.: empréstimo consignado) */
  outrosDescontos?: ItemValor[]
  /**
   * Benefícios que não entram na folha/CLT (vale-refeição, vale-alimentação,
   * bônus etc.) — não afetam INSS/IRRF nem o salário líquido "legal", mas
   * aparecem como complemento informativo após ele (linha "Total com
   * adicionais").
   */
  adicionais?: ItemValor[]
}

export interface SalarioLiquidoResultado {
  salarioBruto: number
  descontoINSS: number
  descontoIRRF: number
  descontoVT: number
  outrasDeducoes: number
  outrosDescontos: number
  totalDescontos: number
  salarioLiquido: number
  totalAdicionais: number
  totalComAdicionais: number
  /** Alíquota efetiva real do INSS sobre o salário bruto */
  aliquotaEfetivaINSS: number
  /** Alíquota efetiva real do IRRF sobre o salário bruto */
  aliquotaEfetivaIRRF: number
  /** IRRF que seria retido sem o redutor da Lei 15.270/2025. */
  irrfSemRedutor: number
  /** Redutor da Lei 15.270/2025 aplicado (R$). */
  redutorIRRF: number
  /** true quando o desconto simplificado de R$ 607,20 venceu as deduções legais. */
  usouDescontoSimplificado: boolean
}

export function calcularSalarioLiquido(
  params: SalarioLiquidoParams,
): ResultadoOuErro<SalarioLiquidoResultado> {
  const erros: ErroValidacao[] = []
  const erroSalario = validarSalario(params.salarioBruto)
  if (erroSalario) erros.push(erroSalario)
  if (params.numeroDependentesIRRF < 0 || !Number.isFinite(params.numeroDependentesIRRF)) {
    erros.push({
      campo: 'numeroDependentesIRRF',
      mensagem: 'Número de dependentes não pode ser negativo',
    })
  }
  if ((params.outrasDeducoes ?? []).some((item) => item.valor < 0)) {
    erros.push({ campo: 'outrasDeducoes', mensagem: 'Outras deduções não podem ser negativas' })
  }
  if ((params.outrosDescontos ?? []).some((item) => item.valor < 0)) {
    erros.push({ campo: 'outrosDescontos', mensagem: 'Outros descontos não podem ser negativos' })
  }
  if ((params.adicionais ?? []).some((item) => item.valor < 0)) {
    erros.push({ campo: 'adicionais', mensagem: 'Adicionais não podem ser negativos' })
  }
  if (erros.length > 0) return { sucesso: false, erros }

  const outrasDeducoes = arredondar(somarItens(params.outrasDeducoes))
  const outrosDescontos = arredondar(somarItens(params.outrosDescontos))
  const totalAdicionais = arredondar(somarItens(params.adicionais))

  const { valorINSS, detalhamento: detINSS } = calcularINSSProgressivo(params.salarioBruto)

  const ir = calcularIRRFMensal({
    salarioBruto: params.salarioBruto,
    inss: valorINSS,
    numeroDependentes: params.numeroDependentesIRRF,
    outrasDeducoes,
  })
  const {
    valorIRRF,
    baseCalculo: baseIRRF,
    aliquota,
    impostoApurado,
    redutor,
    usouDescontoSimplificado,
  } = ir

  const descontoVT = params.temValeTransporte ? arredondar(params.salarioBruto * 0.06) : 0
  const totalDescontos = arredondar(
    valorINSS + valorIRRF + descontoVT + outrasDeducoes + outrosDescontos,
  )
  const salarioLiquido = arredondar(params.salarioBruto - totalDescontos)
  const totalComAdicionais = arredondar(salarioLiquido + totalAdicionais)

  const detalhamento: ItemDetalhamento[] = [
    { descricao: 'Salário Bruto', valor: params.salarioBruto, tipo: 'credito' },
    ...detINSS.map<ItemDetalhamento>((d) => ({
      descricao: `INSS ${(d.aliquota * 100).toFixed(1)}% (${d.faixa})`,
      valor: d.valor,
      tipo: 'debito',
      formula: `${formatarBRL(d.base)} × ${(d.aliquota * 100).toFixed(1)}%`,
    })),
    ...(redutor > 0
      ? [
          {
            descricao: 'Redutor da Lei 15.270/2025',
            valor: redutor,
            tipo: 'credito' as const,
            formula:
              valorIRRF === 0
                ? `Zera o IRRF de ${formatarBRL(impostoApurado)}`
                : `${formatarBRL(impostoApurado)} − ${formatarBRL(redutor)}`,
          },
        ]
      : []),
    {
      descricao: valorIRRF === 0 && redutor > 0 ? 'IRRF (zerado pelo redutor)' : 'IRRF',
      valor: valorIRRF,
      tipo: 'debito',
      formula:
        aliquota === 0
          ? `Base ${formatarBRL(baseIRRF)} — isento`
          : `Base ${formatarBRL(baseIRRF)} × ${(aliquota * 100).toFixed(1)}%`,
    },
    ...(descontoVT > 0
      ? [
          {
            descricao: 'Vale-Transporte (6%)',
            valor: descontoVT,
            tipo: 'debito' as const,
            formula: `${formatarBRL(params.salarioBruto)} × 6%`,
          },
        ]
      : []),
    ...(params.outrasDeducoes ?? [])
      .filter((item) => item.valor > 0)
      .map<ItemDetalhamento>((item) => ({
        descricao: item.descricao,
        valor: item.valor,
        tipo: 'debito',
      })),
    ...(params.outrosDescontos ?? [])
      .filter((item) => item.valor > 0)
      .map<ItemDetalhamento>((item) => ({
        descricao: item.descricao,
        valor: item.valor,
        tipo: 'debito',
      })),
    { descricao: 'Salário Líquido', valor: salarioLiquido, tipo: 'neutro' },
    ...(params.adicionais ?? [])
      .filter((item) => item.valor > 0)
      .map<ItemDetalhamento>((item) => ({
        descricao: item.descricao,
        valor: item.valor,
        tipo: 'credito',
      })),
    ...(totalAdicionais > 0
      ? [
          {
            descricao: 'Total com Adicionais',
            valor: totalComAdicionais,
            tipo: 'neutro' as const,
          },
        ]
      : []),
  ]

  const tabelas = getTabelasVigentes()
  const descontos = [valorINSS, valorIRRF, descontoVT, outrasDeducoes, outrosDescontos].filter(
    (v) => v > 0,
  )
  const conferencia: PassoConferencia[] = [
    ...passosINSS(params.salarioBruto, valorINSS, tabelas),
    ...passosIRRF({
      rendimento: params.salarioBruto,
      inss: valorINSS,
      numeroDependentes: params.numeroDependentesIRRF,
      outrasDeducoes,
      ir,
      tabelas,
    }),
    ...(descontoVT > 0
      ? [
          passo(
            'Vale-transporte',
            `6% do salário bruto: ${formatarBRL(descontoVT)}.`,
            conta(params.salarioBruto, '×', 0.06),
          ),
        ]
      : []),
    ...(descontos.length > 0
      ? [
          passo(
            'Salário líquido',
            `O salário bruto menos cada desconto: ${formatarBRL(salarioLiquido)}.`,
            contaSoma([params.salarioBruto, ...descontos.map((v) => -v)]),
          ),
        ]
      : []),
    ...(totalAdicionais > 0
      ? [
          passo(
            'Com os adicionais',
            `O líquido mais os benefícios fora da folha: ${formatarBRL(totalComAdicionais)}.`,
            conta(salarioLiquido, '+', totalAdicionais),
          ),
        ]
      : []),
  ]

  return {
    sucesso: true,
    dados: {
      resultado: salarioLiquido,
      detalhamento,
      conferencia,
      baseCalculo: `Salário Bruto (${formatarBRL(params.salarioBruto)}) − INSS − IRRF − descontos`,
      fonteJuridica:
        'Portaria MPS/MF 13/2026 (INSS) | RIR/2018 e Lei 15.270/2025 (IRRF) | Lei 7.418/1985 (vale-transporte)',
      dataReferencia: tabelas.vigenciaInicio,
      dados: {
        salarioBruto: params.salarioBruto,
        descontoINSS: valorINSS,
        descontoIRRF: valorIRRF,
        descontoVT,
        outrasDeducoes,
        outrosDescontos,
        totalDescontos,
        salarioLiquido,
        totalAdicionais,
        totalComAdicionais,
        aliquotaEfetivaINSS: arredondar((valorINSS / params.salarioBruto) * 10000) / 10000,
        aliquotaEfetivaIRRF: arredondar((valorIRRF / params.salarioBruto) * 10000) / 10000,
        irrfSemRedutor: impostoApurado,
        redutorIRRF: redutor,
        usouDescontoSimplificado,
      },
    },
  }
}
