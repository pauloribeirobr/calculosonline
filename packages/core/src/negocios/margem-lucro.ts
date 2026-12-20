/**
 * Cálculo de margem de lucro e markup.
 *
 * Diferença entre os dois conceitos:
 *  - Margem de lucro = Lucro ÷ Preço de Venda × 100
 *  - Markup          = Lucro ÷ Custo × 100
 *
 * Recebe um dos três (preço, markup ou margem desejada) e calcula o restante.
 *
 * Custos separados (F106, opcionais): frete, embalagem e outros custos somam ao custo; a
 * taxa da maquininha ou da plataforma incide sobre o **preço de venda**, então não dá para
 * somá-la ao custo antes de saber o preço. Com ela:
 *  - Lucro = Preço − Custos − Preço × Taxa
 *  - Preço pela margem = Custos ÷ (1 − Margem − Taxa)
 *  - Preço pelo markup = Custos × (1 + Markup) ÷ (1 − Taxa)
 *
 * O markup segue sendo Lucro ÷ Custos (sem a taxa no denominador). Sem os campos novos, a
 * conta é a mesma de antes: links e históricos antigos dão o mesmo resultado.
 */

import type {
  ErroValidacao,
  ItemDetalhamento,
  PassoConferencia,
  ResultadoOuErro,
} from '../types'
import { arredondar, conta, formatarBRL, hojeISO } from '../utils'

export interface MargemLucroParams {
  /** Custo do produto ou serviço. O nome ficou por causa dos links já compartilhados. */
  custoTotal: number
  /** Frete pago por quem vende (R$ por venda) */
  frete?: number
  /** Embalagem (R$ por venda) */
  embalagem?: number
  /** Outros custos da venda (R$) */
  outrosCustos?: number
  /** Taxa da maquininha, do marketplace ou do delivery: % sobre o preço de venda (4 = 4%) */
  taxaVendaPercent?: number
  /** Se informado, calcula margem/markup a partir do preço */
  precoVenda?: number
  /** Se informado e precoVenda não, calcula o preço a partir do markup */
  markupPercent?: number
  /**
   * Se informado e os dois acima não, calcula o preço a partir da margem
   * desejada sobre o preço de venda: Preço = Custo ÷ (1 − Margem ÷ 100).
   * Precisa ser menor que 100% — margem de 100% exigiria preço infinito.
   */
  margemDesejadaPercent?: number
}

export interface MargemLucroResultado {
  precoVenda: number
  lucro: number
  margemLucro: number
  markup: number
  /** Custo do produto + frete + embalagem + outros (sem a taxa sobre a venda) */
  custos: number
  /** Taxa sobre a venda, em R$ */
  taxaVenda: number
}

/** Campo opcional vazio (undefined ou NaN) vale zero. */
function ouZero(valor: number | undefined): number {
  return valor !== undefined && Number.isFinite(valor) ? valor : 0
}

