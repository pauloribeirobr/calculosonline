/**
 * Cálculo de rescisão de contrato CLT.
 *
 * Base legal:
 *  - CLT arts. 477–487
 *  - Lei 12.506/2011: aviso prévio proporcional (3 dias por ano, máx. 90 dias)
 *  - Lei 8.036/1990 art. 18: multa rescisória do FGTS
 *  - CLT art. 484-A: rescisão por acordo mútuo (multa 20%, aviso 15 dias)
 *  - CLT art. 487, §1º: o aviso indenizado integra o tempo de serviço
 *  - Lei 4.090/1962 art. 1º, §2º: no 13º, fração de 15 dias ou mais vale 1/12
 *  - CLT art. 146, parágrafo único: nas férias, fração acima de 14 dias vale 1/12
 *  - Decreto 3.048/1999 art. 214, §7º: INSS do 13º "em separado"
 *  - Lei 8.134/1990 art. 16, III: IRRF do 13º exclusivo na fonte, separado dos
 *    demais rendimentos
 *  - Lei 7.713/1988 art. 6º, V, e Súmula 386 do STJ: aviso prévio indenizado e
 *    férias indenizadas (com o 1/3) são isentos de IRRF
 */

import type {
  ErroValidacao,
  ItemDetalhamento,
  PassoConferencia,
  ResultadoOuErro,
} from '../types'
import { calcularINSSProgressivo, calcularIRRFMensal, getTabelasDoDia } from '../tabelas'
import { passosINSS, passosIRRF } from '../tabelas/conferencia'
import {
  anosCompletos,
  arredondar,
  conta,
  contaSoma,
  diasNoMes,
  formatarBRL,
  mesesEntre,
  passo,
  porcento,
  validarSalario,
} from '../utils'

export type MotivoRescisao =
  | 'sem_justa_causa'
  | 'com_justa_causa_emp'
  | 'justa_causa'
  | 'pedido_demissao'
  | 'acordo_mutuo'
  | 'aposentadoria'

export interface RescisaoParams {
  salarioBruto: number
  /** Data de admissão no formato ISO "AAAA-MM-DD" */
  dataAdmissao: string
  /** Data de rescisão no formato ISO "AAAA-MM-DD" */
  dataRescisao: string
  motivoRescisao: MotivoRescisao
  /** Saldo do FGTS para cálculo da multa */
  saldoFGTS: number
  /** Dias trabalhados no mês de rescisão (default: dia da rescisão) */
  diasTrabalhados?: number
  /** Períodos de férias completos vencidos e não gozados (0, 1 ou 2) */
  feriasVencidas?: number
  numeroDependentesIRRF?: number
  /** true = aviso trabalhado | false = aviso indenizado */
  avisoPrevisTrabalhado?: boolean
}

/**
 * Resultado da segunda leitura do aviso prévio no acordo mútuo (art. 484-A, I).
 * `null` fora do acordo mútuo e quando as duas leituras coincidem (até 1 ano
 * completo de casa). Ver `diasAvisoAcordoProporcional`.
 */
export interface LeituraAvisoAcordo {
  diasAvisoPrevio: number
  avisoPrevio: number
  totalBruto: number
  totalLiquido: number
  /** Quanto essa leitura acrescenta ao total líquido da leitura praticada */
  diferencaLiquido: number
}

export interface RescisaoResultado {
  saldoSalario: number
  avisoPrevio: number
  feriasVencidas: number
  /**
   * Férias + 1/3 do período aquisitivo que acabou de fechar na saída (F92).
   * Fora de `feriasVencidas`, que é o que o usuário informa.
   */
  feriasPeriodoFechado: number
  feriasProporcionais: number
  decimoTerceiroProporcional: number
  multaFGTS: number
  totalBruto: number
  descontoINSS: number
  descontoIRRF: number
  totalLiquido: number
  diasAvisoPrevio: number
  mesesTrabalhados: number
  avisoPrevioIndenizado: boolean
  percentualMultaFGTS: number
  avisoPrevioLeituraProporcional: LeituraAvisoAcordo | null
}

/** "15" e não "15.0"; "16,5" e não "16.5" — dias de aviso podem ser fracionários. */
function formatarDias(dias: number): string {
  return Number.isInteger(dias) ? String(dias) : dias.toFixed(1).replace('.', ',')
}

/** Aviso prévio proporcional cheio (Lei 12.506/2011): 30 dias + 3 por ano, teto 90. */
function avisoPrevioProporcional(anos: number): number {
  return Math.min(90, 30 + anos * 3)
}

