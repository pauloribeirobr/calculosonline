import type { Metadata } from 'next'
import Link from 'next/link'
import { UpdatedBadge } from '@calculosonline/ui'
import {
  CAPITAIS,
  feriadosDaCapital,
  formatarDataBR,
  type Capital,
  type EsferaLocal,
  type FeriadoLocal,
} from '@calculosonline/core/tempo'
import { buildMetadata } from '@/lib/seo'
import {
  ANOS_FERIADOS,
  FERIADOS_CAPITAIS_ATUALIZACAO,
  FERIADOS_CAPITAIS_PATH,
  FERIADOS_PATH,
  pathDoAno,
} from '@/lib/feriados'
import { Breadcrumbs } from '@/components/common/Breadcrumbs'
import { CategoryIcon } from '@/components/common/CalculatorIcon'
import { PageSeo } from '@/components/seo/PageSeo'

/**
 * Feriados estaduais e municipais das 27 capitais (13/12/2026, possibilidade 1 do Raio-X de
 * 13/12). Os dois primeiros do Bing em "amanhã é feriado" respondem por cidade; no 8 de
 * dezembro o G1 ficou em 5º com "quais capitais terão folga". Os dados e as fontes estão em
 * `packages/core/src/tempo/feriados-capitais.ts`; esta página só os mostra.
 */

const TITULO = 'Feriados Municipais e Estaduais das Capitais 2026 e 2027'
const DESCRICAO =
  'Feriados estaduais e municipais das 27 capitais em 2026 e 2027: data, dia da semana e a lei ou o ato oficial de cada um. Corpus Christi, 8 de dezembro e mais.'

const ROTULO_ESFERA: Record<EsferaLocal, string> = {
  estadual: 'Estadual',
  distrital: 'Distrital',
  municipal: 'Municipal',
}

function dataComDia(f: FeriadoLocal | undefined): string {
  return f ? `${formatarDataBR(f.data)} (${f.diaSemana.replace('-feira', '')})` : '—'
}

function lista(itens: string[]): string {
  if (itens.length <= 1) return itens.join('')
  return `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}`
}

/**
 * Linhas da tabela de uma capital: cada feriado com a data em cada ano publicado. O par nome +
 * esfera identifica o feriado (João Pessoa tem dois no 5 de agosto, um de cada esfera); a ordem
 * é a do primeiro ano, porque um feriado móvel pode trocar de lugar com um fixo no ano seguinte.
 */
function linhas(capital: Capital) {
  const chave = (f: FeriadoLocal) => `${f.nome}|${f.esfera}`
  const porAno = ANOS_FERIADOS.map(
    (ano) => new Map(feriadosDaCapital(capital, ano).map((f) => [chave(f), f])),
  )
  return feriadosDaCapital(capital, ANOS_FERIADOS[0]).map((f) => ({
    feriado: f,
    datas: porAno.map((mapa) => mapa.get(chave(f))),
  }))
}

/**
 * Capitais em que um feriado local aparece, pelo nome ou pela data fixa. As respostas do FAQ
 * saem daqui, para não escrever à mão uma lista que o dado já tem.
 */
function capitaisCom(filtro: (f: FeriadoLocal) => boolean, ano = ANOS_FERIADOS[0]): string[] {
  return CAPITAIS.filter((c) => feriadosDaCapital(c, ano).some(filtro)).map((c) => c.cidade)
}

function montarFaq() {
  const ano = ANOS_FERIADOS[0]
  const corpus = capitaisCom((f) => f.nome === 'Corpus Christi')
  const conceicao = capitaisCom((f) => f.data === `${ano}-12-08`)
  const carnaval = capitaisCom((f) => f.nome === 'Terça-feira de Carnaval')
  const semMunicipal = CAPITAIS.filter((c) => !c.feriados.some((f) => f.esfera === 'municipal'))
  const goiania = CAPITAIS.find((c) => c.slug === 'goiania')
  const deGoiania = goiania
    ? feriadosDaCapital(goiania, ano).map(
        (f) => `${f.nome} (${f.data.slice(8, 10)}/${f.data.slice(5, 7)})`,
      )
    : []
  return [
    {
      question: 'Corpus Christi é feriado em quais capitais?',
      answer: `Pelas fontes oficiais conferidas, Corpus Christi é feriado em ${corpus.length} capitais: ${lista(corpus)}. No resto do país é ponto facultativo do governo federal, e a empresa não é obrigada a dar folga.`,
    },
    {
      question: 'O 8 de dezembro é feriado em quais capitais?',
      answer: `Em ${conceicao.length} capitais, quase sempre como dia de Nossa Senhora da Conceição: ${lista(conceicao)}.`,
    },
    {
      question: 'Carnaval é feriado em alguma capital?',
      answer: `A terça-feira de Carnaval é feriado por lei em ${lista(carnaval)}: no Rio por lei estadual, em Manaus por lei municipal. Nas outras capitais o Carnaval é ponto facultativo.`,
    },
    {
      question: 'Goiás tem feriado estadual?',
      answer: `Não para toda a população. A Lei estadual nº 20.756/2020, o estatuto do servidor, fecha as repartições do estado em 26 de julho (fundação da Cidade de Goiás) e em 28 de outubro (Dia do Servidor Público), mas a regra vale só para o serviço público estadual, não para empresas e comércio. Em Goiânia, os feriados de ${ano} são municipais: ${lista(deGoiania)}.`,
    },
    {
      question: 'Toda capital tem feriado municipal?',
      answer: `Não. Nas fontes conferidas, ${lista(semMunicipal.map((c) => `${c.cidade} só tem feriado ${c.uf === 'DF' ? 'distrital (o Distrito Federal não tem municípios)' : 'estadual'}`))}. A Lei 9.093/1995 limita os feriados religiosos de cada cidade a quatro, contando a Sexta-feira da Paixão.`,
    },
  ]
}