export function calcularMargemLucro(
  params: MargemLucroParams,
): ResultadoOuErro<MargemLucroResultado> {
  const erros: ErroValidacao[] = []
  if (params.custoTotal <= 0 || !Number.isFinite(params.custoTotal)) {
    erros.push({ campo: 'custoTotal', mensagem: 'Custo deve ser maior que zero' })
  }
  const frete = ouZero(params.frete)
  const embalagem = ouZero(params.embalagem)
  const outrosCustos = ouZero(params.outrosCustos)
  const taxaPercent = ouZero(params.taxaVendaPercent)
  for (const [campo, valor] of Object.entries({ frete, embalagem, outrosCustos })) {
    if (valor < 0) erros.push({ campo, mensagem: 'O custo não pode ser negativo' })
  }
  if (taxaPercent < 0 || taxaPercent >= 100) {
    erros.push({
      campo: 'taxaVendaPercent',
      mensagem: 'A taxa deve ser maior ou igual a 0 e menor que 100%',
    })
  }
  const temPreco =
    params.precoVenda !== undefined &&
    Number.isFinite(params.precoVenda) &&
    params.precoVenda > 0
  const temMarkup =
    params.markupPercent !== undefined && Number.isFinite(params.markupPercent)
  const temMargemDesejada =
    params.margemDesejadaPercent !== undefined &&
    Number.isFinite(params.margemDesejadaPercent)
  if (!temPreco && !temMarkup && !temMargemDesejada) {
    erros.push({
      campo: 'precoVenda',
      mensagem: 'Informe o preço de venda, o markup ou a margem desejada',
    })
  }
  if (
    temMargemDesejada &&
    (params.margemDesejadaPercent! < 0 || params.margemDesejadaPercent! >= 100)
  ) {
    erros.push({
      campo: 'margemDesejadaPercent',
      mensagem: 'Margem desejada deve ser maior ou igual a 0 e menor que 100%',
    })
  } else if (
    temMargemDesejada &&
    !temPreco &&
    !temMarkup &&
    taxaPercent > 0 &&
    params.margemDesejadaPercent! + taxaPercent >= 100
  ) {
    erros.push({
      campo: 'margemDesejadaPercent',
      mensagem: 'A margem e a taxa somadas precisam ficar abaixo de 100% do preço',
    })
  }
  if (erros.length > 0) return { sucesso: false, erros }

  const custos = arredondar(params.custoTotal + frete + embalagem + outrosCustos)
  const taxa = taxaPercent / 100

  let precoVenda: number
  if (temPreco) {
    precoVenda = params.precoVenda!
  } else if (temMarkup) {
    precoVenda = arredondar((custos * (1 + params.markupPercent! / 100)) / (1 - taxa))
  } else {
    precoVenda = arredondar(custos / (1 - params.margemDesejadaPercent! / 100 - taxa))
  }

  const taxaVenda = arredondar(precoVenda * taxa)
  const lucro = arredondar(precoVenda - custos - taxaVenda)

  // O que a pessoa pediu volta igual, sem o resto do arredondamento do preço.
  const margemLucro =
    !temPreco && !temMarkup
      ? params.margemDesejadaPercent!
      : precoVenda === 0
        ? 0
        : arredondar((lucro / precoVenda) * 100)
  const markup =
    !temPreco && temMarkup ? params.markupPercent! : arredondar((lucro / custos) * 100)

  const extras: ItemDetalhamento[] = [
    { descricao: 'Frete', valor: frete, tipo: 'debito' as const },
    { descricao: 'Embalagem', valor: embalagem, tipo: 'debito' as const },
    { descricao: 'Outros custos', valor: outrosCustos, tipo: 'debito' as const },
  ].filter((item) => item.valor > 0)

  const detalhamento: ItemDetalhamento[] = [
    ...(extras.length > 0
      ? [
          {
            descricao: 'Custo do produto ou serviço',
            valor: params.custoTotal,
            tipo: 'debito' as const,
          },
          ...extras,
        ]
      : []),
    // Com as parcelas listadas acima, o total é soma delas: neutro, para não parecer outro desconto.
    { descricao: 'Custo Total', valor: custos, tipo: extras.length > 0 ? 'neutro' : 'debito' },
    { descricao: 'Preço de Venda', valor: precoVenda, tipo: 'credito' },
    ...(taxaPercent > 0
      ? [
          {
            descricao: 'Taxa sobre a venda',
            valor: taxaVenda,
            tipo: 'debito' as const,
            formula: `${taxaPercent.toLocaleString('pt-BR')}% × ${formatarBRL(precoVenda)}`,
          },
        ]
      : []),
    { descricao: 'Lucro', valor: lucro, tipo: lucro >= 0 ? 'credito' : 'debito' },
    {
      descricao: 'Margem de Lucro',
      valor: margemLucro,
      tipo: 'neutro',
      formula: `(Lucro ÷ Preço) × 100 = ${margemLucro.toFixed(2)}%`,
    },
    {
      descricao: 'Markup',
      valor: markup,
      tipo: 'neutro',
      formula: `(Lucro ÷ Custo) × 100 = ${markup.toFixed(2)}%`,
    },
  ]

  // Passo a passo para refazer na calculadora (F107).
  const conferencia: PassoConferencia[] = []
  if (extras.length > 0) {
    conferencia.push({
      titulo: 'Custos',
      texto: `O custo do produto mais os outros custos da venda: ${formatarBRL(custos)}.`,
      contas: [
        conta(params.custoTotal, ...extras.flatMap((e) => ['+' as const, e.valor])).texto,
      ],
    })
  }
  if (!temPreco && temMarkup) {
    const fator = conta(params.markupPercent!, '÷', 100, '+', 1)
    const comMarkup = conta(custos, '×', fator.valor)
    const semTaxa = conta(1, '−', taxa)
    conferencia.push({
      titulo: 'Preço de venda',
      texto:
        taxaPercent > 0
          ? `Some o markup ao custo e divida pelo que sobra depois da taxa: ${formatarBRL(precoVenda)}.`
          : `O custo mais o markup: ${formatarBRL(precoVenda)}.`,
      contas: [
        fator.texto,
        comMarkup.texto,
        ...(taxaPercent > 0
          ? [semTaxa.texto, conta(comMarkup.valor, '÷', semTaxa.valor).texto]
          : []),
      ],
    })
  } else if (!temPreco) {
    const margemDecimal = params.margemDesejadaPercent! / 100
    const parteDoCusto =
      taxaPercent > 0 ? conta(1, '−', margemDecimal, '−', taxa) : conta(1, '−', margemDecimal)
    conferencia.push({
      titulo: 'Preço de venda',
      texto: `Tire a margem${taxaPercent > 0 ? ' e a taxa' : ''} de 1 (o preço inteiro) e divida o custo pelo que sobra: ${formatarBRL(precoVenda)}.`,
      contas: [parteDoCusto.texto, conta(custos, '÷', parteDoCusto.valor).texto],
    })
  }
  if (taxaPercent > 0) {
    conferencia.push({
      titulo: 'Taxa sobre a venda',
      texto: `${taxaPercent.toLocaleString('pt-BR')}% do preço de venda: ${formatarBRL(taxaVenda)}.`,
      contas: [conta(precoVenda, '×', taxa).texto],
    })
  }
  conferencia.push({
    titulo: 'Lucro',
    texto: `O preço menos o custo${taxaPercent > 0 ? ' e a taxa' : ''}: ${formatarBRL(lucro)}.`,
    contas: [
      (taxaPercent > 0
        ? conta(precoVenda, '−', custos, '−', taxaVenda)
        : conta(precoVenda, '−', custos)
      ).texto,
    ],
  })
  if (precoVenda > 0) {
    conferencia.push({
      titulo: 'Margem de lucro',
      texto:
        !temPreco && !temMarkup
          ? `O lucro dividido pelo preço, em %. É a margem que você pediu (${margemLucro.toLocaleString('pt-BR')}%); se faltar um pouco, são os centavos do preço.`
          : `O lucro dividido pelo preço, em %: ${margemLucro.toLocaleString('pt-BR')}%.`,
      contas: [conta(lucro, '÷', precoVenda, '×', 100).texto],
    })
  }
  conferencia.push({
    titulo: 'Markup',
    texto:
      !temPreco && temMarkup
        ? `O lucro dividido pelo custo, em %. É o markup que você pediu (${markup.toLocaleString('pt-BR')}%); se mudar um pouco, são os centavos do preço.`
        : `O lucro dividido pelo custo, em %: ${markup.toLocaleString('pt-BR')}%.`,
    contas: [conta(lucro, '÷', custos, '×', 100).texto],
  })

  return {
    sucesso: true,
    dados: {
      resultado: precoVenda,
      detalhamento,
      conferencia,
      baseCalculo:
        taxaPercent > 0
          ? 'Margem = Lucro ÷ Preço | Markup = Lucro ÷ Custo | Preço = Custo ÷ (1 − Margem − Taxa)'
          : 'Margem = Lucro ÷ Preço | Markup = Lucro ÷ Custo | Preço = Custo ÷ (1 − Margem)',
      fonteJuridica: 'Conceitos de contabilidade de custos',
      dataReferencia: hojeISO(),
      dados: { precoVenda, lucro, margemLucro, markup, custos, taxaVenda },
    },
  }
}