function calcularDiasAvisoPrevio(anos: number, motivo: MotivoRescisao): number {
  // `aposentadoria` entra aqui junto com o pedido de demissão: quem se
  // aposenta e sai por decisão própria não recebe aviso prévio indenizado —
  // é ele quem deve o aviso à empresa. Ver `percentualMultaFGTS`.
  if (motivo === 'justa_causa' || motivo === 'pedido_demissao' || motivo === 'aposentadoria') {
    return 0
  }
  if (motivo === 'acordo_mutuo') return DIAS_AVISO_ACORDO_MINIMO
  return avisoPrevioProporcional(anos)
}

/**
 * Leitura restritiva do art. 484-A, I: "metade" incide sobre o aviso mínimo
 * de 30 dias da CLT art. 487, resultando em 15 dias fixos qualquer que seja
 * o tempo de casa. É o cálculo que a maioria das empresas pratica.
 */
const DIAS_AVISO_ACORDO_MINIMO = 15

/**
 * Leitura proporcional do art. 484-A, I: "metade" incide sobre o aviso prévio
 * efetivamente devido, que desde a Lei 12.506/2011 é proporcional ao tempo de
 * serviço. Para quem tem mais de 1 ano completo dá mais que 15 dias.
 *
 * As duas leituras convivem na jurisprudência e **coincidem até 1 ano completo**
 * de casa (30 ÷ 2 = 15). A calculadora mostra as duas em vez de escolher uma —
 * ver F40 no `FEATURES.md` e o diário de 2026-08-20 no `MEMORY.md`.
 */
function diasAvisoAcordoProporcional(anos: number): number {
  return avisoPrevioProporcional(anos) / 2
}

/**
 * Multa rescisória do art. 18 da Lei 8.036/1990.
 *
 * **`aposentadoria` saiu da faixa de 40%, e essa é a correção.** Ela estava
 * ali por uma premissa que o direito não sustenta: a de que aposentar-se é,
 * em si, um modo de terminar o contrato. Não é — o STF declarou
 * inconstitucionais os §§ 1º e 2º do art. 453 da CLT (ADI 1.721 e 1.770) e a
 * **OJ 361 da SDI-1 do TST** fechou a questão: *"a aposentadoria espontânea
 * não é causa de extinção do contrato de trabalho se o empregado permanece
 * prestando serviços ao empregador após a jubilação"*, e a multa de 40% é
 * devida **na dispensa imotivada**, sobre a totalidade dos depósitos do
 * contrato.
 *
 * Ou seja, quem encerra o contrato é a empresa (→ `sem_justa_causa`, com
 * multa) ou o próprio trabalhador (→ saída a pedido, sem multa). A opção
 * `aposentadoria` do formulário representa o segundo caso, que é o que a
 * pessoa quer dizer ao escolher "vou me aposentar e sair"; o primeiro caso
 * está no aviso do resultado e na linha informativa de 40%.
 *
 * **Não confundir com o saque:** a aposentadoria libera o saque do saldo do
 * FGTS (Lei 8.036/1990, art. 20, III) mesmo sem multa nenhuma. Sacar o saldo
 * e receber a multa são coisas diferentes, e a confusão entre as duas é
 * provavelmente a origem do 0.4 que estava aqui.
 */
function percentualMultaFGTS(motivo: MotivoRescisao): number {
  if (motivo === 'sem_justa_causa' || motivo === 'com_justa_causa_emp') {
    return 0.4
  }
  if (motivo === 'acordo_mutuo') return 0.2
  return 0
}

// ---------------------------------------------------------------------------
// Contagem de avos (F92). Antes, a projeção do aviso indenizado somava
// `Math.ceil(dias / 30)` meses ("39 dias = 2 meses") e o 13º contava o mês da
// rescisão inteiro desde janeiro, qualquer que fosse o dia ou a admissão. As
// duas regras legais são por dias: 15+ dias no mês para o 13º, 15+ dias na
// fração do período aquisitivo para as férias. Datas sempre ao meio-dia local
// (como o resto do motor), para a conta de dias não cair num fuso.
// ---------------------------------------------------------------------------

const MS_DIA = 86_400_000

function somarDiasData(data: Date, dias: number): Date {
  const r = new Date(data)
  r.setDate(r.getDate() + dias)
  return r
}

