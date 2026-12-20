/**
 * Aposentadoria por idade do INSS: quando dá para pedir e quanto vale (F101; Paulo, 17/12/2026: "sim, faça a calculadora
 * de aposentadoria com o aviso").
 *
 * **A conta é a da regra por idade.** As quatro regras de transição por tempo de contribuição (pontos, idade mínima
 * progressiva, pedágio de 50% e de 100%) valem só para quem contribuía antes da reforma e ficam fora do resultado, com
 * aviso. Para duas delas, pontos (art. 15) e idade mínima progressiva (art. 16), o motor procura mês a mês se a pessoa
 * cumpre os requisitos **antes** da data da regra por idade e, se cumprir, o aviso dá o mês e o valor (a fórmula do
 * art. 26 é a mesma). Os pedágios dependem do tempo que faltava em 13/11/2019, que o formulário não pergunta.
 *
 * Base legal (lida no Planalto em 17/12/2026):
 *  - EC 103/2019, art. 18: quem se filiou até 13/11/2019 (publicação da emenda) se aposenta com 62 anos (mulher; 60 +
 *    6 meses por ano desde 2020, chegou a 62 em 2023) ou 65 (homem), e 15 anos de contribuição para os dois.
 *  - EC 103/2019, art. 19: quem se filiou depois, 62 (mulher) ou 65 (homem), com 15 (mulher) ou 20 anos (homem).
 *  - EC 103/2019, art. 26: média de 100% dos salários de contribuição desde julho de 1994, corrigidos (caput), limitada
 *    ao teto (§1º); o valor é 60% da média mais 2 pontos por ano de contribuição acima de 20 anos (§2º) ou, para as
 *    mulheres, acima de 15 (§5º).
 *  - EC 103/2019, art. 15 (pontos: idade + tempo, 86 mulher e 96 homem em 2019, +1 por ano até 100 e 105) e art. 16
 *    (idade mínima progressiva: 56 e 61 anos em 2019, +6 meses por ano até 62 e 65), ambos com 30 (mulher) ou 35 anos
 *    (homem) de contribuição. Tabelas de 2026 e 2027 conferidas na notícia do INSS de 26/11/2026.
 *  - Lei 8.213/1991, art. 25, II (carência de 180 contribuições) e art. 33 (nenhum benefício abaixo do mínimo nem acima
 *    do teto).
 */

import type {
  ErroValidacao,
  ItemDetalhamento,
  PassoConferencia,
  ResultadoOuErro,
} from '../types'
import { getTabelasDoDia } from '../tabelas'
import { arredondar, conta, formatarBRL, hojeISO, passo } from '../utils'

/** Data de publicação da EC 103/2019 (DOU de 13/11/2019): divide a regra de quem já contribuía da de quem entrou depois. */
export const DATA_REFORMA_PREVIDENCIA = '2019-11-13'

export type SexoAposentadoria = 'feminino' | 'masculino'

export interface AposentadoriaParams {
  sexo: SexoAposentadoria
  /** ISO (AAAA-MM-DD). */
  dataNascimento: string
  /** Tempo de contribuição até hoje: anos completos… */
  anosContribuicao: number
  /** …e meses além deles (0 a 11). */
  mesesContribuicao: number
  /** Média dos salários de contribuição desde julho de 1994, corrigidos (R$), como o Meu INSS mostra. */
  mediaSalarios: number
  /** Contribuía para o INSS antes de 13/11/2019. */
  contribuiaAntesReforma: 'sim' | 'nao'
  /** Vai continuar contribuindo até se aposentar. */
  continuaContribuindo: 'sim' | 'nao'
  /** Dia da conta (ISO). Padrão: hoje em Brasília. */
  dataReferencia?: string
}