export const metadata: Metadata = buildMetadata({
  title: TITULO,
  description: DESCRICAO,
  keywords: [
    'feriados municipais',
    'feriados estaduais',
    'feriados das capitais',
    'feriado municipal 2027',
    'corpus christi é feriado',
    'feriado 8 de dezembro',
  ],
  path: FERIADOS_CAPITAIS_PATH,
})

export default function FeriadosCapitaisPage() {
  const faq = montarFaq()
  const fontes = [
    ...new Map(
      CAPITAIS.flatMap((c) => [
        ...c.feriados.map((f) => [f.fonte.url, f.fonte.titulo] as const),
        ...(c.nota?.fonte ? [[c.nota.fonte.url, c.nota.fonte.titulo] as const] : []),
      ]),
    ).entries(),
  ].sort((a, b) => a[1].localeCompare(b[1], 'pt-BR'))
  const total = CAPITAIS.reduce((t, c) => t + c.feriados.length, 0)

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-6">
      <PageSeo
        title={TITULO}
        description={DESCRICAO}
        path={FERIADOS_CAPITAIS_PATH}
        breadcrumbs={[
          { name: 'Início', path: '/' },
          { name: 'Feriados', path: FERIADOS_PATH },
          { name: 'Capitais', path: FERIADOS_CAPITAIS_PATH },
        ]}
        faqItems={faq}
      />
      <Breadcrumbs
        jsonLd={false}
        items={[
          { label: 'Início', href: '/' },
          { label: 'Feriados', href: FERIADOS_PATH },
          { label: 'Capitais' },
        ]}
      />

      <header>
        <div className="flex items-start gap-3 md:gap-4">
          <CategoryIcon categoria="tempo" size="xl" />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold leading-tight text-gray-900 md:text-3xl">
              Feriados estaduais e municipais das 27 capitais
            </h1>
            <p className="mt-2 text-sm text-gray-600 md:text-base">
              Além dos 10 feriados nacionais, cada capital tem os do seu estado e os da própria
              cidade. Aqui estão os {total} das 27 capitais, com a data em{' '}
              {ANOS_FERIADOS.join(' e ')} e a lei ou o ato oficial de cada um.
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <UpdatedBadge dataAtualizacao={FERIADOS_CAPITAIS_ATUALIZACAO} />
        </div>
      </header>

      <nav aria-label="Capitais" className="rounded-xl border border-gray-200 bg-white p-4">
        <p className="text-sm font-semibold text-gray-900">Ir para a capital</p>
        <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm" data-testid="indice-capitais">
          {CAPITAIS.map((c) => (
            <li key={c.slug}>
              <a href={`#${c.slug}`} className="text-brand-700 underline">
                {c.cidade} ({c.uf})
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {CAPITAIS.map((c) => (
        <section key={c.slug} id={c.slug} aria-labelledby={`titulo-${c.slug}`}>
          <h2 id={`titulo-${c.slug}`} className="text-lg font-bold text-gray-900">
            Feriados em {c.cidade} ({c.uf})
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table
              className="w-full min-w-[36rem] text-left text-sm"
              data-testid={`tabela-${c.slug}`}
            >
              <thead className="border-b border-gray-200 text-gray-500">
                <tr>
                  <th className="py-2 pr-3 font-medium">Feriado</th>
                  <th className="py-2 pr-3 font-medium">Tipo</th>
                  {ANOS_FERIADOS.map((ano) => (
                    <th key={ano} className="py-2 pr-3 font-medium">
                      {ano}
                    </th>
                  ))}
                  <th className="py-2 font-medium">Lei ou fonte</th>
                </tr>
              </thead>
              <tbody>
                {linhas(c).map(({ feriado, datas }) => (
                  <tr
                    key={`${feriado.nome}-${feriado.esfera}`}
                    className="border-b border-gray-100"
                  >
                    <td className="py-2 pr-3 font-medium text-gray-900">{feriado.nome}</td>
                    <td className="py-2 pr-3">{ROTULO_ESFERA[feriado.esfera]}</td>
                    {datas.map((d, i) => (
                      <td
                        key={ANOS_FERIADOS[i]}
                        className={`py-2 pr-3 font-mono ${d?.fimDeSemana ? 'text-gray-400' : ''}`}
                      >
                        {dataComDia(d)}
                      </td>
                    ))}
                    <td className="py-2">
                      <a
                        href={feriado.fonte.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-brand-700 underline"
                      >
                        {feriado.fundamento.startsWith('Listado em: ')
                          ? 'Fonte oficial'
                          : feriado.fundamento}
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {c.nota && (
            <p className="mt-2 text-xs text-gray-500">
              {c.nota.texto}
              {c.nota.fonte && (
                <>
                  {' '}
                  Fonte:{' '}
                  <a
                    href={c.nota.fonte.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-700 underline"
                  >
                    {c.nota.fonte.titulo}
                  </a>
                  .
                </>
              )}
            </p>
          )}
        </section>
      ))}

      <p className="text-xs text-gray-500">
        Em cinza, as datas que caem no sábado ou no domingo. Datas móveis (Corpus Christi, terça de
        Carnaval, Nossa Senhora da Penha) calculadas a partir da Páscoa.
      </p>

      <section aria-labelledby="o-que-nao-entra" className="prose prose-gray max-w-none">
        <h2 id="o-que-nao-entra">O que esta lista não inclui</h2>
        <ul>
          <li>
            <strong>Os feriados nacionais</strong>, que valem em todas as capitais: estão em{' '}
            {ANOS_FERIADOS.map((ano, i) => (
              <span key={ano}>
                {i > 0 && ' e '}
                <Link href={pathDoAno(ano)}>Feriados {ano}</Link>
              </span>
            ))}
            . Por isso não repetimos aqui a Paixão de Cristo nem o 20 de novembro, que algumas leis
            locais também listam.
          </li>
          <li>
            <strong>Pontos facultativos</strong> de estados e prefeituras, que só dispensam o
            servidor público, e os dias que o estatuto do servidor chama de feriado só para as
            repartições do estado (em Goiás, 26 de julho e 28 de outubro).
          </li>
          <li>
            <strong>Feriados de uma categoria só</strong>, como o Dia do Comerciário, que não fecham
            a cidade.
          </li>
          <li>
            <strong>Mudanças de um ano só</strong>: a prefeitura pode antecipar um feriado ou criar
            outro por decreto (Maceió antecipou o 29 de junho de 2026 para o dia 26). Antes de
            marcar um compromisso, confira o decreto do ano na prefeitura.
          </li>
        </ul>
      </section>

      <section aria-labelledby="perguntas" className="prose prose-gray max-w-none">
        <h2 id="perguntas">Perguntas frequentes</h2>
        {faq.map((item) => (
          <div key={item.question}>
            <h3>{item.question}</h3>
            <p>{item.answer}</p>
          </div>
        ))}
      </section>

      <section aria-labelledby="fontes" className="prose prose-gray max-w-none">
        <h2 id="fontes">Fontes</h2>
        <p>
          Cada feriado foi conferido numa fonte oficial em 13/12/2026 (os do Amapá e a lei de Goiás,
          em 17/12/2026): o decreto ou o calendário da prefeitura, o decreto do governo do estado, a
          Constituição do estado ou, quando a prefeitura não publica a lista, o calendário ou o aviso
          de um tribunal ou do Ministério Público Federal que cita a lei local.
        </p>
        <ul>
          {fontes.map(([url, titulo]) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noopener noreferrer">
                {titulo}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <nav aria-label="Mais sobre feriados" className="border-t border-gray-100 pt-6 text-sm">
        Veja também:{' '}
        {ANOS_FERIADOS.map((ano) => (
          <span key={ano}>
            <Link href={pathDoAno(ano)} className="text-brand-700 underline">
              Feriados nacionais {ano}
            </Link>
            {' · '}
          </span>
        ))}
        <Link href={FERIADOS_PATH} className="text-brand-700 underline">
          Hoje ou amanhã é feriado?
        </Link>
        {' · '}
        <Link href="/calculadora/datas" className="text-brand-700 underline">
          Calculadora de datas
        </Link>
      </nav>
    </div>
  )
}
