import { encodeShareData } from '../../src/lib/shareLink'

/**
 * Valores válidos por calculadora, no formato que viaja no `?d=` — os valores
 * do formulário **depois** do parse do Zod (moeda em reais, não em centavos;
 * datas em ISO; enums como string).
 *
 * Montar o link direto, em vez de preencher o formulário e clicar em
 * compartilhar, é de propósito: o alvo do teste é a abertura, não o
 * preenchimento (que o `share-link.spec.ts` já cobre). Preencher 20
 * formulários por rótulo tornaria a suíte lenta e refém de mudanças de label.
 */
export const ENTRADAS: Record<string, Record<string, unknown>> = {
  'rescisao-trabalhista': {
    salarioBruto: 3000,
    dataAdmissao: '2020-03-10',
    dataRescisao: '2026-08-31',
    motivoRescisao: 'sem_justa_causa',
    saldoFGTS: 15000,
    numeroDependentesIRRF: 0,
    feriasVencidas: 0,
  },
  ferias: {
    salarioBruto: 3000,
    diasFaltas: 0,
    diasAbono: 0,
    numeroDependentes: 0,
    emAtraso: 'nao',
  },
  'ferias-e-decimo-terceiro': {
    salarioBruto: 3000,
    mesAdmissao: 0,
    diasFaltas: 0,
    diasAbono: 0,
    numeroDependentes: 0,
    adiantarPrimeiraParcela: 'nao',
  },
  'decimo-terceiro': {
    salarioBruto: 3000,
    mesAdmissao: 0,
    parcela: 'total',
    numeroDependentesIRRF: 0,
  },
  'hora-extra': {
    salarioBruto: 3000,
    jornadaMensalHoras: '44h',
    quantidadeHoras: 10,
    quantidadeMinutos: 0,
    tipoHora: 'util',
    adicional: 'legal',
    adicionalPersonalizado: 50,
    horaNoturnaReduzida: 'nao',
    calcularDsr: 'nao',
    diasUteis: 25,
    diasDescanso: 5,
  },
  fgts: { salarioBruto: 3000, mesesTrabalhados: 12, saldoAtual: 5000, modalidade: 'rescisao' },
  'seguro-desemprego': {
    salario1: 3000,
    salario2: 0,
    salario3: 0,
    mesesTrabalhados: 24,
    solicitacao: '1',
  },
  'abono-salarial': {
    mesesTrabalhados: 12,
    mediaMensal: 2000,
    pisCincoAnos: 'sim',
    mesNascimento: '1',
  },
  aposentadoria: {
    sexo: 'feminino',
    dataNascimento: '1964-05-10',
    anosContribuicao: 20,
    mesesContribuicao: 0,
    mediaSalarios: 2500,
    contribuiaAntesReforma: 'sim',
    continuaContribuindo: 'nao',
  },
  'salario-liquido': {
    salarioBruto: 3000,
    numeroDependentesIRRF: 0,
    outrasDeducoes: [],
    outrosDescontos: [],
    adicionais: [],
    temValeTransporte: 'nao',
  },
  inss: { salarioBruto: 3000, categoria: 'empregado' },
  irrf: {
    origemRendimento: 'salario',
    salarioBruto: 5000,
    numeroDependentes: 0,
    pensaoAlimenticia: 0,
    iptu: 0,
    condominio: 0,
    taxaAdministracao: 0,
    outrasDeducoes: [],
  },
  irpf: {
    rendimentosTributaveis: 80000,
    irrfRetidoFonte: 5000,
    numeroDependentes: 0,
    despesasMedicas: 0,
    despesasEducacao: 0,
    contribuicaoINSS: 0,
    pensaoAlimenticia: 0,
    contribuicaoPrevidenciaPrivada: 0,
  },
  'das-mei': { atividadePrincipal: 'servico', faturamentoAnual: 60000 },
  'juros-compostos': {
    principal: 1000,
    taxa: 1,
    periodoTaxa: 'mensal',
    prazoMeses: 12,
    aporteMensal: 100,
  },
  porcentagem: { tipo: 'valor_de_percent', valorA: 10, valorB: 200 },
  emprestimo: {
    valorFinanciado: 10000,
    taxaMensalJuros: 0.02,
    prazoMeses: 24,
    sistema: 'price',
    taxaSeguroMensal: 0,
  },
  financiamento: {
    valorFinanciado: 200000,
    taxaMensalJuros: 0.009,
    prazoMeses: 240,
    sistema: 'price',
    taxaSeguroMensal: 0,
  },
  // F84: taxas em porcentagem (o formato antigo, em decimal, está em taxas-percentual.spec.ts).
  cdb: { valorInicial: 10000, tipo: 'cdi', percentualCDI: 110, prazoMeses: 24 },
  poupanca: { valorInicial: 1000, prazoMeses: 12, aporteMensal: 100, selic: 13.25 },
  'tesouro-direto': { valorInicial: 5000, tipo: 'selic', prazoMeses: 24 },
  'tesouro-reserva': { valorInicial: 1000, prazo: 12, unidade: 'meses' },
  imc: { peso: 70, altura: 1.75 },
  calorias: {
    peso: 70,
    // Em centímetros — o IMC acima usa metros. As duas calculadoras de saúde
    // divergem na unidade de altura, e o core das calorias rejeita fora de
    // 100–250, então 1.75 aqui produziria erro de validação em vez de
    // resultado (foi o que este teste pegou ao ser escrito).
    altura: 175,
    idade: 30,
    sexo: 'masculino',
    nivelAtividade: 'moderado',
    objetivo: 'manutencao',
  },
  'margem-lucro': {
    custoTotal: 100,
    modo: 'preco',
    precoVenda: 150,
    markupPercent: 0,
    margemDesejadaPercent: 0,
  },
  // F68 — datas em ISO, como o `DateField` guarda. `dias`/`meses`/`anos` ficam
  // em 0 porque o modo `diferenca` não os usa; trocar o modo para `somar` com
  // todos zerados seria erro de validação, não resultado.
  datas: {
    modo: 'diferenca',
    dataInicial: '2026-01-01',
    dataFinal: '2026-09-23',
    dias: 0,
    meses: 0,
    anos: 0,
    apenasDiasUteis: 'nao',
    incluirDataInicial: 'nao',
  },
  // F73
  horas: {
    modo: 'somar',
    conta: '8h30 + 7h45 - 1h15',
    horaInicial: '',
    horaFinal: '',
    intervaloMinutos: 0,
    valor: '',
  },
}

export function linkDeCalculoPronto(slug: string): string {
  const entrada = ENTRADAS[slug]
  if (!entrada) throw new Error(`Sem entrada de teste para "${slug}" — ver ENTRADAS`)
  return `/calculadora/${slug}?d=${encodeShareData(entrada)}`
}