export interface AposentadoriaResultado {
  temDireito: boolean
  /** Já cumpre idade e tempo na data da conta. */
  jaPodePedir: boolean
  /** Data em que cumpre idade e tempo (ISO), quando há direito. */
  dataAposentadoria: string | null
  idadeMinima: number
  tempoMinimoAnos: number
  /** Tempo de contribuição na data da aposentadoria (meses). */
  mesesNaAposentadoria: number
  /** Percentual da média (0,6 = 60%). */
  percentual: number
  mediaUsada: number
  valor: number
  /** Meses de contribuição que faltam, quando a pessoa não vai continuar contribuindo e não tem o tempo mínimo. */
  mesesFaltando: number
  /**
   * Primeiro mês, antes da data da regra por idade, em que a pessoa cumpre a regra de pontos ou a de idade mínima
   * progressiva (só para quem contribuía antes da reforma), com o valor naquela data. `null` quando não há.
   */
  transicao: TransicaoAposentadoria | null
}

export interface TransicaoAposentadoria {
  /** ISO: o primeiro dia do mês em que cumpre (a conta é por mês; o INSS conta em dias). */
  data: string
  regra: 'pontos' | 'idade progressiva'
  mesesContribuicao: number
  percentual: number
  valor: number
}

const ISO = /^\d{4}-\d{2}-\d{2}$/

function partes(iso: string): [number, number, number] {
  const [a = 0, m = 1, d = 1] = iso.split('-').map(Number)
  return [a, m, d]
}