/** Soma meses mantendo o dia; se o mês de destino não tem o dia (31/01 + 1), fica no último dia. */
function somarMesesData(data: Date, meses: number): Date {
  const alvo = new Date(data.getFullYear(), data.getMonth() + meses, 1, 12)
  const ultimo = new Date(alvo.getFullYear(), alvo.getMonth() + 1, 0).getDate()
  alvo.setDate(Math.min(data.getDate(), ultimo))
  return alvo
}

/** "08/08/2026" — sem `toLocaleDateString`, que depende do ICU do ambiente. */
function formatarDataBR(data: Date): string {
  const dd = String(data.getDate()).padStart(2, '0')
  const mm = String(data.getMonth() + 1).padStart(2, '0')
  return `${dd}/${mm}/${data.getFullYear()}`
}

/** Dias corridos de `inicio` a `fim`, contando os dois. */
function diasInclusivos(inicio: Date, fim: Date): number {
  return Math.round((fim.getTime() - inicio.getTime()) / MS_DIA) + 1
}

/**
 * Avos de 13º (Lei 4.090/1962, art. 1º, §2º): cada mês civil de `inicio` a
 * `fim` conta 1/12 se houve 15 dias ou mais de trabalho nele. Se a projeção do
 * aviso entra no ano seguinte, os meses de lá contam também (são avos do 13º
 * do ano seguinte, devidos na mesma rescisão).
 */
function avosDecimoTerceiro(inicio: Date, fim: Date): number {
  let avos = 0
  let ano = inicio.getFullYear()
  let mes = inicio.getMonth()
  while (ano < fim.getFullYear() || (ano === fim.getFullYear() && mes <= fim.getMonth())) {
    const primeiro = ano === inicio.getFullYear() && mes === inicio.getMonth() ? inicio.getDate() : 1
    const ultimo =
      ano === fim.getFullYear() && mes === fim.getMonth()
        ? fim.getDate()
        : new Date(ano, mes + 1, 0).getDate()
    if (ultimo - primeiro + 1 >= 15) avos++
    mes++
    if (mes > 11) {
      mes = 0
      ano++
    }
  }
  return avos
}

/** Início do período aquisitivo que contém `data`: o último aniversário da admissão até ela. */
function inicioPeriodoAquisitivo(admissao: Date, data: Date): Date {
  let anos = data.getFullYear() - admissao.getFullYear()
  let inicio = somarMesesData(admissao, anos * 12)
  if (inicio > data) {
    anos--
    inicio = somarMesesData(admissao, anos * 12)
  }
  return inicio
}

/**
 * Avos de férias proporcionais (CLT art. 146, parágrafo único): meses
 * completos do período aquisitivo em curso, contados a partir do aniversário
 * da admissão, mais 1/12 se a fração final passa de 14 dias. Se `fim` fecha o
 * período exatamente, são 12.
 */
function avosFerias(admissao: Date, fim: Date): number {
  const inicio = inicioPeriodoAquisitivo(admissao, fim)
  const diaSeguinte = somarDiasData(fim, 1)
  let meses = 0
  while (meses < 12 && somarMesesData(inicio, meses + 1) <= diaSeguinte) meses++
  if (meses === 12) return 12
  const fracao = diasInclusivos(somarMesesData(inicio, meses), fim)
  return fracao > 14 ? meses + 1 : meses
}

/**
 * Período aquisitivo que **acabou de fechar** na saída e por isso ainda não
 * pode ter sido gozado: a saída real cai no último dia dele ou nos primeiros
 * 14 dias do período seguinte. As férias dele são devidas por inteiro, com o
 * 1/3, em qualquer motivo de saída, inclusive justa causa (CLT art. 146,
 * caput: "período de férias cujo direito tenha adquirido").
 *
 * Decisão do Paulo (01/12/2026, F92): pagar esse período em todos os casos.
 * Antes, só o pedido de demissão o recebia (como 12/12 de proporcionais), e
 * por acidente; na dispensa, o aviso indenizado empurrava o fim do contrato
 * para o período novo e as férias do período fechado sumiam. Ele não é
 * "vencido" no sentido do formulário, e a linha do detalhamento avisa para não
 * contá-lo de novo lá.
 */
