/** Casos de todas as calculadoras para o "Confira este cálculo" (F107), por slug da página. */

import { calcularAmortizacao, calcularJurosCompostos, calcularPorcentagem } from '../../financeiro'
import { calcularDASMEI } from '../../impostos/das-mei'
import { calcularINSS } from '../../impostos/inss'
import { calcularIRPF } from '../../impostos/irpf'
import { calcularIRRF } from '../../impostos/irrf'
import {
  calcularCDB,
  calcularPoupanca,
  calcularTesouroDireto,
  calcularTesouroReserva,
} from '../../investimentos'
import { calcularMargemLucro } from '../../negocios/margem-lucro'
import { calcularCalorias } from '../../saude/calorias'
import { calcularIMC } from '../../saude/imc'
import { calcularDatas } from '../../tempo/datas'
import { calcularHoras } from '../../tempo/horas'
import { calcularAbonoSalarial } from '../../trabalhista/abono-salarial'
import { calcularAposentadoria } from '../../trabalhista/aposentadoria'
import { calcularDecimoTerceiro } from '../../trabalhista/decimo-terceiro'
import { calcularFerias } from '../../trabalhista/ferias'
import { calcularFeriasDecimoTerceiro } from '../../trabalhista/ferias-decimo-terceiro'
import { calcularFGTS } from '../../trabalhista/fgts'
import { calcularHoraExtra } from '../../trabalhista/hora-extra'
import { calcularRescisao } from '../../trabalhista/rescisao'
import { calcularSalarioLiquido } from '../../trabalhista/salario-liquido'
import { calcularSeguroDesemprego } from '../../trabalhista/seguro-desemprego'
import type { ResultadoOuErro } from '../../types'

type Caso = () => ResultadoOuErro<unknown>

/** Salários que passam por todas as faixas do INSS e do IRRF, pelo redutor e pelo teto. */
export const SALARIOS = [
  800, 1621, 1999.99, 2902.84, 2902.85, 3333.33, 4354.27, 5000, 5000.01, 5432.1, 6000, 6789.45,
  7350, 7350.01, 8475.55, 9876.54, 25000,
]

/** Todas as combinações dos valores de cada campo. */
function combinar<T extends Record<string, readonly unknown[]>>(
  campos: T,
): Array<{ [K in keyof T]: T[K][number] }> {
  let lista: Array<Record<string, unknown>> = [{}]
  for (const [campo, valores] of Object.entries(campos))
    lista = lista.flatMap((c) => valores.map((v) => ({ ...c, [campo]: v })))
  return lista as Array<{ [K in keyof T]: T[K][number] }>
}

