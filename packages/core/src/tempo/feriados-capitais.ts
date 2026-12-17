/**
 * Feriados estaduais e municipais das 27 capitais (13/12/2026, possibilidade 1 do Raio-X de 13/12).
 *
 * **Por que existe.** No Bing, os dois primeiros de "amanhã é feriado" (feriado.net e
 * feriadosapi.com) respondem também pela cidade, e o 8 de dezembro de 2026 mostrou a demanda:
 * o G1 ficou em 5º com "quais capitais terão folga". Até aqui o site só tinha os feriados
 * nacionais (ver o "O que não entra" de `feriados.ts`).
 *
 * **Só o que está em fonte oficial lida em 13/12/2026.** Cada feriado aponta para o ato que o
 * lista: o decreto ou o calendário da prefeitura, o decreto do governo do estado ou, quando o
 * site da prefeitura não traz a lista, o calendário de um tribunal que cita a lei local
 * (Justiça Federal, Tribunal de Justiça, Tribunal de Contas). Nada de blog, notícia ou agregador.
 * Quando a fonte cita a lei, ela vai em `fundamento`; quando não cita, o fundamento é a própria
 * fonte. O que ficou de fora, e por quê, vai na `nota` da capital, com a fonte quando houver.
 *
 * **O que não entra, de propósito:**
 * - datas que coincidem com feriado nacional (o 20 de novembro estadual de Alagoas, o
 *   Finados que Florianópolis repete na lei municipal, a Paixão de Cristo que várias
 *   prefeituras listam como municipal): a data já é feriado em todo o país;
 * - feriados de uma categoria só (Dia do Comerciário, Dia do Comércio), que não fecham a cidade;
 * - transferências e feriados de um ano só, que a prefeitura decreta ano a ano (o 29 de junho
 *   de Maceió antecipado para 26/06/2026, o tricentenário de Fortaleza em 13/04/2026, os dias
 *   do Círio em Belém);
 * - pontos facultativos de estados e prefeituras, que só dispensam o servidor, e os dias que o
 *   estatuto do servidor chama de feriado só para o serviço público (Goiás: 26/07 e 28/10 na Lei
 *   estadual 20.756/2020, art. 269, II; ver a `nota` de Goiânia).
 *
 * **Regras de data.** Fixa (dia e mês), móvel pela Páscoa (Corpus Christi +60, terça de
 * Carnaval −47, Nossa Senhora da Penha +8) e o domingo seguinte a uma data (a Data Magna de
 * Santa Catarina, Lei estadual 18.531/2022). A lista vale a partir de 2026, o ano conferido;
 * para os anos seguintes aplica as mesmas leis, como `listarFeriados` faz com as nacionais.
 */

import { ANO_MAX, diaDaSemana, nomeDiaSemana, paraIso, parseIso, somarDias } from './calendario'
import { calcularPascoa, listarFeriados } from './feriados'

/** Primeiro ano com a lista conferida. Antes dele, as funções devolvem lista vazia. */
export const ANO_INICIO_FERIADOS_CAPITAIS = 2026

/** Dia em que as fontes abaixo foram lidas; as do Amapá e a de Goiás, em 17/12/2026. */
export const FERIADOS_CAPITAIS_CONFERIDOS_EM = '2026-12-13'

/** `distrital`: o Distrito Federal, que não tem estado nem município. */
export type EsferaLocal = 'estadual' | 'distrital' | 'municipal'

export type RegraData =
  | { tipo: 'fixa'; mes: number; dia: number }
  | { tipo: 'pascoa'; dias: number }
  /** O domingo depois da data; se a data já cair num domingo, o próprio dia. */
  | { tipo: 'domingo-seguinte'; mes: number; dia: number }

export interface FonteLocal {
  titulo: string
  url: string
}

export interface DefinicaoFeriadoLocal {
  nome: string
  esfera: EsferaLocal
  regra: RegraData
  /** Lei ou ato que cria a data, como a fonte cita; sem citação, a própria fonte. */
  fundamento: string
  fonte: FonteLocal
}

export interface Capital {
  /** Para o `id` da seção na página: `sao-paulo`, `rio-branco`. */
  slug: string
  cidade: string
  uf: string
  estado: string
  feriados: readonly DefinicaoFeriadoLocal[]
  /** Observação abaixo da tabela: o que ficou de fora da lista e por quê, com a fonte quando houver. */
  nota?: { texto: string; fonte?: FonteLocal }
}

export interface FeriadoLocal {
  data: string
  nome: string
  esfera: EsferaLocal
  fundamento: string
  fonte: FonteLocal
  diaSemana: string
  fimDeSemana: boolean
}

const fixa = (dia: number, mes: number): RegraData => ({ tipo: 'fixa', mes, dia })
const CORPUS_CHRISTI: RegraData = { tipo: 'pascoa', dias: 60 }
const TERCA_DE_CARNAVAL: RegraData = { tipo: 'pascoa', dias: -47 }
const PENHA: RegraData = { tipo: 'pascoa', dias: 8 }

