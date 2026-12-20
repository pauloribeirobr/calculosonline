/**
 * Cálculo do 13º salário (gratificação natalina).
 *
 * Base legal:
 *  - Lei 4.090/1962: direito ao 13º
 *  - Lei 4.749/1965: pagamento em duas parcelas (até 30/11 e até 20/12)
 *  - Mês com ≥15 dias trabalhados conta inteiro
 *  - 1ª parcela: 50% do bruto, sem descontos
 *  - 2ª parcela: complemento, com INSS + IRRF sobre o total
 */

import type { ErroValidacao, ItemDetalhamento, PassoConferencia, ResultadoOuErro } from '../types'
import { calcularINSSProgressivo, calcularIRRFMensal, getTabelasDoDia } from '../tabelas'
import { passosINSS, passosIRRF } from '../tabelas/conferencia'
import { arredondar, conta, contaSoma, formatarBRL, hojeISO, passo, validarSalario } from '../utils'

export type ParcelaDecimoTerceiro = 'primeira' | 'segunda' | 'total'

export interface DecimoTerceiroParams {
  salarioBruto: number
  /** Mês de admissão (1–12) se admitido no ano corrente, ou null se já estava antes */
  mesAdmissao: number | null
  /** Mês de referência para o cálculo (1–12). Default: mês atual */
  mesReferencia?: number
  /**
   * Ano do 13º. Escolhe as tabelas de INSS e IRRF: as do ano em que a 2ª parcela é paga (até
   * 20/12, Lei 4.749/1965, art. 1º), não as de hoje. Default: o ano corrente em Brasília.
   */
  anoReferencia?: number
  numeroDependentesIRRF: number
  parcela: ParcelaDecimoTerceiro
  /** Dias trabalhados no mês de admissão (≥15 → mês conta inteiro) */
  diasTrabalhados?: number
}

export interface DecimoTerceiroResultado {
  valorBruto: number
  mesesDireito: number
  descontoINSS: number
  descontoIRRF: number
  valorLiquido: number
  parcela: ParcelaDecimoTerceiro
  /**
   * IRRF que seria retido sem o redutor da Lei 15.270/2025 — o imposto apurado
   * pela tabela progressiva. A diferença em relação a `descontoIRRF` é
   * exatamente `redutorIRRF`, e é o que a página do 13º mostra como ganho de
   * 2026.
   */
  irrfSemRedutor: number
  /** Redutor da Lei 15.270/2025 aplicado ao 13º (R$). */
  redutorIRRF: number
  /** true quando o desconto simplificado de R$ 607,20 venceu as deduções legais. */
  usouDescontoSimplificado: boolean
}

function calcularMesesDireito(mesAdmissao: number | null, diasTrabalhados: number): number {
  if (mesAdmissao === null) return 12
  const mesContaInteiro = diasTrabalhados >= 15
  const meses = 12 - mesAdmissao + 1 - (mesContaInteiro ? 0 : 1)
  return Math.max(0, Math.min(12, meses))
}