function periodoRecemFechado(admissao: Date, saida: Date): { inicio: Date; fim: Date } | null {
  const primeiroAniversario = somarMesesData(admissao, 12)
  const diaSeguinte = somarDiasData(saida, 1)
  // Saída no último dia do período (o dia seguinte é aniversário).
  const inicioSeguinte = inicioPeriodoAquisitivo(admissao, diaSeguinte)
  if (inicioSeguinte.getTime() === diaSeguinte.getTime() && diaSeguinte >= primeiroAniversario) {
    return { inicio: somarMesesData(inicioSeguinte, -12), fim: saida }
  }
  // Saída nos primeiros 14 dias do período novo.
  const inicioAtual = inicioPeriodoAquisitivo(admissao, saida)
  if (inicioAtual >= primeiroAniversario && diasInclusivos(inicioAtual, saida) <= 14) {
    return { inicio: somarMesesData(inicioAtual, -12), fim: somarDiasData(inicioAtual, -1) }
  }
  return null
}

export function calcularRescisao(params: RescisaoParams): ResultadoOuErro<RescisaoResultado> {
  const erros: ErroValidacao[] = []
  const erroSalario = validarSalario(params.salarioBruto)
  if (erroSalario) erros.push(erroSalario)
  if (params.saldoFGTS < 0 || !Number.isFinite(params.saldoFGTS)) {
    erros.push({ campo: 'saldoFGTS', mensagem: 'Saldo FGTS não pode ser negativo' })
  }
  if ((params.numeroDependentesIRRF ?? 0) < 0) {
    erros.push({
      campo: 'numeroDependentesIRRF',
      mensagem: 'Número de dependentes não pode ser negativo',
    })
  }

  const dataAdm = new Date(params.dataAdmissao + 'T12:00:00')
  const dataResc = new Date(params.dataRescisao + 'T12:00:00')

  if (Number.isNaN(dataAdm.getTime()) || Number.isNaN(dataResc.getTime())) {
    erros.push({ campo: 'dataRescisao', mensagem: 'Data inválida' })
  }
  if (dataResc <= dataAdm) {
    erros.push({
      campo: 'dataRescisao',
      mensagem: 'Data de rescisão deve ser posterior à admissão',
    })
  }
  if (erros.length > 0) return { sucesso: false, erros }

  const anos = anosCompletos(dataAdm, dataResc)
  const mesesTrabalhados = mesesEntre(dataAdm, dataResc)
  // Tabelas da data da saída, não de hoje (13/12/2026, opção (a) de docs/virada-2027.md): o
  // INSS é da competência da rescisão. O IRRF é por regime de caixa e o pagamento pode cair
  // até 10 dias depois (CLT art. 477, §6º); uma saída no fim de dezembro paga em janeiro teria
  // o IRRF pela tabela do ano seguinte. Fica com a data da saída, que é o que o formulário pede.
  const tabelas = getTabelasDoDia(params.dataRescisao)
  const dataReferencia = tabelas.vigenciaInicio
  // O 13º da rescisão começa em 1º de janeiro do ano da saída, ou na admissão
  // se ela foi nesse mesmo ano.
  const inicioAnoRescisao = new Date(dataResc.getFullYear(), 0, 1, 12)
  const inicio13 = dataAdm > inicioAnoRescisao ? dataAdm : inicioAnoRescisao

  // Saldo de salário — proporcional aos dias trabalhados no mês de rescisão.
  // Admitido no mesmo mês da saída, os dias começam na admissão (F92: antes,
  // 15/01 → 31/01 pagava 31 dias em vez de 17).
  const mesmoMesDaAdmissao =
    dataAdm.getFullYear() === dataResc.getFullYear() && dataAdm.getMonth() === dataResc.getMonth()
  const diasUltimoMes =
    params.diasTrabalhados ??
    (mesmoMesDaAdmissao ? diasInclusivos(dataAdm, dataResc) : dataResc.getDate())
  const totalDiasUltimoMes = diasNoMes(dataResc)
  const saldoSalario = arredondar(
    (params.salarioBruto / totalDiasUltimoMes) * diasUltimoMes,
  )

  // Período aquisitivo que fechou na saída real (não na projetada): não depende do aviso.
  const periodoFechado = periodoRecemFechado(dataAdm, dataResc)

  // A partir daqui tudo depende dos dias de aviso prévio: o aviso indenizado
  // projeta tempo de serviço, que muda férias proporcionais, 13º e, por
  // consequência, INSS e IRRF. Por isso a rescisão inteira é montada em
  // função dos dias — no acordo mútuo ela roda duas vezes, uma por leitura
  // do art. 484-A, I (ver `diasAvisoAcordoProporcional`).
  const montarRescisao = (diasAvisoPrevio: number) => {
    const avisoPrevioIndenizado = !params.avisoPrevisTrabalhado && diasAvisoPrevio > 0
    const avisoPrevio = avisoPrevioIndenizado
      ? arredondar((params.salarioBruto / 30) * diasAvisoPrevio)
      : 0

    // Quando indenizado, o aviso integra o tempo de serviço (CLT art. 487,
    // §1º): o contrato termina, para férias e 13º, no último dia do aviso.
    // Dia fracionário (19,5 na leitura proporcional do acordo) não completa dia.
    const fimProjetado = avisoPrevioIndenizado
      ? somarDiasData(dataResc, Math.floor(diasAvisoPrevio))
      : dataResc

    // Direito a verbas em rescisão por justa causa do empregado: nada além do saldo + férias vencidas
    const direitoVerbas = params.motivoRescisao !== 'justa_causa'

    // Férias vencidas (paga inclusive em justa causa, art. 146)
    const periodosVencidos = params.feriasVencidas ?? 0
    const feriasVencidasValor = arredondar(params.salarioBruto * periodosVencidos * (1 + 1 / 3))

    // Período que acabou de fechar na saída: férias inteiras + 1/3, em qualquer
    // motivo (ver `periodoRecemFechado`). As proporcionais passam a ser só as
    // do período novo, que existe quando o aviso projeta o contrato para ele.
    const feriasPeriodoFechado = periodoFechado
      ? arredondar(params.salarioBruto * (1 + 1 / 3))
      : 0

    // Férias proporcionais: avos do período aquisitivo em curso no fim projetado.
    const mesesProporcionaisFerias =
      periodoFechado && fimProjetado <= periodoFechado.fim ? 0 : avosFerias(dataAdm, fimProjetado)
    const feriasProporcionais = direitoVerbas
      ? arredondar((params.salarioBruto / 12) * mesesProporcionaisFerias * (1 + 1 / 3))
      : 0

    // 13º proporcional: avos do ano da saída (e do seguinte, se o aviso entra nele).
    const meses13 = avosDecimoTerceiro(inicio13, fimProjetado)
    const decimoTerceiro = direitoVerbas ? arredondar((params.salarioBruto / 12) * meses13) : 0

    // Multa FGTS
    const percentualMulta = percentualMultaFGTS(params.motivoRescisao)
    const multaFGTS = arredondar(params.saldoFGTS * percentualMulta)

    // Total bruto
    const totalBruto = arredondar(
      saldoSalario +
        avisoPrevio +
        feriasVencidasValor +
        feriasPeriodoFechado +
        feriasProporcionais +
        decimoTerceiro +
        multaFGTS,
    )

    // Descontos (F92): saldo de salário e 13º são tributados **cada um na sua
    // conta**. Antes os dois eram somados numa base só, o que empurrava a soma
    // para faixas mais altas das duas tabelas e tirava o redutor de 2026: num
    // salário de R$ 5.000 com 3 anos de casa, R$ 1.294 a mais de desconto.
    // - INSS do 13º em separado (Decreto 3.048/1999, art. 214, §7º).
    // - IRRF do 13º exclusivo na fonte, separado dos demais rendimentos (Lei
    //   8.134/1990, art. 16, III), com o redutor da Lei 15.270/2025 sobre o
    //   próprio 13º, igual à calculadora de 13º (`decimo-terceiro.ts`).
    // Aviso indenizado, férias indenizadas com 1/3 e multa do FGTS ficam fora
    // das duas bases (Lei 7.713/1988, art. 6º, V; Súmula 386 do STJ).
    const dependentes = params.numeroDependentesIRRF ?? 0
    const inssSaldo = calcularINSSProgressivo(saldoSalario, tabelas).valorINSS
    const inss13 = calcularINSSProgressivo(decimoTerceiro, tabelas).valorINSS
    const irSaldo = calcularIRRFMensal({
      salarioBruto: saldoSalario,
      inss: inssSaldo,
      numeroDependentes: dependentes,
      tabelas,
    })
    const ir13 = calcularIRRFMensal({
      salarioBruto: decimoTerceiro,
      inss: inss13,
      numeroDependentes: dependentes,
      tabelas,
    })
    const irrfSaldo = irSaldo.valorIRRF
    const irrf13 = ir13.valorIRRF
    const valorINSS = arredondar(inssSaldo + inss13)
    const valorIRRF = arredondar(irrfSaldo + irrf13)

    const totalLiquido = arredondar(totalBruto - valorINSS - valorIRRF)

    const detalhamento: ItemDetalhamento[] = [
      {
        descricao: `Saldo de Salário (${diasUltimoMes} dias)`,
        valor: saldoSalario,
        tipo: 'credito',
      },
      ...(avisoPrevio > 0
        ? [
            {
              descricao: `Aviso Prévio Indenizado (${formatarDias(diasAvisoPrevio)} dias)`,
              valor: avisoPrevio,
              tipo: 'credito' as const,
              formula: `${formatarBRL(params.salarioBruto)} ÷ 30 × ${formatarDias(diasAvisoPrevio)} dias; conta como tempo de serviço até ${formatarDataBR(fimProjetado)}`,
            },
          ]
        : []),
      ...(feriasVencidasValor > 0
        ? [
            {
              descricao: `Férias Vencidas + 1/3 (${periodosVencidos} período${periodosVencidos > 1 ? 's' : ''})`,
              valor: feriasVencidasValor,
              tipo: 'credito' as const,
            },
          ]
        : []),
      ...(periodoFechado
        ? [
            {
              descricao: 'Férias do Período Completo + 1/3',
              valor: feriasPeriodoFechado,
              tipo: 'credito' as const,
              formula: `período aquisitivo de ${formatarDataBR(periodoFechado.inicio)} a ${formatarDataBR(periodoFechado.fim)}, que acabou de fechar e ainda não foi gozado; não o conte de novo em férias vencidas`,
            },
          ]
        : []),
      ...(feriasProporcionais > 0
        ? [
            {
              descricao: `Férias Proporcionais + 1/3 (${mesesProporcionaisFerias}/12)`,
              valor: feriasProporcionais,
              tipo: 'credito' as const,
              formula: `${formatarBRL(params.salarioBruto)} ÷ 12 × ${mesesProporcionaisFerias} + 1/3 (fração acima de 14 dias conta 1 mês)`,
            },
          ]
        : []),
      ...(decimoTerceiro > 0
        ? [
            {
              descricao: `13º Proporcional (${meses13}/12)`,
              valor: decimoTerceiro,
              tipo: 'credito' as const,
              formula: `${formatarBRL(params.salarioBruto)} ÷ 12 × ${meses13} (mês com 15 dias ou mais conta inteiro)`,
            },
          ]
        : []),
      ...(multaFGTS > 0
        ? [
            {
              descricao: `Multa FGTS ${(percentualMulta * 100).toFixed(0)}%`,
              valor: multaFGTS,
              tipo: 'credito' as const,
              formula: `${formatarBRL(params.saldoFGTS)} × ${(percentualMulta * 100).toFixed(0)}%`,
            },
          ]
        : []),
      { descricao: 'Total Bruto', valor: totalBruto, tipo: 'credito' },
      ...(inssSaldo > 0
        ? [{ descricao: '(-) INSS sobre o saldo de salário', valor: inssSaldo, tipo: 'debito' as const }]
        : []),
      ...(inss13 > 0
        ? [{ descricao: '(-) INSS sobre o 13º (em separado)', valor: inss13, tipo: 'debito' as const }]
        : []),
      ...(irrfSaldo > 0
        ? [{ descricao: '(-) IRRF sobre o saldo de salário', valor: irrfSaldo, tipo: 'debito' as const }]
        : []),
      ...(irrf13 > 0
        ? [{ descricao: '(-) IRRF sobre o 13º (em separado)', valor: irrf13, tipo: 'debito' as const }]
        : []),
      { descricao: 'Total Líquido', valor: totalLiquido, tipo: 'credito' },
    ]

    const salario = params.salarioBruto
    const verbas = [
      saldoSalario,
      avisoPrevio,
      feriasVencidasValor,
      feriasPeriodoFechado,
      feriasProporcionais,
      decimoTerceiro,
      multaFGTS,
    ].filter((v) => v > 0)
    const descontos = [inssSaldo, inss13, irrfSaldo, irrf13].filter((v) => v > 0)
    const conferencia: PassoConferencia[] = [
      passo(
        'Saldo de salário',
        `Divida o salário pelos dias do mês da saída (${totalDiasUltimoMes}) e multiplique pelos dias trabalhados: ${formatarBRL(saldoSalario)}.`,
        conta(salario, '÷', totalDiasUltimoMes, '×', diasUltimoMes),
      ),
      ...(avisoPrevio > 0
        ? [
            passo(
              'Aviso prévio indenizado',
              `Divida o salário por 30 e multiplique pelos dias do aviso: ${formatarBRL(avisoPrevio)}.`,
              conta(salario, '÷', 30, '×', diasAvisoPrevio),
            ),
          ]
        : []),
      ...(feriasVencidasValor > 0
        ? [
            passo(
              'Férias vencidas + 1/3',
              `Um salário por período vencido. Dividir por 3 e multiplicar por 4 já soma o 1/3: ${formatarBRL(feriasVencidasValor)}.`,
              conta(salario, '×', periodosVencidos, '÷', 3, '×', 4),
            ),
          ]
        : []),
      ...(feriasPeriodoFechado > 0
        ? [
            passo(
              'Férias do período completo + 1/3',
              `Um salário mais 1/3: ${formatarBRL(feriasPeriodoFechado)}.`,
              conta(salario, '÷', 3, '×', 4),
            ),
          ]
        : []),
      ...(feriasProporcionais > 0
        ? [
            passo(
              'Férias proporcionais + 1/3',
              `Divida o salário por 12 e multiplique pelos meses (${mesesProporcionaisFerias}). Dividir por 3 e multiplicar por 4 soma o 1/3: ${formatarBRL(feriasProporcionais)}.`,
              conta(salario, '÷', 12, '×', mesesProporcionaisFerias, '÷', 3, '×', 4),
            ),
          ]
        : []),
      ...(decimoTerceiro > 0
        ? [
            passo(
              '13º proporcional',
              `Divida o salário por 12 e multiplique pelos meses (${meses13}): ${formatarBRL(decimoTerceiro)}.`,
              conta(salario, '÷', 12, '×', meses13),
            ),
          ]
        : []),
      ...(multaFGTS > 0
        ? [
            passo(
              'Multa do FGTS',
              `${porcento(percentualMulta)} do saldo do FGTS: ${formatarBRL(multaFGTS)}.`,
              conta(params.saldoFGTS, '×', percentualMulta),
            ),
          ]
        : []),
      ...(verbas.length > 1
        ? [passo('Total bruto', `Some tudo: ${formatarBRL(totalBruto)}.`, contaSoma(verbas))]
        : []),
      ...passosINSS(saldoSalario, inssSaldo, tabelas, 'INSS do saldo de salário'),
      ...passosIRRF({
        rendimento: saldoSalario,
        inss: inssSaldo,
        numeroDependentes: dependentes,
        ir: irSaldo,
        tabelas,
        nome: 'IRRF do saldo de salário',
      }),
      ...passosINSS(decimoTerceiro, inss13, tabelas, 'INSS do 13º'),
      ...passosIRRF({
        rendimento: decimoTerceiro,
        inss: inss13,
        numeroDependentes: dependentes,
        ir: ir13,
        tabelas,
        nome: 'IRRF do 13º',
      }),
      passo(
        'Total líquido',
        `O total bruto menos os descontos. Aviso indenizado, férias e multa do FGTS não têm desconto: ${formatarBRL(totalLiquido)}.`,
        contaSoma([totalBruto, ...descontos.map((v) => -v)]),
      ),
    ]

    return {
      conferencia,
      saldoSalario,
      avisoPrevio,
      feriasVencidas: feriasVencidasValor,
      feriasPeriodoFechado,
      feriasProporcionais,
      decimoTerceiroProporcional: decimoTerceiro,
      multaFGTS,
      totalBruto,
      descontoINSS: valorINSS,
      descontoIRRF: valorIRRF,
      totalLiquido,
      diasAvisoPrevio,
      mesesTrabalhados,
      avisoPrevioIndenizado,
      percentualMultaFGTS: percentualMulta,
      detalhamento,
    }
  }

  // Leitura praticada (restritiva no acordo mútuo): é a que define o resultado
  // principal — nenhum cálculo existente muda de valor.
  const diasPraticado = calcularDiasAvisoPrevio(anos, params.motivoRescisao)
  const principal = montarRescisao(diasPraticado)

  // Segunda leitura, só no acordo mútuo e só quando diverge da primeira
  // (até 1 ano completo de casa as duas dão os mesmos 15 dias).
  const diasProporcional =
    params.motivoRescisao === 'acordo_mutuo' ? diasAvisoAcordoProporcional(anos) : null
  const alternativa =
    diasProporcional !== null && diasProporcional !== diasPraticado
      ? montarRescisao(diasProporcional)
      : null

  const avisoPrevioLeituraProporcional: LeituraAvisoAcordo | null = alternativa
    ? {
        diasAvisoPrevio: alternativa.diasAvisoPrevio,
        avisoPrevio: alternativa.avisoPrevio,
        totalBruto: alternativa.totalBruto,
        totalLiquido: alternativa.totalLiquido,
        diferencaLiquido: arredondar(alternativa.totalLiquido - principal.totalLiquido),
      }
    : null

  const detalhamento: ItemDetalhamento[] = [
    ...principal.detalhamento,
    ...(avisoPrevioLeituraProporcional
      ? [
          {
            descricao: 'Leitura alternativa do art. 484-A, I — aviso proporcional',
            valor: avisoPrevioLeituraProporcional.avisoPrevio,
            tipo: 'neutro' as const,
            formula: `metade de ${formatarDias(avisoPrevioProporcional(anos))} dias = ${formatarDias(
              avisoPrevioLeituraProporcional.diasAvisoPrevio,
            )} dias (acima usamos ${formatarDias(diasPraticado)})`,
          },
          {
            descricao: 'Total Líquido nessa leitura',
            valor: avisoPrevioLeituraProporcional.totalLiquido,
            tipo: 'neutro' as const,
            formula: `${formatarBRL(avisoPrevioLeituraProporcional.diferencaLiquido)} a mais que o cálculo acima`,
          },
        ]
      : []),
    // Cenário alternativo da aposentadoria, na mesma disciplina do F40 e do
    // F58: `neutro` porque está **fora da soma** — a UI só desenha sinal em
    // crédito/débito, e é isso que impede a linha de ser lida como valor a
    // receber. Ela existe porque o outro cenário é frequente e o usuário não
    // tem como saber que a escolha do motivo é que o exclui.
    ...(params.motivoRescisao === 'aposentadoria' && params.saldoFGTS > 0
      ? [
          {
            descricao: 'Multa de 40% — só se o desligamento partir da empresa',
            valor: arredondar(params.saldoFGTS * 0.4),
            tipo: 'neutro' as const,
            formula: `${formatarBRL(params.saldoFGTS)} × 40% (OJ 361 do TST: devida na dispensa imotivada, sobre todo o contrato)`,
          },
        ]
      : []),
  ]

  /**
   * A aposentadoria é o único motivo em que o resultado depende de um fato que
   * o formulário não pergunta — de quem partiu o fim do contrato. Em vez de
   * escolher em silêncio, o cálculo assume a saída a pedido (o sentido usual
   * de "vou me aposentar") e diz o que assumiu.
   */
  const avisos =
    params.motivoRescisao === 'aposentadoria'
      ? [
          'A aposentadoria não extingue o contrato de trabalho (STF, ADI 1.721 e 1.770; OJ 361 da SDI-1 do TST). Este cálculo trata a saída como iniciativa do trabalhador: sem aviso prévio indenizado e sem multa de 40%.',
          'Se quem encerrou o contrato foi a empresa — antes ou depois da aposentadoria —, o caso é de demissão sem justa causa: escolha esse motivo para incluir o aviso prévio e a multa de 40% sobre todos os depósitos do contrato.',
          'O saque do FGTS é liberado pela aposentadoria (Lei 8.036/1990, art. 20, III) mesmo sem multa. Sacar o saldo e receber a multa de 40% são coisas diferentes.',
        ]
      : []

  return {
    sucesso: true,
    dados: {
      resultado: principal.totalLiquido,
      ...(avisos.length > 0 ? { avisos } : {}),
      detalhamento,
      conferencia: principal.conferencia,
      baseCalculo: `Rescisão por ${params.motivoRescisao} | ${anos} anos completos, ${mesesTrabalhados} meses de serviço`,
      fonteJuridica:
        'CLT arts. 146 e 477–487 | Lei 4.090/1962 | Lei 12.506/2011 | Lei 8.036/1990 art. 18 | Decreto 3.048/1999 art. 214 | Lei 8.134/1990 art. 16',
      dataReferencia,
      dados: {
        saldoSalario: principal.saldoSalario,
        avisoPrevio: principal.avisoPrevio,
        feriasVencidas: principal.feriasVencidas,
        feriasPeriodoFechado: principal.feriasPeriodoFechado,
        feriasProporcionais: principal.feriasProporcionais,
        decimoTerceiroProporcional: principal.decimoTerceiroProporcional,
        multaFGTS: principal.multaFGTS,
        totalBruto: principal.totalBruto,
        descontoINSS: principal.descontoINSS,
        descontoIRRF: principal.descontoIRRF,
        totalLiquido: principal.totalLiquido,
        diasAvisoPrevio: principal.diasAvisoPrevio,
        mesesTrabalhados: principal.mesesTrabalhados,
        avisoPrevioIndenizado: principal.avisoPrevioIndenizado,
        percentualMultaFGTS: principal.percentualMultaFGTS,
        avisoPrevioLeituraProporcional,
      },
    },
  }
}