/** Fonte sem lei citada: o fundamento é a lista oficial. */
const pelaFonte = (fonte: FonteLocal) => `Listado em: ${fonte.titulo}`

// ─── Fontes (todas lidas em 13/12/2026) ────────────────────────────────────────

const F_RIO_BRANCO: FonteLocal = {
  titulo: 'Calendário oficial de feriados de 2026 do município de Rio Branco (RBPREV)',
  url: 'https://rbprev.riobranco.ac.gov.br/calendario_feriados',
}
const F_MACEIO: FonteLocal = {
  titulo: 'Prefeitura de Maceió — feriados de 2026 (Decreto municipal nº 10.234/2025)',
  url: 'https://maceio.al.gov.br/feriados-municipais',
}
const F_MACAPA_ANIVERSARIO: FonteLocal = {
  titulo: 'Prefeitura de Macapá — feriado de aniversário da cidade (4 de fevereiro)',
  url: 'https://macapa.ap.gov.br/confira-o-que-abre-e-fecha-na-prefeitura-de-macapa-no-feriado-de-aniversario-da-cidade/',
}
const F_MACAPA_CONCEICAO: FonteLocal = {
  titulo: 'Prefeitura de Macapá — feriado municipal de Nossa Senhora da Conceição',
  url: 'https://agencia.macapa.ap.gov.br/prefeitura-decreta-feriado-de-nossa-senhora-da-conceicao-nesta-segunda-feira-8-veja-como-funcionara-o-atendimento-publico/',
}
// Amapá: os três estaduais, lidos em 17/12/2026 (na F97 só havia calendário escolar no DOE).
const F_AMAPA_CONSTITUICAO: FonteLocal = {
  titulo: 'Constituição do Estado do Amapá, art. 355 (texto publicado pela Amprev, governo do Amapá)',
  url: 'https://amprev.ap.gov.br/Comunicacao/legislacao/constituicoes/constituicao_estadual_amapa.pdf',
}
const F_AMAPA_SAO_JOSE: FonteLocal = {
  titulo: 'Ministério Público Federal no Amapá — feriado estadual de São José (Lei estadual nº 667/2002)',
  url: 'https://www.mpf.mp.br/o-mpf/unidades/pr-ap/noticias/feriado-de-sao-jose-mpf-funciona-em-regime-de-plantao-em-19-de-marco',
}
const F_AMAPA_CABRALZINHO: FonteLocal = {
  titulo: 'Justiça Federal no Amapá — feriado estadual do Dia de Cabralzinho (Lei estadual nº 2.213/2017)',
  url: 'https://www.trf1.jus.br/sjap/noticias/justica-federal-do-amapa-nao-tera-expediente-nesta-sexta-feira-15-05-feriado-de-cabralzinho',
}
// Goiás: lida em 17/12/2026. Não cria feriado para a população (ver a nota de Goiânia).
const F_GOIAS_ESTATUTO_SERVIDOR: FonteLocal = {
  titulo: 'Lei estadual nº 20.756/2020 de Goiás (estatuto do servidor), arts. 268 e 269 — Legisla Goiás',
  url: 'https://legisla.casacivil.go.gov.br/api/v2/pesquisa/legislacoes/100979/pdf',
}
const F_MANAUS: FonteLocal = {
  titulo: 'Prefeitura de Manaus — feriados municipais de 2026',
  url: 'https://www.manaus.am.gov.br/prefeitura/feriados-municipais/',
}
const F_SALVADOR: FonteLocal = {
  titulo: 'Justiça Federal na Bahia — feriados de 2026 (Portaria SJBA-DIREF nº 30/2026)',
  url: 'https://www.trf1.jus.br/sjba/noticias/justica-federal-da-bahia-divulga-portaria-de-feriados-e-pontos-facultativos-para-2026-',
}
const F_FORTALEZA: FonteLocal = {
  titulo: 'Câmara Municipal de Fortaleza — Lei nº 8.796/2003 (feriados religiosos)',
  url: 'https://sapl.fortaleza.ce.leg.br/ta/2208/text',
}
const F_CEARA: FonteLocal = {
  titulo: 'Tribunal de Justiça do Ceará — feriado da Data Magna do Ceará (25 de março)',
  url: 'https://www.tjce.jus.br/noticias/judiciario-funciona-em-regime-de-plantao-no-feriado-da-data-magna-do-ceara-nesta-quarta-feira-25/',
}
const F_DF: FonteLocal = {
  titulo: 'Governo do Distrito Federal — Decreto nº 48.117/2025 (feriados de 2026)',
  url: 'https://www.sinj.df.gov.br/sinj/Norma/dd13897d3d894936940fbd58e2161541/Decreto_48117_30_12_2025.html',
}
const F_VITORIA: FonteLocal = {
  titulo:
    'Prefeitura de Vitória — calendário de feriados de 2026 (Decreto municipal nº 25.991/2025)',
  url: 'https://www.vitoria.es.gov.br/servidor/calendario-de-feriados-do-municipio',
}
const F_ESPIRITO_SANTO: FonteLocal = {
  titulo: 'Governo do Espírito Santo — Decreto nº 124-S/2026 (feriados de 2026)',
  url: 'https://der.es.gov.br/feriados-e-pontos-facultativos-2026',
}
const F_GOIANIA: FonteLocal = {
  titulo: 'Prefeitura de Goiânia — Calendário Municipal Oficial de Eventos (com as leis)',
  url: 'https://www.goiania.go.gov.br/semel/lazer/calendario-oficial-de-eventos-do-municipio/',
}
const F_SAO_LUIS: FonteLocal = {
  titulo: 'Prefeitura de São Luís — calendário de 2026 (Decreto municipal nº 62.168/2025)',
  url: 'https://diariooficial.saoluis.ma.gov.br/portal/calendario',
}
const F_CUIABA: FonteLocal = {
  titulo: 'Prefeitura de Cuiabá — feriados de 2026 (Decreto municipal nº 11.585/2025)',
  url: 'https://www.cuiaba.mt.gov.br/noticias/decreto-fixa-datas-de-feriados-pontos-facultativos-e-comemoracoes-em-cuiaba',
}
const F_CAMPO_GRANDE: FonteLocal = {
  titulo: 'Prefeitura de Campo Grande — feriados de 2026 (Decreto municipal nº 16.469/2025)',
  url: 'https://www.campogrande.ms.gov.br/cgnoticias/noticia/prefeitura-divulga-calendario-de-feriados-e-pontos-facultativos-para-2026/',
}
const F_BH: FonteLocal = {
  titulo: 'Prefeitura de Belo Horizonte — calendário de feriados de 2026 dos servidores',
  url: 'https://sufis.pbh.gov.br/cms_sufis/todas-as-publicacoes/23-informes/358-calendario-de-feriados-e-pontos-facultativos-2025-para-servidores-da-prefeitura-de-belo-horizonte-2026',
}
const F_BELEM: FonteLocal = {
  titulo: 'Universidade Federal do Pará — calendário de feriados de 2026 (Belém e Pará)',
  url: 'https://progep.ufpa.br/progep/component/banners/click/263.html',
}
const F_BELEM_CORPUS: FonteLocal = {
  titulo: 'Prefeitura de Belém — feriado de Corpus Christi',
  url: 'https://agencia.belem.pa.gov.br/notas/feriado-e-ponto-facultativo-alteram-servicos-municipais-em-belem/',
}
const F_JOAO_PESSOA: FonteLocal = {
  titulo: 'Justiça Federal na Paraíba — feriados de 2026 (com as leis)',
  url: 'https://sistemas.jfpb.jus.br/media/diario_feriados_2026.pdf',
}
const F_CURITIBA: FonteLocal = {
  titulo: 'TRF4 — calendário de feriados de 2026 da Justiça Federal no Paraná',
  url: 'https://www.trf4.jus.br/trf4/controlador.php?acao=calendario_feriados_listar&selOrgao=4',
}
const F_RECIFE: FonteLocal = {
  titulo: 'TRF5 — feriados de 2026 (com as leis)',
  url: 'https://www.trf5.jus.br/index.php/feriados',
}
const F_RECIFE_TJPE: FonteLocal = {
  titulo: 'Tribunal de Justiça de Pernambuco — feriados oficiais nas comarcas',
  url: 'https://portal.tjpe.jus.br/servicos/consulta/feriados/feriados-oficiais-nas-comarca-de-pernambuco',
}
const F_TERESINA: FonteLocal = {
  titulo: 'Câmara Municipal de Teresina — Decreto Legislativo nº 1.646/2025 (com as leis)',
  url: 'http://200.23.153.37/acervodigital/norma/decreto-legislativo-1646-2025',
}
const F_PIAUI: FonteLocal = {
  titulo: 'Governo do Piauí — Decreto nº 24.285 (feriados de 2026)',
  url: 'https://www.pi.gov.br/governo-do-piaui-divulga-calendario-oficial-de-feriados-e-pontos-facultativos-de-2026/',
}
const F_RIO: FonteLocal = {
  titulo: 'TRF2 — calendário de feriados no Estado do Rio de Janeiro (2026)',
  url: 'https://www.trf2.jus.br/trf2/atendimento/prazos-suspensos-feriados',
}
const F_RIO_ALERJ: FonteLocal = {
  titulo: 'Assembleia Legislativa do Rio de Janeiro — datas comemorativas e feriados estaduais',
  url: 'http://www3.alerj.rj.gov.br/lotus_notes/default.asp?id=3&url=L2NvbnRsZWkubnNmL2M4YWEwOTAwMDI1ZmVlZjYwMzI1NjRlYzAwNjBkZmZmLzUzZmY4NTRlZGRlYjNmNDg4MzI1NzY4NjAwNWY0ZDcwP09wZW5Eb2N1bWVudCZFeHBhbmRTZWN0aW9uPS0yI19TZWN0aW9uNA==',
}
const F_NATAL: FonteLocal = {
  titulo: 'Diário Oficial de Natal, 30/12/2025 — Decreto nº 13.643/2025 (calendário de 2026)',
  url: 'https://natal.rn.gov.br/dom/arquivo/7215',
}
const F_PORTO_ALEGRE: FonteLocal = {
  titulo: 'TRF4 — calendário de feriados de 2026 da Justiça Federal no Rio Grande do Sul',
  url: 'https://www.trf4.jus.br/trf4/controlador.php?acao=calendario_feriados_listar&selOrgao=2',
}
const F_PORTO_VELHO: FonteLocal = {
  titulo: 'Prefeitura de Porto Velho — Decreto nº 21.691/2025 (feriados de 2026)',
  url: 'https://sapl.portovelho.ro.leg.br/ta/8320/text',
}
const F_BOA_VISTA: FonteLocal = {
  titulo: 'Tribunal de Justiça de Roraima — feriados locais de 2026',
  url: 'https://www.tjrr.jus.br/index.php/feriados-locais-2026',
}
const F_FLORIANOPOLIS: FonteLocal = {
  titulo: 'TRF4 — calendário de feriados de 2026 da Justiça Federal em Santa Catarina',
  url: 'https://www.trf4.jus.br/trf4/controlador.php?acao=calendario_feriados_listar&selOrgao=3',
}
const F_SANTA_CATARINA: FonteLocal = {
  titulo: 'Diário Oficial de Santa Catarina, 27/01/2026 — Decreto nº 1.374/2026',
  url: 'https://portal.doe.sea.sc.gov.br/repositorio/2026/20260127/Jornal/22684-A.pdf',
}
const F_SAO_PAULO: FonteLocal = {
  titulo: 'Prefeitura de São Paulo — calendário de 2026 (Decreto municipal nº 64.862/2025)',
  url: 'https://prefeitura.sp.gov.br/web/gestao/w/calendario_2026',
}
const F_ARACAJU: FonteLocal = {
  titulo: 'Tribunal de Contas de Sergipe — Ato da Presidência nº 72/2025 (calendário de 2026)',
  url: 'https://www.tce.se.gov.br/Atos%20da%20Presidencia/2025/Ato%20da%20Presid%C3%AAncia%2072%20-2025.pdf',
}
const F_SERGIPE: FonteLocal = {
  titulo: 'Governo de Sergipe — feriados e pontos facultativos de 2026',
  url: 'https://www.se.gov.br/agencia/noticias/governo/feriados_2026',
}
const F_PALMAS: FonteLocal = {
  titulo: 'Justiça Federal no Tocantins — feriados de 2026 (com as leis)',
  url: 'https://www.trf1.jus.br/sjto/noticias/justica-federal-no-tocantins-divulga-calendario-oficial-de-feriados-e-pontos-facultativos-para-2026',
}