function iso(a: number, m: number, d: number): string {
  return `${String(a).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

function diasNoMes(a: number, m: number): number {
  return new Date(Date.UTC(a, m, 0)).getUTCDate()
}

/** Soma meses a uma data; dia que não existe no mês de chegada vira o último dia dele (29/02 + 12 meses = 28/02). */
export function somarMeses(data: string, meses: number): string {
  const [a, m, d] = partes(data)
  const total = a * 12 + (m - 1) + meses
  const na = Math.floor(total / 12)
  const nm = (total % 12) + 1
  return iso(na, nm, Math.min(d, diasNoMes(na, nm)))
}

/** Meses completos entre duas datas (de ≤ ate). */
export function mesesEntre(de: string, ate: string): number {
  const [a1, m1, d1] = partes(de)
  const [a2, m2, d2] = partes(ate)
  let meses = (a2 - a1) * 12 + (m2 - m1)
  if (d2 < d1 && d2 < diasNoMes(a2, m2)) meses -= 1
  return Math.max(0, meses)
}

function dataBR(data: string): string {
  const [a, m, d] = data.split('-')
  return `${d}/${m}/${a}`
}

/** "20 anos e 3 meses", "1 ano", "5 meses". */
export function textoTempo(meses: number): string {
  const a = Math.floor(meses / 12)
  const m = meses % 12
  const pa = a === 1 ? '1 ano' : `${a} anos`
  const pm = m === 1 ? '1 mês' : `${m} meses`
  if (a === 0) return pm
  if (m === 0) return pa
  return `${pa} e ${pm}`
}

/** Percentual da média: 60% + 2 pontos por ano completo acima de 15 (mulher) ou 20 anos (homem). Sem teto no percentual. */
export function percentualAposentadoria(sexo: SexoAposentadoria, mesesContribuicao: number): number {
  const base = sexo === 'feminino' ? 15 : 20
  const anos = Math.floor(mesesContribuicao / 12)
  return arredondar(0.6 + 0.02 * Math.max(0, anos - base))
}

/** Pontos exigidos no ano (EC 103/2019, art. 15): 86/96 em 2019, +1 por ano, até 100 (mulher) e 105 (homem). */
export function pontosExigidos(sexo: SexoAposentadoria, ano: number): number {
  return sexo === 'feminino' ? Math.min(100, 86 + Math.max(0, ano - 2019)) : Math.min(105, 96 + Math.max(0, ano - 2019))
}

/** Idade mínima progressiva no ano, em anos (EC 103/2019, art. 16): 56/61 em 2019, +0,5 por ano, até 62 e 65. */
export function idadeProgressiva(sexo: SexoAposentadoria, ano: number): number {
  const passo = 0.5 * Math.max(0, ano - 2019)
  return sexo === 'feminino' ? Math.min(62, 56 + passo) : Math.min(65, 61 + passo)
}

/**
 * Procura, mês a mês de hoje até a data da regra por idade, o primeiro em que a pessoa cumpre a regra de pontos ou a de
 * idade mínima progressiva. Por mês, e não por dia como o INSS: o aviso fala em "mês", não em data exata.
 */
function procurarTransicao(
  sexo: SexoAposentadoria,
  dataNascimento: string,
  hoje: string,
  mesesHoje: number,
  continua: boolean,
  ate: string,
): { data: string; regra: 'pontos' | 'idade progressiva'; meses: number } | null {
  const tempoMinimo = (sexo === 'feminino' ? 30 : 35) * 12
  const [ah, mh] = partes(hoje)
  // Do mês atual em diante, sempre no dia 1º (o de hoje vale para o mês corrente).
  for (let k = 0; ; k++) {
    const data = k === 0 ? hoje : somarMeses(iso(ah, mh, 1), k)
    if (data >= ate) return null
    const meses = mesesHoje + (continua ? mesesEntre(hoje, data) : 0)
    if (meses < tempoMinimo) {
      if (!continua) return null
      continue
    }
    const idade = mesesEntre(dataNascimento, data)
    const ano = partes(data)[0]
    if (idade >= idadeProgressiva(sexo, ano) * 12) return { data, regra: 'idade progressiva', meses }
    if (idade + meses >= pontosExigidos(sexo, ano) * 12) return { data, regra: 'pontos', meses }
  }
}

export function calcularAposentadoria(params: AposentadoriaParams): ResultadoOuErro<AposentadoriaResultado> {
  const hoje = params.dataReferencia ?? hojeISO()
  const erros: ErroValidacao[] = []
  if (params.sexo !== 'feminino' && params.sexo !== 'masculino') {
    erros.push({ campo: 'sexo', mensagem: 'Escolha o sexo' })
  }
  const nascOk = typeof params.dataNascimento === 'string' && ISO.test(params.dataNascimento)
  if (!nascOk) {
    erros.push({ campo: 'dataNascimento', mensagem: 'Informe a data de nascimento' })
  } else if (params.dataNascimento >= hoje) {
    erros.push({ campo: 'dataNascimento', mensagem: 'A data de nascimento precisa ser anterior a hoje' })
  }
  const anos = params.anosContribuicao
  const mesesExtra = params.mesesContribuicao
  if (!Number.isInteger(anos) || anos < 0 || anos > 60) {
    erros.push({ campo: 'anosContribuicao', mensagem: 'Informe de 0 a 60 anos' })
  }
  if (!Number.isInteger(mesesExtra) || mesesExtra < 0 || mesesExtra > 11) {
    erros.push({ campo: 'mesesContribuicao', mensagem: 'Informe de 0 a 11 meses' })
  }
  if (!Number.isFinite(params.mediaSalarios) || params.mediaSalarios <= 0) {
    erros.push({ campo: 'mediaSalarios', mensagem: 'Informe a média dos salários' })
  }
  if (params.contribuiaAntesReforma !== 'sim' && params.contribuiaAntesReforma !== 'nao') {
    erros.push({ campo: 'contribuiaAntesReforma', mensagem: 'Responda se contribuía antes de 13/11/2019' })
  }
  if (params.continuaContribuindo !== 'sim' && params.continuaContribuindo !== 'nao') {
    erros.push({ campo: 'continuaContribuindo', mensagem: 'Responda se vai continuar contribuindo' })
  }
  if (erros.length > 0) return { sucesso: false, erros }

  const mesesHoje = anos * 12 + mesesExtra
  const idadeHojeMeses = mesesEntre(params.dataNascimento, hoje)
  // Trabalho só a partir dos 14 anos (aprendiz, Constituição art. 7º, XXXIII): tempo maior que a idade − 14 é erro de digitação.
  if (mesesHoje > Math.max(0, idadeHojeMeses - 14 * 12)) {
    erros.push({
      campo: 'anosContribuicao',
      mensagem: `Tempo de contribuição maior que o possível para a idade (${textoTempo(idadeHojeMeses)})`,
    })
  }
  const antes = params.contribuiaAntesReforma === 'sim'
  if (!antes && mesesHoje > mesesEntre(DATA_REFORMA_PREVIDENCIA, hoje)) {
    erros.push({
      campo: 'contribuiaAntesReforma',
      mensagem: 'Com esse tempo, a contribuição começou antes de 13/11/2019: marque "Sim"',
    })
  }
  if (erros.length > 0) return { sucesso: false, erros }

  const { sexo } = params
  const mulher = sexo === 'feminino'
  const idadeMinima = mulher ? 62 : 65
  // Art. 18 (filiado até 13/11/2019): 15 anos para os dois. Art. 19 (depois): 15 para a mulher, 20 para o homem.
  const tempoMinimoAnos = mulher || antes ? 15 : 20
  const tempoMinimoMeses = tempoMinimoAnos * 12
  const continua = params.continuaContribuindo === 'sim'

  const dataIdade = somarMeses(params.dataNascimento, idadeMinima * 12)
  const faltamMeses = Math.max(0, tempoMinimoMeses - mesesHoje)
  const temDireito = continua || faltamMeses === 0
  const dataTempo = somarMeses(hoje, faltamMeses)
  const dataAposentadoria = temDireito ? [hoje, dataIdade, dataTempo].reduce((a, b) => (b > a ? b : a)) : null
  const jaPodePedir = dataAposentadoria === hoje
  const mesesNaAposentadoria =
    dataAposentadoria && continua ? mesesHoje + mesesEntre(hoje, dataAposentadoria) : mesesHoje

  const tabelas = getTabelasDoDia(hoje)
  // O teto do INSS é o fim da última faixa da tabela de contribuição.
  const teto = tabelas.inss[tabelas.inss.length - 1]?.ate ?? Number.POSITIVE_INFINITY
  const salarioMinimo = tabelas.salarioMinimo
  const mediaUsada = arredondar(Math.min(params.mediaSalarios, teto))
  const percentual = percentualAposentadoria(sexo, mesesNaAposentadoria)
  const bruto = arredondar(mediaUsada * percentual)
  const valorDaMedia = (p: number) => Math.min(teto, Math.max(salarioMinimo, arredondar(mediaUsada * p)))
  const valor = valorDaMedia(percentual)

  // Regras de transição de pontos e de idade progressiva: só para quem contribuía antes da reforma, e só se cumprir
  // antes da data da regra por idade (sem direito pela idade, a busca vai até a data da idade mínima).
  const achada = antes
    ? procurarTransicao(sexo, params.dataNascimento, hoje, mesesHoje, continua, dataAposentadoria ?? dataIdade)
    : null
  const transicao: TransicaoAposentadoria | null = achada
    ? (() => {
        const p = percentualAposentadoria(sexo, achada.meses)
        return { data: achada.data, regra: achada.regra, mesesContribuicao: achada.meses, percentual: p, valor: valorDaMedia(p) }
      })()
    : null

  const regra = antes ? 'EC 103/2019, art. 18 (quem já contribuía antes da reforma)' : 'EC 103/2019, art. 19 (quem começou depois da reforma)'
  const anosAcima = Math.max(0, Math.floor(mesesNaAposentadoria / 12) - (mulher ? 15 : 20))
  const idadeNaData = dataAposentadoria ? Math.floor(mesesEntre(params.dataNascimento, dataAposentadoria) / 12) : null

  const detalhamento: ItemDetalhamento[] = [
    { descricao: 'Regra', valor: 0, tipo: 'neutro', valorTexto: `Aposentadoria por idade, ${regra}` },
    {
      descricao: `Idade mínima: ${idadeMinima} anos`,
      valor: 0,
      tipo: 'neutro',
      valorTexto: dataIdade <= hoje ? `cumprida (desde ${dataBR(dataIdade)})` : `completa em ${dataBR(dataIdade)}`,
    },
    {
      descricao: `Tempo mínimo: ${tempoMinimoAnos} anos de contribuição`,
      valor: 0,
      tipo: 'neutro',
      valorTexto:
        faltamMeses === 0
          ? `cumprido (hoje: ${textoTempo(mesesHoje)})`
          : continua
            ? `faltam ${textoTempo(faltamMeses)} (completa em ${dataBR(dataTempo)})`
            : `faltam ${textoTempo(faltamMeses)}`,
    },
    {
      descricao: temDireito ? 'Tempo de contribuição na aposentadoria' : 'Tempo de contribuição hoje',
      valor: 0,
      tipo: 'neutro',
      valorTexto: textoTempo(mesesNaAposentadoria),
    },
    {
      descricao: mediaUsada < params.mediaSalarios ? 'Média dos salários (limitada ao teto do INSS)' : 'Média dos salários',
      valor: mediaUsada,
      tipo: 'neutro',
    },
    {
      descricao: 'Percentual da média',
      valor: 0,
      tipo: 'neutro',
      valorTexto: `${Math.round(percentual * 100)}%`,
      formula: `60% + 2% × ${anosAcima} ${anosAcima === 1 ? 'ano' : 'anos'} acima de ${mulher ? 15 : 20}`,
    },
    {
      descricao: temDireito ? 'Valor da aposentadoria' : 'Valor, se cumprisse o tempo mínimo',
      valor: temDireito ? valor : 0,
      tipo: temDireito ? 'credito' : 'neutro',
      formula:
        valor === salarioMinimo && bruto < salarioMinimo
          ? `${formatarBRL(bruto)} sobe para o salário mínimo (${formatarBRL(salarioMinimo)})`
          : `${formatarBRL(mediaUsada)} × ${Math.round(percentual * 100)}%${valor < bruto ? `, limitado ao teto de ${formatarBRL(teto)}` : ''}`,
      ...(temDireito ? {} : { valorTexto: `${formatarBRL(valor)} com o tempo mínimo` }),
    },
  ]
  if (dataAposentadoria) {
    detalhamento.push({
      descricao: 'Pode pedir a partir de',
      valor: 0,
      tipo: 'neutro',
      valorTexto: jaPodePedir ? 'hoje: já cumpre idade e tempo' : `${dataBR(dataAposentadoria)}, aos ${idadeNaData} anos`,
    })
  }

  const avisos: string[] = []
  if (!temDireito) {
    avisos.push(
      `Sem contribuir mais, não há aposentadoria por idade: faltam ${textoTempo(faltamMeses)} para os ${tempoMinimoAnos} anos de contribuição. Contribuindo, a data e o valor aparecem marcando "Sim" em "Vai continuar contribuindo?".`,
    )
  }
  if (transicao) {
    const mesAno = dataBR(transicao.data).slice(3)
    const quando = transicao.data === hoje ? 'já hoje' : `por volta de ${mesAno}`
    const regraTexto =
      transicao.regra === 'pontos'
        ? `de pontos (idade + tempo de contribuição: ${pontosExigidos(sexo, partes(transicao.data)[0])} pontos naquele ano)`
        : `de idade mínima progressiva (${textoTempo(Math.round(idadeProgressiva(sexo, partes(transicao.data)[0]) * 12))} naquele ano)`
    avisos.push(
      `Atenção: pela regra de transição ${regraTexto}, com ${mulher ? 30 : 35} anos de contribuição, você cumpre os requisitos ${quando}, antes da regra por idade. Nessa data, com ${textoTempo(transicao.mesesContribuicao)} de contribuição, o valor seria de cerca de ${formatarBRL(transicao.valor)} (${Math.round(transicao.percentual * 100)}% da média). O INSS conta em dias: confira no Meu INSS, em "Simular aposentadoria".`,
    )
  } else if (antes) {
    avisos.push(
      'Quem contribuía antes de 13/11/2019 também tem quatro regras de transição por tempo de contribuição (pontos, idade mínima progressiva, pedágio de 50% e de 100%). Esta conta faz só a regra por idade; o Meu INSS simula todas.',
    )
  }
  if (mediaUsada < params.mediaSalarios) {
    avisos.push(`A média passa do teto do INSS: a conta usa ${formatarBRL(teto)}, o máximo que entra na média.`)
  }
  avisos.push(
    'Os valores estão em dinheiro de hoje: a média, o mínimo e o teto são os de agora, e sobem com os reajustes até a data da aposentadoria.',
    'Professores, atividade especial (insalubre), pessoa com deficiência e trabalhador rural têm regras próprias, que esta conta não faz.',
  )

  const percentualTexto = Math.round(percentual * 100)
  const anosBase = mulher ? 15 : 20
  const conferencia: PassoConferencia[] = [
    anosAcima > 0
      ? passo(
          'Percentual da média',
          `São 60% mais 2% por ano completo acima de ${anosBase} (aqui, ${anosAcima}): ${percentualTexto}%.`,
          conta(anosAcima, '×', 2, '+', 60),
        )
      : passo(
          'Percentual da média',
          `São 60%. Cada ano completo acima de ${anosBase} somaria mais 2%, e aqui não há nenhum.`,
        ),
    passo(
      temDireito ? 'Valor da aposentadoria' : 'Valor, se cumprisse o tempo mínimo',
      `${mediaUsada < params.mediaSalarios ? `A média passa do teto do INSS, então entra o teto, ${formatarBRL(teto)}. Multiplique pelo percentual` : 'A média dos salários vezes o percentual'}: ${formatarBRL(bruto)}.`,
      conta(mediaUsada, '×', percentual),
    ),
    ...(bruto < salarioMinimo
      ? [
          passo(
            'Piso',
            `A aposentadoria nunca fica abaixo do salário mínimo. Vale ${formatarBRL(salarioMinimo)}.`,
          ),
        ]
      : []),
    ...(bruto > teto
      ? [passo('Teto', `A aposentadoria não passa do teto do INSS. Vale ${formatarBRL(teto)}.`)]
      : []),
  ]

  return {
    sucesso: true,
    dados: {
      resultado: temDireito ? valor : 0,
      rotuloResultado: !temDireito
        ? 'Sem aposentadoria por idade sem contribuir mais'
        : jaPodePedir
          ? 'Aposentadoria por idade estimada: você já pode pedir'
          : `Aposentadoria por idade estimada, a partir de ${dataBR(dataAposentadoria!)}`,
      ...(temDireito ? {} : { resultadoTexto: `Faltam ${textoTempo(faltamMeses)}` }),
      avisos,
      detalhamento,
      conferencia,
      baseCalculo: `${Math.round(percentual * 100)}% da média dos salários de contribuição (60% + 2% por ano acima de ${mulher ? 15 : 20} anos), entre o salário mínimo e o teto do INSS`,
      fonteJuridica: 'EC 103/2019, arts. 18, 19 e 26 | Lei 8.213/1991, arts. 25 e 33',
      dataReferencia: tabelas.vigenciaInicio,
      dados: {
        temDireito,
        jaPodePedir,
        dataAposentadoria,
        idadeMinima,
        tempoMinimoAnos,
        mesesNaAposentadoria,
        percentual,
        mediaUsada,
        valor: temDireito ? valor : 0,
        mesesFaltando: temDireito ? 0 : faltamMeses,
        transicao,
      },
    },
  }
}
