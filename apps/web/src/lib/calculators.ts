/**
 * Registry canônico das calculadoras (20 do MVP, a de férias + 13º do F69 e a
 * de datas do F68 — a primeira fora do eixo trabalhista/fiscal).
 * Drive de Navigation, Footer, CalculatorTypes, RelatedCalculators, sitemap e schemas JSON-LD.
 */

import { IDENTIDADE_CATEGORIA } from './identidadeVisual'
import type { CategoriaCalc, IconeCalculadora } from './identidadeVisual'

// `CategoriaCalc` e `IconeCalculadora` moraram aqui até o F41; hoje são
// definidos em `identidadeVisual.ts` (junto das cores e labels de cada
// categoria) e re-exportados daqui para não quebrar os imports existentes.
export type { CategoriaCalc, IconeCalculadora }

export type ResultadoFormato = 'currency' | 'percent' | 'number' | 'integer' | 'kcal'

export interface CalculadoraRegistro {
  slug: string
  /** Nome curto exibido no header da calculadora e em listagens */
  titulo: string
  /** Variação completa "Calculadora de X Online e Gratuita" — usada em SEO */
  tituloLongo: string
  descricaoCurta: string
  descricao: string
  categoria: CategoriaCalc
  icone: IconeCalculadora
  fonteJuridica: string
  /** Data ISO de última atualização das tabelas legislativas */
  dataAtualizacao: string
  palavrasChave: string[]
  /**
   * Vocabulário alternativo com que o usuário busca a mesma calculadora
   * ("simulador"/"simulação" nas financeiras, "acerto trabalhista"/"pedido
   * de demissão" na rescisão). Entra no `keywords` da página e serve de
   * referência editorial: o mesmo vocabulário precisa aparecer no MDX e na
   * FAQ, que é onde o Google efetivamente lê (o `keywords` sozinho não
   * ranqueia nada desde 2009).
   *
   * Origem: export do GSC de 2026-08-20 cruzado com o Semrush. O cluster
   * "simulador/simulação" somava 180 impressões em 97 queries com posição
   * média 83, e `simulação tesouro direto` tem 2.9K buscas/mês — sem que a
   * palavra aparecesse em um único title, H1, MDX ou FAQ do site.
   * Ver diário 2026-08-20 no `MEMORY.md`.
   */
  sinonimos?: string[]
  /**
   * Declara que a página publica uma tabela legislativa, e alimenta o JSON-LD
   * `Dataset` (F55). Só faz sentido em calculadora cujo conteúdo editorial
   * traz a tabela em si (faixas do IRRF, do INSS, valores do DAS) — não em
   * calculadora que só aplica uma fórmula.
   */
  dataset?: {
    nome: string
    descricao: string
    /** Início da vigência legal da tabela (ISO). */
    vigenciaInicio: string
    /** O que a tabela mede — vira `variableMeasured`. */
    variaveis: string[]
  }
  relacionadas: string[]
  /** Aparece no bloco "Mais buscadas" da home */
  featured?: boolean
  /**
   * Cálculo que não depende de tabela/legislação anual (matemática pura:
   * porcentagem, margem de lucro). O ano sai do title — "2026" só faz
   * sentido onde o resultado muda de um ano para o outro, e nas SERPs
   * dessas queries nenhum concorrente relevante usa ano.
   * Ver diário 2026-08-09 no `MEMORY.md`.
   */
  atemporal?: boolean
  /**
   * Ano do título quando não é o corrente (F100): o abono salarial pago em 2027 é buscado como
   * "abono 2027" desde a divulgação do calendário, em dezembro de 2026. Sem o campo, o título
   * leva o ano das tabelas vigentes (`buildCalculatorTitle`).
   */
  anoTitulo?: number
  /** Formato do valor principal exibido no resultado */
  formatoResultado?: ResultadoFormato
  /** Slot AdSense específico — fallback para variáveis de ambiente */
  adSlotTop?: string
  adSlotMid?: string
  adSlotBottom?: string
}

/**
 * Label + descrição de cada categoria. Derivado de `IDENTIDADE_CATEGORIA`
 * (F41) — antes era uma tabela literal aqui, mantida em paralelo com as cores
 * em outros dois arquivos.
 */
export const CATEGORIAS: Record<CategoriaCalc, { label: string; descricao: string }> =
  Object.fromEntries(
    Object.entries(IDENTIDADE_CATEGORIA).map(([categoria, { label, descricao }]) => [
      categoria,
      { label, descricao },
    ]),
  ) as Record<CategoriaCalc, { label: string; descricao: string }>

/**
 * Labels curtos usados em chips/badges. Eram uma segunda tabela literal,
 * idêntica aos `label` de `CATEGORIAS` nas 6 categorias — agora é um alias.
 */
export const CATEGORIAS_LABEL: Record<CategoriaCalc, string> = Object.fromEntries(
  Object.entries(IDENTIDADE_CATEGORIA).map(([categoria, { label }]) => [categoria, label]),
) as Record<CategoriaCalc, string>