function def(
  nome: string,
  esfera: EsferaLocal,
  regra: RegraData,
  fonte: FonteLocal,
  fundamento?: string,
): DefinicaoFeriadoLocal {
  return { nome, esfera, regra, fonte, fundamento: fundamento ?? pelaFonte(fonte) }
}

// ─── As 27 capitais, em ordem alfabética da cidade ─────────────────────────────

export const CAPITAIS: readonly Capital[] = [
  {
    slug: 'aracaju',
    cidade: 'Aracaju',
    uf: 'SE',
    estado: 'Sergipe',
    feriados: [
      def('Aniversário de Aracaju', 'municipal', fixa(17, 3), F_ARACAJU),
      def('São João', 'municipal', fixa(24, 6), F_ARACAJU),
      def('Independência de Sergipe', 'estadual', fixa(8, 7), F_SERGIPE),
      def('Nossa Senhora da Conceição', 'municipal', fixa(8, 12), F_ARACAJU),
    ],
  },
  {
    slug: 'belem',
    cidade: 'Belém',
    uf: 'PA',
    estado: 'Pará',
    feriados: [
      def('Aniversário de Belém', 'municipal', fixa(12, 1), F_BELEM),
      def('Corpus Christi', 'municipal', CORPUS_CHRISTI, F_BELEM_CORPUS),
      def('Adesão do Pará à Independência', 'estadual', fixa(15, 8), F_BELEM),
      def('Nossa Senhora da Conceição', 'municipal', fixa(8, 12), F_BELEM),
    ],
  },
  {
    slug: 'belo-horizonte',
    cidade: 'Belo Horizonte',
    uf: 'MG',
    estado: 'Minas Gerais',
    feriados: [
      def('Corpus Christi', 'municipal', CORPUS_CHRISTI, F_BH),
      def('Nossa Senhora da Boa Viagem', 'municipal', fixa(15, 8), F_BH),
      def('Imaculada Conceição', 'municipal', fixa(8, 12), F_BH),
    ],
  },
  {
    slug: 'boa-vista',
    cidade: 'Boa Vista',
    uf: 'RR',
    estado: 'Roraima',
    feriados: [
      def('Dia de São Sebastião', 'municipal', fixa(20, 1), F_BOA_VISTA),
      def('Dia de São Pedro', 'municipal', fixa(29, 6), F_BOA_VISTA),
      def('Aniversário de Boa Vista', 'municipal', fixa(9, 7), F_BOA_VISTA),
      def('Aniversário do Estado de Roraima', 'estadual', fixa(5, 10), F_BOA_VISTA),
    ],
  },
  {
    slug: 'brasilia',
    cidade: 'Brasília',
    uf: 'DF',
    estado: 'Distrito Federal',
    feriados: [
      def(
        'Aniversário de Brasília',
        'distrital',
        fixa(21, 4),
        F_DF,
        'Lei distrital nº 72/1989, art. 1º (no mesmo dia de Tiradentes)',
      ),
      def(
        'Corpus Christi',
        'distrital',
        CORPUS_CHRISTI,
        F_DF,
        'Lei distrital nº 72/1989, art. 1º, parágrafo único',
      ),
      def('Dia do Evangélico', 'distrital', fixa(30, 11), F_DF, 'Lei distrital nº 963/1995'),
    ],
  },
  {
    slug: 'campo-grande',
    cidade: 'Campo Grande',
    uf: 'MS',
    estado: 'Mato Grosso do Sul',
    feriados: [
      def('Criação do Estado de Mato Grosso do Sul', 'estadual', fixa(11, 10), F_CAMPO_GRANDE),
    ],
  },
  {
    slug: 'cuiaba',
    cidade: 'Cuiabá',
    uf: 'MT',
    estado: 'Mato Grosso',
    feriados: [
      def('Fundação de Cuiabá', 'municipal', fixa(8, 4), F_CUIABA),
      def('Corpus Christi', 'municipal', CORPUS_CHRISTI, F_CUIABA),
      def('Nossa Senhora da Conceição', 'municipal', fixa(8, 12), F_CUIABA),
    ],
  },
  {
    slug: 'curitiba',
    cidade: 'Curitiba',
    uf: 'PR',
    estado: 'Paraná',
    feriados: [
      def(
        'Corpus Christi',
        'municipal',
        CORPUS_CHRISTI,
        F_CURITIBA,
        'Decreto Legislativo municipal nº 2.385/2025',
      ),
      def(
        'Nossa Senhora da Luz dos Pinhais',
        'municipal',
        fixa(8, 9),
        F_CURITIBA,
        'Decreto Legislativo municipal nº 2.385/2025',
      ),
    ],
  },
  {
    slug: 'florianopolis',
    cidade: 'Florianópolis',
    uf: 'SC',
    estado: 'Santa Catarina',
    feriados: [
      def(
        'Emancipação política de Florianópolis',
        'municipal',
        fixa(23, 3),
        F_FLORIANOPOLIS,
        'Lei municipal nº 832/1967',
      ),
      def(
        'Corpus Christi',
        'municipal',
        CORPUS_CHRISTI,
        F_FLORIANOPOLIS,
        'Lei municipal nº 832/1967',
      ),
      def(
        'Dia do Estado de Santa Catarina (Data Magna)',
        'estadual',
        { tipo: 'domingo-seguinte', mes: 8, dia: 11 },
        F_SANTA_CATARINA,
        'Lei estadual nº 18.531/2022: o 11 de agosto passa para o domingo seguinte',
      ),
    ],
  },
  {
    slug: 'fortaleza',
    cidade: 'Fortaleza',
    uf: 'CE',
    estado: 'Ceará',
    feriados: [
      def('Dia de São José', 'municipal', fixa(19, 3), F_FORTALEZA, 'Lei municipal nº 8.796/2003'),
      def('Data Magna do Ceará', 'estadual', fixa(25, 3), F_CEARA),
      def(
        'Corpus Christi',
        'municipal',
        CORPUS_CHRISTI,
        F_FORTALEZA,
        'Lei municipal nº 8.796/2003',
      ),
      def(
        'Nossa Senhora da Assunção',
        'municipal',
        fixa(15, 8),
        F_FORTALEZA,
        'Lei municipal nº 8.796/2003',
      ),
    ],
  },
  {
    slug: 'goiania',
    cidade: 'Goiânia',
    uf: 'GO',
    estado: 'Goiás',
    feriados: [
      def(
        'Nossa Senhora Auxiliadora',
        'municipal',
        fixa(24, 5),
        F_GOIANIA,
        'Lei municipal nº 701/1956',
      ),
      def('Corpus Christi', 'municipal', CORPUS_CHRISTI, F_GOIANIA, 'Lei municipal nº 10.361/2019'),
      def(
        'Aniversário de Goiânia',
        'municipal',
        fixa(24, 10),
        F_GOIANIA,
        'Lei municipal nº 6.968/1991',
      ),
    ],
    nota: {
      texto:
        'Goiás não tem feriado estadual para toda a população. A Lei estadual nº 20.756/2020 (art. 269, II) só fecha as repartições do estado em 26/07 (fundação da Cidade de Goiás) e 28/10 (Dia do Servidor Público): a regra vale só para o serviço público estadual, não para empresas e comércio. A Constituição de Goiás não cria feriado.',
      fonte: F_GOIAS_ESTATUTO_SERVIDOR,
    },
  },
  {
    slug: 'joao-pessoa',
    cidade: 'João Pessoa',
    uf: 'PB',
    estado: 'Paraíba',
    feriados: [
      def(
        'São João',
        'municipal',
        fixa(24, 6),
        F_JOAO_PESSOA,
        'Lei municipal nº 13.768/2019, art. 5º, II',
      ),
      def(
        'Data Magna da Paraíba',
        'estadual',
        fixa(5, 8),
        F_JOAO_PESSOA,
        'Lei estadual nº 10.601/2015',
      ),
      def(
        'Nossa Senhora das Neves',
        'municipal',
        fixa(5, 8),
        F_JOAO_PESSOA,
        'Lei municipal nº 13.768/2019, art. 5º, III',
      ),
    ],
  },
  {
    slug: 'macapa',
    cidade: 'Macapá',
    uf: 'AP',
    estado: 'Amapá',
    feriados: [
      def('Aniversário de Macapá', 'municipal', fixa(4, 2), F_MACAPA_ANIVERSARIO),
      def(
        'Dia de São José',
        'estadual',
        fixa(19, 3),
        F_AMAPA_SAO_JOSE,
        'Lei estadual nº 667/2002',
      ),
      def(
        'Dia de Cabralzinho',
        'estadual',
        fixa(15, 5),
        F_AMAPA_CABRALZINHO,
        'Lei estadual nº 2.213/2017',
      ),
      def(
        'Criação do Território Federal do Amapá (data magna)',
        'estadual',
        fixa(13, 9),
        F_AMAPA_CONSTITUICAO,
        'Constituição do Estado do Amapá, art. 355',
      ),
      def('Nossa Senhora da Conceição', 'municipal', fixa(8, 12), F_MACAPA_CONCEICAO),
    ],
  },
  {
    slug: 'maceio',
    cidade: 'Maceió',
    uf: 'AL',
    estado: 'Alagoas',
    feriados: [
      def('Corpus Christi', 'municipal', CORPUS_CHRISTI, F_MACEIO),
      def('São João', 'estadual', fixa(24, 6), F_MACEIO),
      def('Marechal Floriano Peixoto', 'municipal', fixa(29, 6), F_MACEIO),
      def('Nossa Senhora dos Prazeres', 'municipal', fixa(27, 8), F_MACEIO),
      def('Emancipação Política de Alagoas', 'estadual', fixa(16, 9), F_MACEIO),
      def('Dia Estadual do Evangélico', 'estadual', fixa(30, 11), F_MACEIO),
      def('Nossa Senhora da Conceição', 'municipal', fixa(8, 12), F_MACEIO),
    ],
  },
  {
    slug: 'manaus',
    cidade: 'Manaus',
    uf: 'AM',
    estado: 'Amazonas',
    feriados: [
      def(
        'Terça-feira de Carnaval',
        'municipal',
        TERCA_DE_CARNAVAL,
        F_MANAUS,
        'Lei municipal nº 448/1998',
      ),
      def('Corpus Christi', 'municipal', CORPUS_CHRISTI, F_MANAUS, 'Lei municipal nº 970/2006'),
      def(
        'Elevação do Amazonas à categoria de Província',
        'municipal',
        fixa(5, 9),
        F_MANAUS,
        'Lei Orgânica do Município de Manaus, art. 437, I',
      ),
      def(
        'Elevação de Manaus à categoria de Cidade',
        'municipal',
        fixa(24, 10),
        F_MANAUS,
        'Lei Orgânica do Município de Manaus, art. 437, II',
      ),
      def(
        'Nossa Senhora da Conceição',
        'municipal',
        fixa(8, 12),
        F_MANAUS,
        'Lei municipal nº 496/1999',
      ),
    ],
  },
  {
    slug: 'natal',
    cidade: 'Natal',
    uf: 'RN',
    estado: 'Rio Grande do Norte',
    feriados: [
      def('Dia de Santos Reis', 'municipal', fixa(6, 1), F_NATAL),
      def('Corpus Christi', 'municipal', CORPUS_CHRISTI, F_NATAL),
      def('Mártires de Cunhaú e Uruaçu', 'estadual', fixa(3, 10), F_NATAL),
      def('Nossa Senhora da Apresentação', 'municipal', fixa(21, 11), F_NATAL),
    ],
  },
  {
    slug: 'palmas',
    cidade: 'Palmas',
    uf: 'TO',
    estado: 'Tocantins',
    feriados: [
      def('Dia de São José', 'municipal', fixa(19, 3), F_PALMAS),
      def('Aniversário de Palmas', 'municipal', fixa(20, 5), F_PALMAS, 'Lei municipal nº 108/1991'),
      def(
        'Dia do Senhor do Bonfim',
        'estadual',
        fixa(15, 8),
        F_PALMAS,
        'Lei estadual nº 4.509/2024',
      ),
      def(
        'Nossa Senhora da Natividade',
        'estadual',
        fixa(8, 9),
        F_PALMAS,
        'Lei estadual nº 627/1993',
      ),
      def(
        'Criação do Estado do Tocantins',
        'estadual',
        fixa(5, 10),
        F_PALMAS,
        'Lei estadual nº 98/1989',
      ),
    ],
  },
  {
    slug: 'porto-alegre',
    cidade: 'Porto Alegre',
    uf: 'RS',
    estado: 'Rio Grande do Sul',
    feriados: [
      def(
        'Nossa Senhora dos Navegantes',
        'municipal',
        fixa(2, 2),
        F_PORTO_ALEGRE,
        'Lei municipal nº 13.591/2023',
      ),
      def(
        'Corpus Christi',
        'municipal',
        CORPUS_CHRISTI,
        F_PORTO_ALEGRE,
        'Lei municipal nº 4.453/1978',
      ),
      def(
        'Data Magna do Rio Grande do Sul',
        'estadual',
        fixa(20, 9),
        F_PORTO_ALEGRE,
        'Decreto estadual nº 36.180/1995',
      ),
    ],
  },
  {
    slug: 'porto-velho',
    cidade: 'Porto Velho',
    uf: 'RO',
    estado: 'Rondônia',
    feriados: [
      def('Criação e Instalação do Estado de Rondônia', 'estadual', fixa(4, 1), F_PORTO_VELHO),
      def('Instalação do Município de Porto Velho', 'municipal', fixa(24, 1), F_PORTO_VELHO),
      def('Nossa Senhora Auxiliadora', 'municipal', fixa(24, 5), F_PORTO_VELHO),
      def('Criação do Município de Porto Velho', 'municipal', fixa(2, 10), F_PORTO_VELHO),
    ],
  },
  {
    slug: 'recife',
    cidade: 'Recife',
    uf: 'PE',
    estado: 'Pernambuco',
    feriados: [
      def(
        'Data Magna de Pernambuco',
        'estadual',
        fixa(6, 3),
        F_RECIFE,
        'Lei estadual nº 13.835/2009',
      ),
      def('São João', 'municipal', fixa(24, 6), F_RECIFE, 'Lei municipal nº 9.777/1967'),
      def(
        'Nossa Senhora do Carmo',
        'municipal',
        fixa(16, 7),
        F_RECIFE,
        'Lei municipal nº 9.777/1967',
      ),
      def('Nossa Senhora da Conceição', 'municipal', fixa(8, 12), F_RECIFE_TJPE),
    ],
  },
  {
    slug: 'rio-branco',
    cidade: 'Rio Branco',
    uf: 'AC',
    estado: 'Acre',
    feriados: [
      def('Dia do Católico', 'estadual', fixa(20, 1), F_RIO_BRANCO),
      def('Dia do Evangélico', 'estadual', fixa(23, 1), F_RIO_BRANCO),
      def(
        'Dia Internacional da Mulher',
        'estadual',
        fixa(8, 3),
        F_RIO_BRANCO,
        'Lei estadual nº 1.411/2001',
      ),
      def('Aniversário do Estado do Acre', 'estadual', fixa(15, 6), F_RIO_BRANCO),
      def('Dia da Amazônia', 'estadual', fixa(5, 9), F_RIO_BRANCO, 'Lei nº 243/1968'),
      def('Tratado de Petrópolis', 'estadual', fixa(17, 11), F_RIO_BRANCO, 'Lei nº 57/1965'),
      def('Aniversário de Rio Branco', 'municipal', fixa(28, 12), F_RIO_BRANCO),
    ],
  },
  {
    slug: 'rio-de-janeiro',
    cidade: 'Rio de Janeiro',
    uf: 'RJ',
    estado: 'Rio de Janeiro',
    feriados: [
      def('Dia de São Sebastião', 'municipal', fixa(20, 1), F_RIO),
      def(
        'Terça-feira de Carnaval',
        'estadual',
        TERCA_DE_CARNAVAL,
        F_RIO_ALERJ,
        'Lei estadual nº 5.243/2008',
      ),
      def('Dia de São Jorge', 'estadual', fixa(23, 4), F_RIO_ALERJ, 'Lei estadual nº 5.198/2008'),
    ],
  },
  {
    slug: 'salvador',
    cidade: 'Salvador',
    uf: 'BA',
    estado: 'Bahia',
    feriados: [
      def('Corpus Christi', 'municipal', CORPUS_CHRISTI, F_SALVADOR),
      def('São João', 'municipal', fixa(24, 6), F_SALVADOR),
      def('Independência da Bahia', 'estadual', fixa(2, 7), F_SALVADOR),
      def('Nossa Senhora da Conceição da Praia', 'municipal', fixa(8, 12), F_SALVADOR),
    ],
  },
  {
    slug: 'sao-luis',
    cidade: 'São Luís',
    uf: 'MA',
    estado: 'Maranhão',
    feriados: [
      def('Dia de São Pedro', 'municipal', fixa(29, 6), F_SAO_LUIS),
      def('Adesão do Maranhão à Independência', 'estadual', fixa(28, 7), F_SAO_LUIS),
      def(
        'Aniversário de São Luís (Natividade de Nossa Senhora)',
        'municipal',
        fixa(8, 9),
        F_SAO_LUIS,
      ),
      def('Nossa Senhora da Conceição', 'municipal', fixa(8, 12), F_SAO_LUIS),
    ],
  },
  {
    slug: 'sao-paulo',
    cidade: 'São Paulo',
    uf: 'SP',
    estado: 'São Paulo',
    feriados: [
      def('Aniversário de São Paulo', 'municipal', fixa(25, 1), F_SAO_PAULO),
      def('Corpus Christi', 'municipal', CORPUS_CHRISTI, F_SAO_PAULO),
      def('Data Magna do Estado de São Paulo', 'estadual', fixa(9, 7), F_SAO_PAULO),
    ],
  },
  {
    slug: 'teresina',
    cidade: 'Teresina',
    uf: 'PI',
    estado: 'Piauí',
    feriados: [
      def('Corpus Christi', 'estadual', CORPUS_CHRISTI, F_PIAUI),
      def(
        'Aniversário de Teresina',
        'municipal',
        fixa(16, 8),
        F_TERESINA,
        'Lei municipal nº 2.847/1999',
      ),
      def('Dia do Piauí', 'estadual', fixa(19, 10), F_TERESINA, 'Lei estadual nº 176/1937'),
      def(
        'Nossa Senhora da Conceição',
        'municipal',
        fixa(8, 12),
        F_TERESINA,
        'Lei municipal nº 2.847/1999',
      ),
    ],
  },
  {
    slug: 'vitoria',
    cidade: 'Vitória',
    uf: 'ES',
    estado: 'Espírito Santo',
    feriados: [
      def(
        'Nossa Senhora da Penha',
        'estadual',
        PENHA,
        F_ESPIRITO_SANTO,
        'Decreto estadual nº 124-S/2026; em Vitória, também a Lei municipal nº 1.732/1967',
      ),
      def('Corpus Christi', 'municipal', CORPUS_CHRISTI, F_VITORIA, 'Lei municipal nº 1.732/1967'),
      def(
        'Nossa Senhora da Vitória',
        'municipal',
        fixa(8, 9),
        F_VITORIA,
        'Lei municipal nº 1.732/1967',
      ),
    ],
  },
]