export const CASOS: Record<string, Caso[]> = {
  inss: combinar({
    salarioBruto: SALARIOS,
    categoria: ['empregado', 'autonomo', 'facultativo', 'mei'] as const,
  }).map((p) => () => calcularINSS(p)),

  'salario-liquido': combinar({
    salarioBruto: SALARIOS,
    numeroDependentesIRRF: [0, 1, 3],
    temValeTransporte: [false, true],
    extras: [false, true],
  }).map(
    ({ extras, ...p }) =>
      () =>
        calcularSalarioLiquido({
          ...p,
          ...(extras
            ? {
                outrasDeducoes: [{ descricao: 'Previdência', valor: 150.55 }],
                outrosDescontos: [{ descricao: 'Plano', valor: 89.9 }],
                adicionais: [{ descricao: 'Vale-refeição', valor: 600 }],
              }
            : {}),
        }),
  ),

  irrf: [
    ...combinar({ salarioBruto: SALARIOS, numeroDependentes: [0, 2], pensaoAlimenticia: [0, 500] }),
    ...combinar({
      salarioBruto: [500, 2000, 5000, 6500, 12000],
      numeroDependentes: [0],
      origemRendimento: ['aluguel'] as const,
      despesasAluguel: [{}, { iptu: 150.5, condominio: 400, taxaAdministracao: 250 }],
    }),
  ].map((p) => () => calcularIRRF(p)),

  'decimo-terceiro': combinar({
    salarioBruto: SALARIOS,
    mesAdmissao: [null, 6, 12],
    parcela: ['primeira', 'segunda', 'total'] as const,
    numeroDependentesIRRF: [0, 2],
  }).map((p) => () => calcularDecimoTerceiro(p)),

  ferias: combinar({
    salarioBruto: SALARIOS,
    diasFaltas: [0, 10],
    diasAbono: [0, 8],
    numeroDependentes: [0, 2],
    emAtraso: [false, true],
  }).map((p) => () => calcularFerias(p)),

  'ferias-e-decimo-terceiro': combinar({
    salarioBruto: SALARIOS,
    mesAdmissao: [null, 8],
    diasAbono: [0, 10],
    numeroDependentes: [0, 1],
  }).map((p) => () => calcularFeriasDecimoTerceiro(p)),

  'rescisao-trabalhista': combinar({
    salarioBruto: SALARIOS,
    dataAdmissao: ['2020-03-10', '2026-02-01'],
    dataRescisao: ['2026-08-31', '2026-11-17'],
    motivoRescisao: ['sem_justa_causa', 'pedido_demissao', 'acordo_mutuo', 'justa_causa'] as const,
    saldoFGTS: [0, 15000],
    feriasVencidas: [0, 1],
  }).map((p) => () => calcularRescisao({ ...p, numeroDependentesIRRF: 1 })),

  'hora-extra': [
    ...combinar({
      salarioBruto: [1621, 3000, 4567.89],
      jornadaMensalHoras: ['44h', '36h'] as const,
      quantidadeHoras: [0, 10],
      quantidadeMinutos: [5, 20],
      tipoHora: ['util', 'domingo', 'noturna'] as const,
      horaNoturnaReduzida: [false, true],
    }).map((p) => ({ ...p, dsr: { diasUteis: 25, diasDescanso: 6 } })),
    {
      salarioBruto: 3000,
      jornadaMensalHoras: '44h' as const,
      quantidadeHoras: 0,
      tipoHora: 'util' as const,
      horasPorDia: '1h30 45min 2h 1:20',
    },
    {
      salarioBruto: 2500,
      jornadaMensalHoras: 180,
      quantidadeHoras: 12,
      tipoHora: 'noturna' as const,
      horaNoturnaReduzida: true,
      adicionalNegociado: 0.7,
    },
  ].map((p) => () => calcularHoraExtra(p)),

  fgts: combinar({
    salarioBruto: [1621, 3333.33, 9000],
    mesesTrabalhados: [0, 1, 37],
    saldoAtual: [0, 450, 7654.32, 50000],
    modalidade: ['rescisao', 'saque_aniversario', 'contribuicao_mensal'] as const,
  }).map((p) => () => calcularFGTS(p)),

  'seguro-desemprego': combinar({
    salario1: [1621, 2222.17, 2222.18, 3000, 3703.99, 5000],
    salario2: [0, 1900, 3100.55],
    salario3: [0, 2750.1],
    mesesTrabalhados: [3, 13, 30],
    solicitacao: ['1', '3'] as const,
    data: ['2026-12-19'],
  }).map((p) => () => calcularSeguroDesemprego(p)),

  'abono-salarial': combinar({
    mesesTrabalhados: [1, 5, 7, 12],
    mediaMensal: [2000],
    pisCincoAnos: ['sim'] as const,
    mesNascimento: ['1', '11-12'] as const,
  }).map((p) => () => calcularAbonoSalarial(p)),

  aposentadoria: combinar({
    sexo: ['feminino', 'masculino'] as const,
    dataNascimento: ['1960-05-10'],
    anosContribuicao: [10, 15, 27, 45],
    mesesContribuicao: [0, 7],
    mediaSalarios: [1700, 2345.67, 8475.55, 12000],
    contribuiaAntesReforma: ['sim'] as const,
    continuaContribuindo: ['sim', 'nao'] as const,
    dataReferencia: ['2026-12-19'],
  }).map((p) => () => calcularAposentadoria(p)),

  irpf: combinar({
    rendimentosTributaveis: [0, 24000, 42000.55, 60000, 61234.56, 80000, 88200, 150000.99],
    irrfRetidoFonte: [0, 1234.56, 9000],
    numeroDependentes: [0, 2],
    contribuicaoINSS: [0, 7432.1],
    despesasMedicas: [0, 5000.75],
    despesasEducacao: [0, 20000],
  }).map((p) => () => calcularIRPF(p)),

  'das-mei': combinar({
    atividadePrincipal: ['comercio', 'industria', 'servico', 'comercio_servico'] as const,
    data: ['2026-12-19', '2027-02-01'],
  }).map((p) => () => calcularDASMEI(p)),

  porcentagem: combinar({
    tipo: [
      'percentual_de',
      'valor_de_percent',
      'variacao_percentual',
      'valor_acrescimo',
      'valor_desconto',
      'porcentagem_inversa',
    ] as const,
    valorA: [3, 10, 199.9, 1234567.89, -50],
    valorB: [7, 12.5, 200, 0.35, -8],
  }).map((p) => () => calcularPorcentagem(p)),

  'juros-compostos': combinar({
    principal: [0, 1000, 123456.78],
    taxa: [
      { periodoTaxa: 'mensal', taxaJuros: 0.01 },
      { periodoTaxa: 'mensal', taxaJuros: 0.0123456 },
      { periodoTaxa: 'anual', taxaJuros: 0.1475 },
      { periodoTaxa: 'diario', taxaJuros: 0.0005 },
    ] as const,
    prazoMeses: [1, 7, 12, 31, 360],
    aporteMensal: [0, 100, 333.33],
  }).map(
    ({ taxa, ...p }) =>
      () =>
        calcularJurosCompostos({ ...p, ...taxa }),
  ),

  ...Object.fromEntries(
    (['emprestimo', 'financiamento'] as const).map((slug) => [
      slug,
      combinar({
        valorFinanciado: slug === 'emprestimo' ? [1000, 10000.5] : [200000, 750000],
        taxaMensalJuros: [0.009, 0.0199, 0.08],
        prazoMeses: slug === 'emprestimo' ? [1, 2, 24] : [120, 420],
        sistema: ['price', 'sac'] as const,
        taxaSeguroMensal: [0, 0.0003],
      }).map((p) => () => calcularAmortizacao(p)),
    ]),
  ),

  cdb: combinar({
    valorInicial: [100, 10000, 54321.09],
    taxa: [
      { tipo: 'cdi', taxaAnual: 1.1 },
      { tipo: 'prefixado', taxaAnual: 0.1345 },
      { tipo: 'ipca_mais', taxaAnual: 0.0678 },
    ] as const,
    prazoMeses: [1, 5, 12, 24, 37],
  }).map(
    ({ taxa, ...p }) =>
      () =>
        calcularCDB({ ...p, ...taxa }),
  ),

  poupanca: combinar({
    valorInicial: [0, 1000, 54321.09],
    prazoMeses: [1, 12, 61],
    aporteMensal: [0, 250.5],
    selicAnual: [0.08, 0.15],
  }).map((p) => () => calcularPoupanca(p)),

  'tesouro-direto': combinar({
    valorInicial: [100, 10000, 54321.09],
    tipo: ['prefixado', 'selic', 'ipca_plus'] as const,
    taxaAnual: [0.0678],
    prazoMeses: [1, 12, 37],
  }).map((p) => () => calcularTesouroDireto(p)),

  'tesouro-reserva': [
    ...combinar({
      valorInicial: [1, 1000, 25000.5],
      prazo: [1, 12, 25],
      unidade: ['meses'] as const,
    }),
    ...combinar({
      valorInicial: [1000, 25000.5],
      prazo: [1, 10, 29, 30, 200, 800],
      unidade: ['dias'] as const,
    }),
  ].map((p) => () => calcularTesouroReserva(p)),

  imc: combinar({ peso: [48.3, 70, 121.7], altura: [1.5, 1.755, 2.01] }).map(
    (p) => () => calcularIMC(p),
  ),

  calorias: combinar({
    peso: [48.35, 70],
    altura: [155, 175.5],
    idade: [19, 64],
    sexo: ['masculino', 'feminino'] as const,
    nivelAtividade: ['sedentario', 'leve', 'intenso'] as const,
    objetivo: ['perda', 'manutencao', 'ganho'] as const,
  }).map((p) => () => calcularCalorias(p)),

  'margem-lucro': combinar({
    custoTotal: [10, 33.33, 120],
    taxaVendaPercent: [0, 3.49, 12],
    frete: [0, 8.5],
    alvo: [{ precoVenda: 95.9 }, { margemDesejadaPercent: 30 }, { markupPercent: 50 }],
  }).map(
    ({ alvo, ...p }) =>
      () =>
        calcularMargemLucro({ ...p, ...alvo }),
  ),

  datas: [
    ...combinar({
      modo: ['diferenca'] as const,
      dataInicial: ['2026-01-01', '2024-02-29', '2026-01-31'],
      dataFinal: ['2026-01-31', '2026-02-01', '2026-09-23', '2028-03-01', '2055-12-31'],
      incluirDataInicial: [false, true],
      apenasDiasUteis: [false, true],
      calendarioFeriados: ['nacionais'] as const,
    }),
    ...combinar({
      modo: ['somar', 'subtrair'] as const,
      dataInicial: ['2026-12-19', '2024-02-29'],
      dias: [5, 30, 400],
      meses: [0, 11],
      apenasDiasUteis: [false, true],
      calendarioFeriados: ['nacionais'] as const,
    }),
  ].map((p) => () => calcularDatas(p)),

  horas: [
    ...['8h30 + 7h45 - 1h15', '45min + 20min', '8h', '1h - 2h30', '30min'].map((conta) => ({
      modo: 'somar' as const,
      conta,
    })),
    ...combinar({
      modo: ['diferenca'] as const,
      horaInicial: ['08:00', '22:15', '00:20'],
      horaFinal: ['17:30', '06:00', '00:50'],
      intervaloMinutos: [0, 15],
    }),
    ...['7h30', '7,5', '7,33', '450min', '45min', '175,5', '2', '0,4'].map((valor) => ({
      modo: 'converter' as const,
      valor,
    })),
  ].map((p) => () => calcularHoras(p)),
}