export const calculatorRegistry: CalculadoraRegistro[] = [
  // Trabalhistas
  {
    slug: 'rescisao-trabalhista',
    titulo: 'Rescisão Trabalhista',
    tituloLongo: 'Calculadora de Rescisão Trabalhista',
    descricaoCurta: 'Acerto de demissão: saldo, aviso e FGTS.',
    descricao:
      'Calcule o acerto trabalhista de qualquer demissão: sem justa causa, pedido de demissão, acordo mútuo, rescisão indireta ou justa causa. Verbas rescisórias completas pela CLT 2026.',
    categoria: 'trabalhista',
    icone: 'rescisao',
    fonteJuridica:
      'CLT arts. 146 e 477–487 | Lei 4.090/1962 | Lei 12.506/2011 | Lei 8.036/1990 | Decreto 3.048/1999 | Lei 8.134/1990',
    dataAtualizacao: '2026-12-19',
    palavrasChave: [
      'rescisão trabalhista',
      'calcular rescisão',
      'verbas rescisórias',
      'aviso prévio',
    ],
    sinonimos: [
      'calcular demissão',
      'acerto trabalhista',
      'cálculo de pedido de demissão',
      'rescisão por comum acordo',
      'cálculo de desligamento',
      'direitos trabalhistas na saída da empresa',
    ],
    // `datas` entra aqui porque a dúvida vizinha real da rescisão é a contagem
    // do aviso prévio — e porque a página nova do F68 nasce sem link nenhum,
    // que num site de AS 2 é o mesmo que nascer invisível (escultura de link
    // interno do F43).
    // `seguro-desemprego` (F99): é a pergunta seguinte de quem acabou de ser
    // demitido.
    relacionadas: [
      'ferias',
      'ferias-e-decimo-terceiro',
      'fgts',
      'seguro-desemprego',
      'decimo-terceiro',
      'hora-extra',
      'datas',
    ],
    featured: true,
  },
  {
    slug: 'ferias',
    titulo: 'Férias',
    // "Online" no título pelo F76, o mesmo molde do F67 (hora extra), que foi a
    // primeira feature de vocabulário com efeito medido: no BWT de 04/10, hora
    // extra virou 37% das citações de IA do Bing em 8 dias. Férias ficou
    // parada no mesmo período, com share baixo nas formas curtas.
    tituloLongo: 'Calculadora de Férias Online',
    // O F65 tirou daqui a promessa de "descontos de INSS e IRRF", que
    // `calcularFerias` não cumpria; o F66 fez a função cumprir, e a promessa
    // voltou — agora com o líquido sendo o headline do resultado.
    descricaoCurta: 'Férias + 1/3 líquidas, com INSS e IRRF.',
    descricao:
      'Calculadora de férias online e grátis: calcule quanto você recebe de férias, com 1/3 constitucional, venda de dias e descontos de INSS e IRRF pelas tabelas de 2026.',
    categoria: 'trabalhista',
    icone: 'ferias',
    fonteJuridica: 'CLT arts. 129–153 | CF/88 art. 7º, XVII',
    dataAtualizacao: '2026-12-19',
    palavrasChave: [
      'calcular férias',
      'férias proporcional',
      'abono pecuniário',
      '1/3 constitucional',
    ],
    // F76 — o vocabulário saiu do BWT de 04/10 (08→30/09). Na IA do Bing, as
    // formas curtas têm o menor share do site: `calcular ferias` 3,98% e
    // `cálculo de férias` 3,75%, contra 21-25% das formas com "online". Na
    // busca, `calculadora de férias 2026` 40 impressões @ 8,6 e `calcular
    // férias online 2026` @ 7,5. A pergunta de férias de 10 dias é a maior em
    // linguagem natural do relatório (28 impressões @ 6,75, zero clique).
    sinonimos: [
      'calcular férias 2026',
      'cálculo de férias 2026',
      'quanto vou receber de férias',
      'calcular férias online',
      'cálculo de férias online',
      'calculadora de férias 2026',
      'cálculo de férias',
      'férias de 10 dias',
    ],
    relacionadas: [
      'decimo-terceiro',
      'ferias-e-decimo-terceiro',
      'fgts',
      'hora-extra',
      'rescisao-trabalhista',
      'datas',
    ],
  },
  {
    slug: 'decimo-terceiro',
    titulo: '13º Salário',
    tituloLongo: 'Calculadora de Décimo Terceiro Salário (13º)',
    descricaoCurta: '1ª e 2ª parcelas com descontos.',
    descricao:
      'Calcule o décimo terceiro salário (13º) proporcional com 1ª e 2ª parcelas e descontos de INSS e IRRF. Tabelas 2026.',
    categoria: 'trabalhista',
    icone: 'decimoTerceiro',
    fonteJuridica: 'Lei 4.090/1962 | Lei 4.749/1965',
    dataAtualizacao: '2026-12-19',
    palavrasChave: [
      'décimo terceiro salário',
      'calculadora décimo terceiro',
      'calcular décimo terceiro',
      '13º salário',
      'calcular 13 salario',
      'gratificação natalina',
    ],
    // F67 — o vocabulário curto, que é onde o site está mais perto: o Semrush
    // de 21/09 põe `calcular meu decimo` em 52 (110/mês, KD 24) e `calculo
    // décimo` em 57 (480/mês, KD 20), contra 85-95 da cabeça do cluster. O
    // padrão que se repete nas três medições é a forma sem "terceiro".
    sinonimos: [
      'calcular meu décimo',
      'cálculo décimo',
      'calcular décimo online',
      'simulador de décimo terceiro',
      'calculadora de 13 proporcional',
    ],
    relacionadas: [
      'salario-liquido',
      'inss',
      'irrf',
      'ferias',
      'ferias-e-decimo-terceiro',
      'rescisao-trabalhista',
      'fgts',
      // `hora-extra` fecha o cluster e sustenta a escultura de link do F43:
      // ela precisa receber mais links internos que `juros-compostos`.
      'hora-extra',
    ],
  },
  {
    // F69 — a intenção combinada. O Semrush de 21/09 mostrou o concorrente
    // `calculaonline` em **posição 1-3** numa família de ~18 keywords de KD
    // 11-24 com esta página, o menor KD medido em qualquer análise do projeto:
    // `calcular decimo terceiro e ferias` (390/mês, KD 15, pos. 1),
    // `calculo de 13 e ferias` (110, KD 13, pos. 1), `calculadora de 13 e
    // ferias` (90, KD 11, pos. 1). Nenhuma calculadora de item único atende a
    // pergunta "vou tirar férias e receber o 13º, quanto dá no total".
    slug: 'ferias-e-decimo-terceiro',
    titulo: 'Férias + 13º',
    tituloLongo: 'Calculadora de Férias e 13º Salário',
    descricaoCurta: 'Férias e 13º na mesma conta, líquidos.',
    descricao:
      'Calcule férias e 13º salário juntos: recibo de férias líquido, as duas parcelas do 13º e o total que entra, com INSS e IRRF de 2026 calculados em separado.',
    categoria: 'trabalhista',
    icone: 'ferias',
    fonteJuridica: 'CLT arts. 129–145 | Lei 4.090/1962 | Lei 4.749/1965',
    dataAtualizacao: '2026-12-19',
    palavrasChave: [
      'férias e 13º salário',
      'calcular férias e décimo terceiro',
      'férias mais 13º',
      '13º proporcional e férias',
    ],
    sinonimos: [
      'calcular décimo terceiro e férias',
      'cálculo de 13 e férias',
      'calculadora de 13 e férias',
      'calculadora de décimo e férias',
      'como calcular décimo terceiro e férias',
      'férias e 13º salário como calcular',
      'cálculo de férias e décimo terceiro',
    ],
    relacionadas: ['ferias', 'decimo-terceiro', 'salario-liquido', 'rescisao-trabalhista'],
  },
  {
    slug: 'hora-extra',
    titulo: 'Hora Extra',
    // "Online" entra no título pelo F67: o par de keywords em que o site está
    // mais perto da página 1 do Google é `calculo hora extra online` (390/mês,
    // KD 18, pos. 54) e `calcular hora extra online` (720/mês, KD 25, pos. 58),
    // e o `buildCalculatorTitle` corta o "sem Cadastro" sozinho se não couber.
    tituloLongo: 'Calculadora de Hora Extra Online',
    descricaoCurta: 'Horas extras de 50%, 100% e noturnas.',
    descricao:
      'Calculadora de hora extra online e grátis: calcule horas extras com adicional de 50% (dia útil), 100% (domingo e feriado), hora noturna reduzida e DSR. Tabelas da CLT 2026.',
    categoria: 'trabalhista',
    icone: 'horaExtra',
    fonteJuridica: 'CLT art. 59 | CF/88 art. 7º, XVI',
    dataAtualizacao: '2026-12-19',
    palavrasChave: ['hora extra', 'calcular hora extra', 'adicional hora extra'],
    // F67 — a cauda média onde o AS 2 alcança. O `calculadora.com.br`, com
    // AS 14, está em **pos. 5** em `calcular hora extra online` e 10 em
    // `calculador hora extra`; é a única página trabalhista que rankeia para
    // ele. O resto do vocabulário saiu do GSC (`calculadora de horas extras`,
    // `calculadora hora extra noturna`, `calculo exato horas extras`).
    sinonimos: [
      'calcular hora extra online',
      'cálculo de hora extra online',
      'calculador de hora extra',
      'calculadora de horas extras',
      'cálculo exato de horas extras',
      'calculadora de hora extra noturna',
      'simulador de hora extra',
    ],
    relacionadas: [
      'salario-liquido',
      'decimo-terceiro',
      'ferias-e-decimo-terceiro',
      'fgts',
      'ferias',
      'rescisao-trabalhista',
      'horas',
      'datas',
    ],
  },
  {
    slug: 'fgts',
    titulo: 'FGTS',
    tituloLongo: 'Calculadora de FGTS',
    descricaoCurta: 'Depósito, saldo, multa e saque-aniversário.',
    // F77: tinha 89 caracteres (meta description curta no BWT de 04/10).
    descricao:
      'Calculadora de FGTS grátis: calcule o depósito mensal de 8%, o saldo projetado, a multa rescisória de 40% (ou 20% no acordo) e o valor do saque-aniversário.',
    categoria: 'trabalhista',
    icone: 'fgts',
    fonteJuridica: 'Lei 8.036/1990 | Lei 13.932/2019',
    dataAtualizacao: '2026-12-19',
    palavrasChave: ['FGTS', 'multa FGTS', 'saque aniversário FGTS', 'calcular FGTS'],
    relacionadas: [
      'rescisao-trabalhista',
      'seguro-desemprego',
      'hora-extra',
      'ferias',
      'decimo-terceiro',
    ],
  },
  {
    // F99 (Raio-X de 17/12/2026, proposta 1): a pergunta seguinte à rescisão.
    // Tabela de 2026 do MTE (vigência a partir de 11/01/2026); a de 2027 sai
    // em janeiro, pelo INPC, e entra em `TABELAS_SEGURO_DESEMPREGO` (core).
    slug: 'seguro-desemprego',
    titulo: 'Seguro-Desemprego',
    tituloLongo: 'Calculadora de Seguro-Desemprego',
    descricaoCurta: 'Quantas parcelas e quanto vale cada uma.',
    descricao:
      'Calculadora de seguro-desemprego 2026: veja quantas parcelas você recebe (3, 4 ou 5) e o valor de cada uma pela média dos últimos salários, com a tabela oficial do MTE.',
    categoria: 'trabalhista',
    icone: 'seguroDesemprego',
    fonteJuridica: 'Lei 7.998/1990, arts. 3º a 5º | Resolução CODEFAT 957/2022',
    dataAtualizacao: '2026-12-19',
    palavrasChave: [
      'seguro-desemprego',
      'calcular seguro-desemprego',
      'valor do seguro-desemprego',
      'parcelas do seguro-desemprego',
    ],
    sinonimos: [
      'calculadora seguro desemprego',
      'simulador de seguro-desemprego',
      'quantas parcelas do seguro-desemprego',
      'tabela do seguro-desemprego 2026',
    ],
    relacionadas: [
      'rescisao-trabalhista',
      'fgts',
      'abono-salarial',
      'ferias-e-decimo-terceiro',
      'salario-liquido',
    ],
  },
  {
    // F100 (Raio-X de 17/12/2026, proposta 2): abono pago em 2027, ano-base 2025. Publicado antes
    // do decreto do mínimo de 2027, com o de 2026 e aviso (decisão do Paulo, 17/12/2026); o motor
    // troca sozinho quando `TABELAS_2027` entrar.
    slug: 'abono-salarial',
    titulo: 'Abono Salarial',
    tituloLongo: 'Calculadora do Abono Salarial PIS/Pasep',
    anoTitulo: 2027,
    descricaoCurta: 'Quem tem direito, quanto e quando recebe.',
    descricao:
      'Calculadora do abono salarial PIS/Pasep 2027: veja se você tem direito, quanto recebe pelos meses trabalhados em 2025 e a data do pagamento pelo mês de nascimento.',
    categoria: 'trabalhista',
    icone: 'abonoSalarial',
    fonteJuridica: 'Constituição, art. 239, §3º (EC 135/2024) | Lei 7.998/1990, art. 9º',
    dataAtualizacao: '2026-12-19',
    palavrasChave: [
      'abono salarial 2027',
      'PIS 2027',
      'calcular abono salarial',
      'calendário do abono salarial',
    ],
    sinonimos: [
      'calculadora PIS',
      'quanto vou receber de PIS',
      'abono PIS/Pasep',
      'quem tem direito ao abono salarial',
    ],
    relacionadas: ['salario-liquido', 'seguro-desemprego', 'rescisao-trabalhista', 'fgts'],
  },
  {
    // F101: aposentadoria por idade, com a data em que a pessoa alcança e o valor. As regras de transição por tempo de
    // contribuição ficam fora do resultado, com aviso (Paulo, 17/12/2026: "faça a calculadora de aposentadoria com o aviso").
    slug: 'aposentadoria',
    titulo: 'Aposentadoria',
    tituloLongo: 'Calculadora de Aposentadoria do INSS',
    descricaoCurta: 'Quando você se aposenta por idade e quanto recebe.',
    descricao:
      'Calcule a aposentadoria por idade do INSS: a data em que você cumpre idade e tempo de contribuição e o valor pela média dos salários, com as regras da reforma de 2019.',
    categoria: 'trabalhista',
    icone: 'aposentadoria',
    fonteJuridica: 'EC 103/2019, arts. 18, 19 e 26 | Lei 8.213/1991, arts. 25 e 33',
    dataAtualizacao: '2026-12-19',
    palavrasChave: [
      'calculadora de aposentadoria',
      'simulador de aposentadoria INSS',
      'calcular aposentadoria por idade',
      'valor da aposentadoria',
      'quando vou me aposentar',
    ],
    sinonimos: [
      'simular aposentadoria',
      'cálculo da aposentadoria pelo INSS',
      'quanto vou receber de aposentadoria',
      'calcular benefício do INSS',
    ],
    relacionadas: ['inss', 'salario-liquido', 'das-mei', 'abono-salarial'],
  },
  {
    slug: 'salario-liquido',
    titulo: 'Salário Líquido',
    // F76 — "Online" pelo mesmo molde do F67. O `buildCalculatorTitle` corta o
    // "sem Cadastro" sozinho, porque o título completo passaria de 78.
    tituloLongo: 'Calculadora de Salário Líquido Online',
    descricaoCurta: 'Bruto menos INSS, IRRF e VT.',
    // A descrição anterior tinha 97 caracteres, e o SEO Analysis do BWT de
    // 04/10 apontou meta description curta em 8 páginas (esta entre elas).
    descricao:
      'Calculadora de salário líquido online e grátis: veja quanto sobra do salário bruto depois do INSS, do IRRF com o redutor de 2026 e do vale-transporte, desconto por desconto.',
    categoria: 'trabalhista',
    icone: 'salarioLiquido',
    fonteJuridica: 'Portaria MPS/MF nº 13/2026 (INSS) | RIR/2018 e Lei 15.270/2025 (IRRF)',
    dataAtualizacao: '2026-12-19',
    palavrasChave: [
      'salário líquido',
      'calcular salário líquido',
      'cálculo do salário líquido',
      'cálculo de salário líquido',
      'como calcular salário líquido',
      'desconto INSS IRRF',
    ],
    // F76 — BWT de 04/10: `calculadora de salário líquido` é a query de
    // salário líquido com mais citação de IA (63) e share de só 8,70%;
    // `calculadora online salário líquido` 13,64%; `calculo de salario liquido
    // online` 27,27%. No Google (Semrush de 21/09), `calculo salario liquido`
    // tem KD 35 e o site está em 58.
    sinonimos: [
      'calculadora de salário líquido',
      'calculadora online de salário líquido',
      'cálculo de salário líquido online',
      'calculadora salário líquido 2026',
    ],
    relacionadas: [
      'irrf',
      'decimo-terceiro',
      'ferias-e-decimo-terceiro',
      'hora-extra',
      'fgts',
      'rescisao-trabalhista',
      // F100: quem ganha até ~1,8 mínimo, o público do salário líquido, é quem tem abono.
      'abono-salarial',
      // F101: link de página já indexada para a calculadora de aposentadoria, que nasceu sem ser descoberta.
      'aposentadoria',
    ],
    featured: true,
  },

  // Impostos
  {
    slug: 'inss',
    titulo: 'INSS',
    tituloLongo: 'Calculadora de INSS 2026',
    descricaoCurta: 'CLT, autônomo, facultativo e MEI.',
    descricao:
      'Calcule a contribuição ao INSS pela tabela progressiva 2026. Suporta empregado CLT, autônomo, facultativo e MEI.',
    categoria: 'impostos',
    icone: 'inss',
    fonteJuridica: 'EC 103/2019 | Portaria MPS/MF nº 13/2026',
    dataAtualizacao: '2026-12-19',
    palavrasChave: ['calcular INSS', 'tabela INSS 2026', 'contribuição INSS'],
    dataset: {
      nome: 'Tabela progressiva de contribuição do INSS 2026',
      descricao:
        'Faixas de salário de contribuição e alíquotas progressivas do INSS vigentes no Brasil em 2026, com o teto de contribuição do segurado empregado.',
      vigenciaInicio: '2026-01-01',
      variaveis: [
        'Faixa de salário de contribuição (R$)',
        'Alíquota do INSS (%)',
        'Teto do salário de contribuição (R$)',
      ],
    },
    sinonimos: [
      'cálculo do INSS online 2026',
      'calcular contribuição do INSS',
      'tabela do INSS 2026',
      'tabela INSS 2027',
    ],
    relacionadas: [
      'aposentadoria',
      'salario-liquido',
      'irrf',
      'decimo-terceiro',
      'fgts',
      'das-mei',
    ],
  },
  {
    slug: 'irrf',
    titulo: 'IRRF',
    tituloLongo: 'Calculadora de IRRF',
    descricaoCurta: 'Imposto retido na fonte mensal.',
    descricao:
      'Calcule o IR na folha de pagamento ou sobre aluguel recebido: tabela progressiva do IRRF 2026, dedução por dependente, pensão e despesas dedutíveis, com a base de cálculo aberta passo a passo.',
    categoria: 'impostos',
    icone: 'irrf',
    fonteJuridica: 'RIR/2018 (Decreto 9.580/2018) | Lei 11.482/2007',
    dataAtualizacao: '2026-12-19',
    palavrasChave: ['IRRF', 'imposto de renda retido', 'tabela IRRF 2026'],
    dataset: {
      nome: 'Tabela progressiva mensal do IRRF 2026',
      descricao:
        'Faixas de base de cálculo, alíquotas e parcelas a deduzir do Imposto de Renda Retido na Fonte vigentes no Brasil em 2026, com a dedução por dependente e o limite de isenção mensal.',
      vigenciaInicio: '2026-01-01',
      variaveis: [
        'Faixa de base de cálculo mensal (R$)',
        'Alíquota do IRRF (%)',
        'Parcela a deduzir (R$)',
        'Dedução por dependente (R$)',
        'Limite de isenção mensal (R$)',
      ],
    },
    sinonimos: [
      'calcular IR 2026',
      'calculadora do IRRF 2026',
      'cálculo de IR na folha de pagamento',
      'cálculo de dependente no IR',
      'tabela de desconto do IRRF 2026',
      'base de cálculo do IRRF',
      'calculadora de IRRF sobre aluguel',
    ],
    relacionadas: ['inss', 'salario-liquido', 'ferias', 'decimo-terceiro'],
  },
  {
    slug: 'irpf',
    titulo: 'IRPF',
    tituloLongo: 'Calculadora de IRPF 2026',
    descricaoCurta: 'Declaração anual: simplificado × completo.',
    descricao:
      'Simule a declaração do Imposto de Renda 2027 sobre os rendimentos de 2026, já com a redução da Lei 15.270: simplificado vs. completo, restituição ou imposto a pagar.',
    categoria: 'impostos',
    icone: 'irpf',
    fonteJuridica: 'Lei 9.250/1995 | Lei 15.270/2025',
    dataAtualizacao: '2026-12-19',
    palavrasChave: ['IRPF 2026', 'IRPF 2027', 'declaração imposto de renda', 'restituição IR'],
    dataset: {
      nome: 'Tabela do Imposto de Renda Pessoa Física 2026 (declaração 2027)',
      descricao:
        'Faixas anuais, alíquotas e parcelas a deduzir do IRPF do ano-calendário 2026, com o desconto simplificado de R$ 17.640,00 e a tabela de redução anual da Lei 15.270/2025.',
      vigenciaInicio: '2026-01-01',
      variaveis: [
        'Faixa de base de cálculo anual (R$)',
        'Alíquota do IRPF (%)',
        'Parcela a deduzir (R$)',
        'Limite do desconto simplificado (R$)',
      ],
    },
    sinonimos: [
      'calcular IRPF 2026',
      'calcular IR 2026',
      'simulador IRPF 2027',
      'imposto de renda 2027',
      'calculadora do imposto de renda anual',
      'declaração de IR simplificada ou completa',
    ],
    relacionadas: ['irrf', 'inss', 'tesouro-direto', 'poupanca'],
    featured: true,
  },
  {
    slug: 'das-mei',
    titulo: 'DAS MEI',
    tituloLongo: 'Calculadora DAS MEI 2026',
    descricaoCurta: 'INSS + ICMS/ISS fixos do MEI.',
    descricao:
      'Calcule o DAS mensal do MEI: INSS, ICMS e ISS. Verifique se está dentro do limite anual de faturamento.',
    categoria: 'impostos',
    icone: 'dasMei',
    fonteJuridica: 'LC 123/2006 art. 18-A | Resolução CGSN 140/2018',
    dataAtualizacao: '2026-12-19',
    palavrasChave: ['DAS MEI', 'calcular MEI', 'imposto MEI', 'boleto MEI 2026'],
    dataset: {
      nome: 'Valores do DAS MEI 2026',
      descricao:
        'Valores mensais do Documento de Arrecadação do Simples Nacional para o Microempreendedor Individual em 2026, por atividade (comércio, serviços e misto), e o limite de faturamento anual.',
      vigenciaInicio: '2026-01-01',
      variaveis: [
        'Contribuição ao INSS (R$)',
        'ICMS para comércio e indústria (R$)',
        'ISS para prestação de serviços (R$)',
        'Limite anual de faturamento (R$)',
      ],
    },
    relacionadas: ['inss', 'aposentadoria', 'margem-lucro', 'irpf', 'financiamento'],
  },

  // Financeiras
  {
    slug: 'porcentagem',
    titulo: 'Porcentagem',
    tituloLongo: 'Calculadora de Porcentagem',
    descricaoCurta: '6 modos: percentual, variação, desconto.',
    descricao:
      'Calcule porcentagem online e grátis, sem cadastro: quanto é X% de um valor, ' +
      'quanto X representa de Y, variação percentual, acréscimo e desconto.',
    atemporal: true,
    categoria: 'financeiro',
    icone: 'porcentagem',
    fonteJuridica: 'Matemática básica',
    dataAtualizacao: '2026-12-19',
    formatoResultado: 'number',
    palavrasChave: ['calcular porcentagem', 'porcentagem de um valor', 'desconto percentual'],
    relacionadas: ['margem-lucro', 'financiamento', 'emprestimo'],
  },
  {
    slug: 'juros-compostos',
    titulo: 'Juros Compostos',
    tituloLongo: 'Calculadora de Juros Compostos',
    descricaoCurta: 'Capital, aporte e evolução do montante.',
    descricao:
      'Calcule o montante final com juros compostos. Suporte a aportes mensais e diferentes periodicidades.',
    categoria: 'financeiro',
    icone: 'jurosCompostos',
    fonteJuridica: 'Matemática financeira',
    dataAtualizacao: '2026-12-19',
    palavrasChave: ['juros compostos', 'calcular juros compostos', 'montante final'],
    relacionadas: ['financiamento', 'emprestimo', 'cdb', 'tesouro-direto'],
    featured: true,
  },
  {
    slug: 'emprestimo',
    titulo: 'Empréstimo',
    tituloLongo: 'Calculadora e Simulador de Empréstimo',
    descricaoCurta: 'Simulador Price e SAC com seguro.',
    descricao:
      'Simulador de empréstimo grátis: faça a simulação pela Tabela Price ou SAC e veja parcelas, total de juros e o CET (Custo Efetivo Total).',
    categoria: 'financeiro',
    icone: 'emprestimo',
    fonteJuridica: 'Res. CMN 3.517/2007 (CET)',
    dataAtualizacao: '2026-12-19',
    palavrasChave: ['calcular empréstimo', 'simulador empréstimo', 'tabela price SAC'],
    sinonimos: [
      'simulador de empréstimo',
      'simulação de empréstimo',
      'simular empréstimo',
      'simulador de parcelas',
    ],
    relacionadas: ['financiamento', 'juros-compostos', 'porcentagem', 'cdb'],
  },
  {
    slug: 'financiamento',
    titulo: 'Financiamento',
    tituloLongo: 'Calculadora e Simulador de Financiamento',
    descricaoCurta: 'Simulador Price/SAC com CET anual.',
    descricao:
      'Simulador de financiamento imobiliário e de veículos: simule pela Tabela Price ou SAC e veja parcela, CET e a evolução completa do saldo devedor.',
    categoria: 'financeiro',
    icone: 'financiamento',
    fonteJuridica: 'Res. CMN 3.517/2007 | Circular BCB 2.905/1999',
    dataAtualizacao: '2026-12-19',
    palavrasChave: ['calcular financiamento', 'simulador financiamento imóvel', 'CET'],
    sinonimos: [
      'simulador de financiamento',
      'simulação de financiamento',
      'simular financiamento',
      'simulador de crédito imobiliário',
    ],
    relacionadas: ['emprestimo', 'juros-compostos', 'poupanca', 'cdb'],
  },

  // Investimentos
  {
    slug: 'cdb',
    titulo: 'CDB',
    tituloLongo: 'Calculadora e Simulador de CDB',
    descricaoCurta: 'Simulador de % do CDI, pré ou IPCA+.',
    descricao:
      'Simulador de CDB grátis: faça a simulação do rendimento líquido de CDB prefixado, % do CDI ou IPCA+, com IR regressivo já abatido.',
    categoria: 'investimentos',
    icone: 'cdb',
    fonteJuridica: 'Lei 11.033/2004 | Decreto 6.306/2007',
    dataAtualizacao: '2026-12-19',
    palavrasChave: ['calcular CDB', 'rendimento CDB', 'CDB CDI', 'CDB prefixado'],
    sinonimos: [
      'simulador de CDB',
      'simulação de CDB',
      'simulador CDB prefixado',
      'simular CDB',
      // F53: "benchmark do cdb" apareceu no painel de IA do Clarity com 50%
      // de share — vocabulário de comparação, que o F38 não cobriu.
      'benchmark de CDB',
      'comparar CDB com a poupança',
      'quanto rende o CDB',
    ],
    relacionadas: ['tesouro-direto', 'tesouro-reserva', 'poupanca', 'irpf', 'juros-compostos'],
  },
  {
    slug: 'poupanca',
    titulo: 'Poupança',
    tituloLongo: 'Calculadora e Simulador de Poupança',
    descricaoCurta: 'Simulador de rendimento (SELIC + TR).',
    descricao:
      'Simulador de poupança grátis: faça a simulação do rendimento pela regra atual (Selic acima de 8,5% + TR) e compare com CDB e Tesouro Direto.',
    categoria: 'investimentos',
    icone: 'poupanca',
    fonteJuridica: 'Lei 8.177/1991, art. 12 | Lei 12.703/2012 | Lei 8.981/1995, art. 68, III',
    dataAtualizacao: '2026-12-19',
    palavrasChave: ['calcular poupança', 'rendimento poupança 2026', 'quanto rende poupança'],
    sinonimos: [
      'simulador de poupança',
      'simulação de poupança',
      'rendimento poupança simulador',
      'simulador poupança Caixa',
    ],
    relacionadas: ['cdb', 'tesouro-reserva', 'tesouro-direto', 'financiamento', 'irpf'],
  },
  {
    slug: 'tesouro-direto',
    titulo: 'Tesouro Direto',
    tituloLongo: 'Calculadora e Simulador de Tesouro Direto',
    descricaoCurta: 'Simulador de SELIC, Prefixado e IPCA+.',
    descricao:
      'Simulador de Tesouro Direto grátis: faça a simulação de Tesouro Selic, Prefixado e IPCA+ e veja a rentabilidade líquida com IR regressivo e taxa de custódia da B3.',
    categoria: 'investimentos',
    icone: 'tesouroDireto',
    fonteJuridica: 'Lei 11.033/2004 | Resolução B3 — taxa de custódia',
    dataAtualizacao: '2026-12-17',
    palavrasChave: ['tesouro direto', 'tesouro selic', 'tesouro prefixado', 'tesouro IPCA'],
    sinonimos: [
      'simulador de tesouro direto',
      'simulação tesouro direto',
      'tesouro direto simulador',
      'simular tesouro direto',
      // Acrescentados no F53: foi este o vocabulário que gerou as 47 citações
      // de IA da página em 7 dias no Clarity, não o "simulação" do F38.
      'calculadora de investimento em tesouro direto',
      'calculadora de investimentos tesouro direto',
      'investir no tesouro direto',
    ],
    relacionadas: ['tesouro-reserva', 'cdb', 'poupanca', 'irpf', 'juros-compostos'],
  },
  {
    // F83: página própria, e não uma opção dentro do Tesouro Direto, porque a
    // busca é pelo nome do produto (`tesouro reserva`, 49.500/mês, KD 36 no
    // Semrush de 26/10/2026, sem calculadora independente no top 10).
    slug: 'tesouro-reserva',
    titulo: 'Tesouro Reserva',
    tituloLongo: 'Simulador do Tesouro Reserva',
    descricaoCurta: 'Quanto rende, com IOF, IR e custódia.',
    descricao:
      'Simulador do Tesouro Reserva grátis: veja quanto rendem R$ 100, R$ 1.000 ou R$ 10.000 a 100% da Selic, com IOF, IR e custódia, comparado com poupança e CDB.',
    categoria: 'investimentos',
    icone: 'tesouroReserva',
    fonteJuridica: 'Lei 11.033/2004 | Decreto 6.306/2007 | B3 — taxa de custódia',
    dataAtualizacao: '2026-12-19',
    palavrasChave: ['tesouro reserva', 'quanto rende tesouro reserva', 'reserva de emergência'],
    sinonimos: [
      'simulador tesouro reserva',
      'calculadora tesouro reserva',
      'tesouro reserva rendimento',
      'tesouro reserva vale a pena',
      'tesouro reserva ou poupança',
    ],
    // Sem `juros-compostos`: com ele, a página de 3 impressões empatava com
    // `financiamento` em links recebidos (6 a 6), o contrário do que o F43 trava
    // (link-interno.spec.ts). As três que ficam são as que a página compara.
    relacionadas: ['tesouro-direto', 'poupanca', 'cdb'],
  },

  // Saúde
  {
    slug: 'imc',
    titulo: 'IMC',
    tituloLongo: 'Calculadora de IMC',
    descricaoCurta: 'Índice de massa corporal e classificação.',
    // F77: tinha 75 caracteres, a menor meta description do site (BWT de 04/10).
    descricao:
      'Calculadora de IMC grátis: calcule seu Índice de Massa Corporal e veja a classificação da OMS e a faixa de peso ideal para a sua altura.',
    categoria: 'saude',
    icone: 'imc',
    fonteJuridica: 'OMS — World Health Organization (1997)',
    dataAtualizacao: '2026-12-19',
    formatoResultado: 'number',
    palavrasChave: ['calcular IMC', 'índice de massa corporal', 'peso ideal'],
    relacionadas: ['calorias', 'porcentagem'],
    featured: true,
  },
  {
    slug: 'calorias',
    titulo: 'Calorias',
    tituloLongo: 'Calculadora de Calorias Diárias',
    descricaoCurta: 'TMB, TDEE e meta calórica com macros.',
    descricao:
      'Calcule seu gasto calórico diário (TDEE) e a meta de calorias para perda, manutenção ou ganho de peso. Inclui macronutrientes.',
    categoria: 'saude',
    icone: 'calorias',
    fonteJuridica: 'Mifflin-St Jeor (1990) | OMS',
    dataAtualizacao: '2026-12-19',
    formatoResultado: 'kcal',
    palavrasChave: ['calcular calorias', 'TDEE', 'taxa metabólica basal', 'dieta calorias'],
    sinonimos: [
      'calorias diárias recomendadas',
      'quantas calorias devo comer por dia',
      'gasto calórico diário',
    ],
    relacionadas: ['imc', 'porcentagem'],
  },

  // Negócios
  {
    slug: 'margem-lucro',
    titulo: 'Margem de Lucro',
    tituloLongo: 'Calculadora de Margem de Lucro',
    descricaoCurta: 'Preço, markup e margem sobre custo.',
    descricao:
      'Calcule margem de lucro, markup e preço de venda grátis, sem cadastro: ' +
      'descubra o preço ideal a partir do custo e da margem desejada.',
    atemporal: true,
    categoria: 'negocios',
    icone: 'margemLucro',
    fonteJuridica: 'Contabilidade de custos',
    dataAtualizacao: '2026-12-19',
    palavrasChave: [
      'margem de lucro',
      'calcular markup',
      'preço de venda',
      'precificação',
      // Query de maior impressão do cluster no GSC (12m até 09/08/2026),
      // atendida pelo modo "margem desejada → preço".
      'calcular valor baseado na margem de lucro',
    ],
    relacionadas: ['das-mei', 'porcentagem', 'financiamento'],
  },

  // Tempo
  {
    /**
     * F68 — a primeira calculadora do site sem legislação por trás, e a
     * primeira fora do eixo trabalhista/fiscal.
     *
     * **O alvo não é `calculadora de datas`** (33,1K/mês, mas KD 37 e com um
     * site de AS 20 em 1º). É a cauda de KD 16-25, onde as três medições de
     * 22/09 concordam e que um AS 2 alcança: `diferença entre datas` 4,4K/16,
     * `dias entre datas` 3,6K/21, `calculadora de meses` 5,4K/23, `calcular
     * dias` 6,6K/24 (com o líder do nicho só em 9º), `somar data` 1,3K/24,
     * `somar dias` 3,6K/25, `contador de meses` 5,4K/25 — ~30K de volume/mês
     * somados. Por isso o `tituloLongo` lidera pela diferença entre datas, e
     * o resto do vocabulário vai para os H2 e a FAQ do MDX, que é onde o
     * Google lê (a lição do F38: `keywords` no `<head>` não ranqueia nada
     * desde 2009).
     *
     * **Página única de propósito.** O concorrente que domina o mercado
     * (`supercalendario.com.br`) tira 20.416 visitas/mês de **uma** página,
     * `/calculadora-data`, que sozinha rankeia para 35 keywords. Quebrar isso
     * em três páginas dividiria os sinais em vez de somá-los.
     */
    slug: 'datas',
    titulo: 'Diferença entre Datas',
    tituloLongo: 'Calculadora de Diferença entre Datas',
    descricaoCurta: 'Dias, meses e anos entre duas datas.',
    descricao:
      'Calcule quantos dias, meses e anos há entre duas datas e quantos dias úteis o período tem, já sem os feriados nacionais. Some ou subtraia dias, meses e anos de uma data.',
    categoria: 'tempo',
    icone: 'datas',
    // Sem base legal: aritmética de calendário não tem artigo de lei, e
    // inventar um contraria o que o selo existe para sinalizar. A string
    // vazia esconde o `LegalBadge` e a linha "Base legal" do resultado.
    fonteJuridica: '',
    // F73: link para a calculadora de horas (antes, 04/10, F72: feriados nos dias úteis).
    dataAtualizacao: '2026-12-19',
    palavrasChave: [
      'diferença entre datas',
      'dias entre datas',
      'calcular dias',
      'somar dias a uma data',
      'contar dias',
    ],
    sinonimos: [
      'diferença entre duas datas',
      'contar dias entre datas',
      'calculadora de meses',
      'contador de meses',
      'contador de dias',
      'somar data',
      'somar dias',
      'subtrair dias de uma data',
      'quantos dias entre duas datas',
      'calcular dias úteis',
      'calculadora de prazo em dias úteis',
      'dias úteis com feriados',
    ],
    relacionadas: ['horas', 'hora-extra', 'ferias', 'rescisao-trabalhista', 'juros-compostos'],
    // Matemática pura: o resultado não muda de um ano para o outro, então o
    // "2026" sai do title (mesmo critério de porcentagem e margem de lucro).
    atemporal: true,
    formatoResultado: 'integer',
  },
  {
    /**
     * F73 — `calculadora de horas` 165 mil buscas/mês, KD 19, com o líder do nicho só em 25º
     * (Semrush, 22/09/2026); `contador de horas` 22,2K e `contar horas` 6,6K ao lado. Uma página
     * com três modos, pelo mesmo motivo da F68. Quem quer o valor em reais vai para a hora extra.
     */
    slug: 'horas',
    titulo: 'Horas e Minutos',
    tituloLongo: 'Calculadora de Horas e Minutos',
    descricaoCurta: 'Some, subtraia e converta horas e minutos.',
    descricao:
      'Some e subtraia horas e minutos, conte quantas horas há entre dois horários, com intervalo e virada da meia-noite, e converta hora em decimal. Grátis e sem cadastro.',
    categoria: 'tempo',
    icone: 'horas',
    fonteJuridica: '',
    dataAtualizacao: '2026-12-19',
    palavrasChave: [
      'calculadora de horas',
      'somar horas',
      'subtrair horas',
      'contar horas',
      'calcular horas trabalhadas',
    ],
    sinonimos: [
      'contador de horas',
      'calculadora de horas e minutos',
      'soma de horas',
      'diferença entre horários',
      'quantas horas entre dois horários',
      'converter horas em decimal',
      'converter minutos em horas',
      'calculadora de tempo',
    ],
    relacionadas: ['hora-extra', 'datas', 'salario-liquido', 'porcentagem'],
    atemporal: true,
    formatoResultado: 'number',
  },
]

/** Subset usado no bloco "Mais buscadas" da home. */
export const calculatorsFeatured = calculatorRegistry.filter((c) => c.featured)

export function getCalculatorsByCategory(): Record<CategoriaCalc, CalculadoraRegistro[]> {
  const grouped: Record<CategoriaCalc, CalculadoraRegistro[]> = {
    trabalhista: [],
    impostos: [],
    financeiro: [],
    investimentos: [],
    saude: [],
    negocios: [],
    tempo: [],
  }
  for (const calc of calculatorRegistry) grouped[calc.categoria].push(calc)
  return grouped
}

export function findCalculator(slug: string): CalculadoraRegistro | undefined {
  return calculatorRegistry.find((c) => c.slug === slug)
}

export function getRelacionadas(slugs: readonly string[]): CalculadoraRegistro[] {
  return slugs
    .map((s) => calculatorRegistry.find((c) => c.slug === s))
    .filter((c): c is CalculadoraRegistro => Boolean(c))
}