function dataDaRegra(regra: RegraData, ano: number): number {
  if (regra.tipo === 'fixa') return Date.UTC(ano, regra.mes - 1, regra.dia)
  if (regra.tipo === 'pascoa') return somarDias(parseIso(calcularPascoa(ano)) as number, regra.dias)
  const base = Date.UTC(ano, regra.mes - 1, regra.dia)
  return somarDias(base, (7 - diaDaSemana(base)) % 7)
}

/** Feriados estaduais e municipais da capital no ano, em ordem de data. */
export function feriadosDaCapital(capital: Capital, ano: number): FeriadoLocal[] {
  if (!Number.isInteger(ano) || ano < ANO_INICIO_FERIADOS_CAPITAIS || ano > ANO_MAX) return []
  return capital.feriados
    .map((f) => {
      const ts = dataDaRegra(f.regra, ano)
      const dow = diaDaSemana(ts)
      return {
        data: paraIso(ts),
        nome: f.nome,
        esfera: f.esfera,
        fundamento: f.fundamento,
        fonte: f.fonte,
        diaSemana: nomeDiaSemana(ts),
        fimDeSemana: dow === 0 || dow === 6,
      }
    })
    .sort((x, y) => x.data.localeCompare(y.data))
}

export function capitalPorSlug(slug: string): Capital | undefined {
  return CAPITAIS.find((c) => c.slug === slug)
}

export interface FeriadoNaCapital {
  capital: Capital
  feriado: FeriadoLocal
}

/**
 * As capitais com feriado estadual ou municipal no dia, em ordem alfabética. Dia que já é
 * feriado nacional devolve lista vazia: a resposta nacional basta (ex.: o 21 de abril de Brasília).
 */
export function feriadosLocaisDoDia(iso: string): FeriadoNaCapital[] {
  const ts = parseIso(iso)
  if (ts === null) return []
  const ano = new Date(ts).getUTCFullYear()
  if (listarFeriados(ano).some((f) => f.data === iso)) return []
  const lista: FeriadoNaCapital[] = []
  for (const capital of CAPITAIS) {
    for (const feriado of feriadosDaCapital(capital, ano)) {
      if (feriado.data === iso) lista.push({ capital, feriado })
    }
  }
  return lista
}