export function calcularDecimoTerceiro(
  params: DecimoTerceiroParams,
): ResultadoOuErro<DecimoTerceiroResultado> {
  const erros: ErroValidacao[] = []
  const erroSalario = validarSalario(params.salarioBruto)
  if (erroSalario) erros.push(erroSalario)
  if (params.numeroDependentesIRRF < 0) {
    erros.push({
      campo: 'numeroDependentesIRRF',
      mensagem: 'Número de dependentes não pode ser negativo',
    })
  }
  if (params.mesAdmissao !== null && (params.mesAdmissao < 1 || params.mesAdmissao > 12)) {
    erros.push({ campo: 'mesAdmissao', mensagem: 'Mês de admissão deve estar entre 1 e 12' })
  }
  if (
    params.mesReferencia !== undefined &&
    (params.mesReferencia < 1 || params.mesReferencia > 12)
  ) {
    erros.push({ campo: 'mesReferencia', mensagem: 'Mês de referência deve estar entre 1 e 12' })
  }
  if (erros.length > 0) return { sucesso: false, erros }

  const hoje = hojeISO()
  const mesRef = params.mesReferencia ?? Number(hoje.slice(5, 7))
  const anoRef = params.anoReferencia ?? Number(hoje.slice(0, 4))
  // Tabelas do ano do 13º, pela data da 2ª parcela (13/12/2026, opção (a) de docs/virada-2027.md).
  const tabelas = getTabelasDoDia(`${anoRef}-12-20`)
  const diasTrab = params.diasTrabalhados ?? 30

  const mesesDireito = calcularMesesDireito(params.mesAdmissao, diasTrab)
  const valorBruto = arredondar((params.salarioBruto / 12) * mesesDireito)

  const passoBruto = passo(
    '13º bruto',
    `Divida o salário por 12 e multiplique pelos meses com direito (${mesesDireito}): ${formatarBRL(valorBruto)}.`,
    conta(params.salarioBruto, '÷', 12, '×', mesesDireito),
  )

  if (params.parcela === 'primeira') {
    const valorPrimeira = arredondar(valorBruto / 2)
    const detalhamento: ItemDetalhamento[] = [
      {
        descricao: `13º proporcional (${mesesDireito}/12)`,
        valor: valorBruto,
        tipo: 'credito',
        formula: `${formatarBRL(params.salarioBruto)} ÷ 12 × ${mesesDireito}`,
      },
      { descricao: '1ª Parcela (50%)', valor: valorPrimeira, tipo: 'credito' },
    ]
    return {
      sucesso: true,
      dados: {
        resultado: valorPrimeira,
        detalhamento,
        conferencia: [
          passoBruto,
          passo(
            '1ª parcela',
            `Metade do 13º bruto, sem descontos: ${formatarBRL(valorPrimeira)}.`,
            conta(valorBruto, '÷', 2),
          ),
        ],
        baseCalculo: `(Salário ÷ 12) × ${mesesDireito} meses ÷ 2`,
        fonteJuridica: 'Lei 4.749/1965 art. 2º | Lei 4.090/1962',
        dataReferencia: `${anoRef}-${String(mesRef).padStart(2, '0')}-01`,
        dados: {
          valorBruto: valorPrimeira,
          mesesDireito,
          descontoINSS: 0,
          descontoIRRF: 0,
          valorLiquido: valorPrimeira,
          parcela: 'primeira',
          irrfSemRedutor: 0,
          redutorIRRF: 0,
          usouDescontoSimplificado: false,
        },
      },
    }
  }

  // 2ª parcela ou total: INSS e IRRF incidem sobre o valor integral do 13º.
  //
  // O 13º é tributado exclusivamente na fonte — o imposto sai isolado, sem
  // somar com o salário do mês (RIR/2018). Isso vale também para o redutor da
  // Lei 15.270/2025, que a Receita Federal confirmou aplicável ao 13º: o
  // rendimento que entra na fórmula do redutor é o próprio 13º bruto.
  const { valorINSS, detalhamento: detINSS } = calcularINSSProgressivo(valorBruto, tabelas)
  const ir = calcularIRRFMensal({
    salarioBruto: valorBruto,
    inss: valorINSS,
    numeroDependentes: params.numeroDependentesIRRF,
    tabelas,
  })
  const {
    valorIRRF,
    baseCalculo: baseIRRF,
    deducaoAplicada,
    usouDescontoSimplificado,
    impostoApurado,
    redutor,
  } = ir

  const valorLiquidoTotal = arredondar(valorBruto - valorINSS - valorIRRF)
  const primeiraParcelaJaPaga = arredondar(valorBruto / 2)
  const valorPagar =
    params.parcela === 'segunda'
      ? arredondar(valorLiquidoTotal - primeiraParcelaJaPaga)
      : valorLiquidoTotal

  const detalhamento: ItemDetalhamento[] = [
    {
      descricao: `13º proporcional (${mesesDireito}/12)`,
      valor: valorBruto,
      tipo: 'credito',
      formula: `${formatarBRL(params.salarioBruto)} ÷ 12 × ${mesesDireito}`,
    },
    ...detINSS.map<ItemDetalhamento>((d) => ({
      descricao: `INSS ${(d.aliquota * 100).toFixed(1)}% (${d.faixa})`,
      valor: d.valor,
      tipo: 'debito',
      formula: `${formatarBRL(d.base)} × ${(d.aliquota * 100).toFixed(1)}%`,
    })),
    {
      descricao: usouDescontoSimplificado
        ? 'Desconto simplificado (mais vantajoso)'
        : 'Deduções legais (INSS + dependentes)',
      valor: deducaoAplicada,
      tipo: 'neutro',
    },
    { descricao: 'Base de cálculo do IRRF', valor: baseIRRF, tipo: 'neutro' },
    ...(impostoApurado > 0
      ? [
          {
            descricao: 'IRRF pela tabela',
            valor: impostoApurado,
            tipo: 'neutro' as const,
            formula: `Base ${formatarBRL(baseIRRF)}`,
          },
        ]
      : []),
    ...(redutor > 0
      ? [
          {
            descricao: 'Redutor da Lei 15.270/2025',
            valor: redutor,
            tipo: 'credito' as const,
            formula:
              valorIRRF === 0
                ? 'Zera o imposto do 13º'
                : `${formatarBRL(impostoApurado)} − ${formatarBRL(redutor)}`,
          },
        ]
      : []),
    {
      descricao: valorIRRF === 0 ? 'Desconto IRRF (isento)' : 'Desconto IRRF',
      valor: valorIRRF,
      tipo: valorIRRF === 0 ? 'neutro' : 'debito',
    },
    ...(params.parcela === 'segunda'
      ? [
          {
            descricao: '1ª Parcela (já recebida)',
            valor: primeiraParcelaJaPaga,
            tipo: 'debito' as const,
          },
        ]
      : []),
    {
      descricao: params.parcela === 'segunda' ? '2ª Parcela líquida' : '13º Líquido',
      valor: valorPagar,
      tipo: 'credito',
    },
  ]

  const conferencia: PassoConferencia[] = [
    passoBruto,
    ...passosINSS(valorBruto, valorINSS, tabelas),
    ...passosIRRF({
      rendimento: valorBruto,
      inss: valorINSS,
      numeroDependentes: params.numeroDependentesIRRF,
      ir,
      tabelas,
    }),
    ...(valorINSS + valorIRRF > 0
      ? [
          passo(
            '13º líquido',
            `O 13º bruto menos os descontos: ${formatarBRL(valorLiquidoTotal)}.`,
            contaSoma([valorBruto, ...[valorINSS, valorIRRF].filter((v) => v > 0).map((v) => -v)]),
          ),
        ]
      : []),
    ...(params.parcela === 'segunda'
      ? [
          passo(
            '2ª parcela',
            `Tire do líquido a 1ª parcela, que é metade do 13º bruto (${formatarBRL(primeiraParcelaJaPaga)}): ${formatarBRL(valorPagar)}.`,
            conta(valorBruto, '÷', 2),
            conta(valorLiquidoTotal, '−', primeiraParcelaJaPaga),
          ),
        ]
      : []),
  ]

  return {
    sucesso: true,
    dados: {
      resultado: valorPagar,
      detalhamento,
      conferencia,
      baseCalculo: `(Salário ÷ 12) × ${mesesDireito} meses`,
      fonteJuridica:
        'Lei 4.090/1962 | Lei 4.749/1965 | Portaria MPS/MF 13/2026 (INSS) | RIR/2018 e Lei 15.270/2025 (IRRF)',
      dataReferencia: tabelas.vigenciaInicio,
      dados: {
        valorBruto,
        mesesDireito,
        descontoINSS: valorINSS,
        descontoIRRF: valorIRRF,
        valorLiquido: valorPagar,
        parcela: params.parcela,
        irrfSemRedutor: impostoApurado,
        redutorIRRF: redutor,
        usouDescontoSimplificado,
      },
    },
  }
}
