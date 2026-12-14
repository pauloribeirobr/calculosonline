import type { Metadata } from 'next'
import Link from 'next/link'
import { UpdatedBadge } from '@calculosonline/ui'
import { listarFeriados, diasUteisPorMes, respostaDoDia } from '@calculosonline/core/tempo'
import { hojeISO } from '@calculosonline/core/utils'
import { buildMetadata } from '@/lib/seo'
import {
  ANOS_FERIADOS,
  FERIADOS_CAPITAIS_PATH,
  FERIADOS_ENTRADA_ATUALIZACAO,
  FERIADOS_PATH,
  descricaoDoDia,
  h1DoDia,
  pathDoAno,
  tituloDoDia,
} from '@/lib/feriados'
import { Breadcrumbs } from '@/components/common/Breadcrumbs'
import { CategoryIcon } from '@/components/common/CalculatorIcon'
import { PageSeo } from '@/components/seo/PageSeo'
import { ItemListJsonLd } from '@/components/seo/JsonLd'
import { HojeEFeriado } from '@/components/feriados/HojeEFeriado'

/**
 * Entrada de `feriados` (74K/KD 25) e `hoje é feriado` (110K/KD 29). Não
 * repete a lista de um ano — isso é a página do ano, e duas páginas com a
 * mesma tabela dividiriam o sinal. Aqui a resposta é a do dia, calculada no
 * navegador, e a escolha do ano.
 *
 * 27/11/2026: título, descrição, H1 e o quadro do topo respondem também "amanhã é feriado?".
 * No BWT da semana de 20/11 a página teve 1.036 impressões e 1 clique na posição 8, com
 * "amanhã é feriado nacional", "feriado amanhã", "feriado essa semana", "hoje é feriado?".
 *
 * 13/12/2026: a resposta do dia vem no HTML do servidor (título com a data de amanhã,
 * descrição, H1 e o quadro), e a página é refeita de hora em hora. Antes o robô recebia
 * "Conferindo a data de hoje…", e ~1.300 impressões de "amanhã é feriado" no Bing deram 0
 * cliques (Raio-X de 13/12, proposta 1). O quadro continua conferindo a data no navegador.
 *
 * 13/12/2026 (possibilidade 1 do mesmo Raio-X): o quadro diz também em quais capitais hoje ou
 * amanhã é feriado estadual ou municipal, e o texto linka `/feriados/capitais`.
 */

export const revalidate = 3600

/** Usada quando a data não se resolve (não deveria acontecer). */
const TITULO_FIXO = 'Hoje ou Amanhã é Feriado? Feriados Nacionais 2026 e 2027'
const DESCRICAO_FIXA =
  'Veja se hoje ou amanhã é feriado nacional e quantos dias faltam para o próximo. Calendário completo de 2026 e 2027, com a lei de cada data e os dias úteis do ano.'

function textosDoDia() {
  const resposta = respostaDoDia(hojeISO())
  return {
    resposta,
    titulo: resposta ? tituloDoDia(resposta) : TITULO_FIXO,
    descricao: resposta ? descricaoDoDia(resposta) : DESCRICAO_FIXA,
    h1: resposta ? h1DoDia(resposta) : 'Feriados nacionais: hoje ou amanhã é feriado?',
  }
}

export function generateMetadata(): Metadata {
  const { titulo, descricao } = textosDoDia()
  return buildMetadata({
    title: titulo,
    description: descricao,
    keywords: [
      'feriados',
      'hoje é feriado',
      'amanhã é feriado',
      'feriado amanhã',
      'feriado essa semana',
      'próximo feriado',
      'feriados nacionais',
    ],
    path: FERIADOS_PATH,
  })
}

export default function FeriadosPage() {
  const { resposta, titulo, descricao, h1 } = textosDoDia()
  const anos = ANOS_FERIADOS.map((ano) => ({
    ano,
    feriados: listarFeriados(ano).length,
    emDiaUtil: listarFeriados(ano).filter((f) => !f.fimDeSemana).length,
    diasUteis: diasUteisPorMes(ano, 'nacionais').reduce((t, m) => t + m.diasUteis, 0),
  }))

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-6">
      <PageSeo
        title={titulo}
        description={descricao}
        path={FERIADOS_PATH}
        breadcrumbs={[
          { name: 'Início', path: '/' },
          { name: 'Feriados', path: FERIADOS_PATH },
        ]}
      />
      <ItemListJsonLd
        items={anos.map((a) => ({
          name: `Feriados nacionais ${a.ano}`,
          path: pathDoAno(a.ano),
        }))}
      />
      <Breadcrumbs jsonLd={false} items={[{ label: 'Início', href: '/' }, { label: 'Feriados' }]} />

      <header>
        <div className="flex items-start gap-3 md:gap-4">
          <CategoryIcon categoria="tempo" size="xl" />
          <div className="min-w-0">
            <h1 className="text-2xl font-bold leading-tight text-gray-900 md:text-3xl">{h1}</h1>
            <p className="mt-2 text-sm text-gray-600 md:text-base">
              Feriados nacionais: se hoje ou amanhã é feriado, quando é o próximo e o calendário
              completo de cada ano, com a lei que cria cada data.
            </p>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <UpdatedBadge dataAtualizacao={FERIADOS_ENTRADA_ATUALIZACAO} />
        </div>
      </header>

      <HojeEFeriado inicial={resposta} />

      <section aria-labelledby="por-ano">
        <h2 id="por-ano" className="text-lg font-bold text-gray-900">
          Calendário por ano
        </h2>
        <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {anos.map((a) => (
            <li key={a.ano}>
              <Link
                href={pathDoAno(a.ano)}
                className="hover:border-brand-300 block rounded-lg border border-gray-200 bg-white p-4 transition-all hover:shadow-sm"
              >
                <span className="block font-semibold text-gray-900">Feriados {a.ano}</span>
                <span className="mt-1 block text-sm text-gray-600">
                  {a.feriados} feriados nacionais, {a.emDiaUtil} em dia útil · {a.diasUteis} dias
                  úteis no ano
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="prose prose-gray max-w-none">
        <h2>Feriado nacional, ponto facultativo e feriado local</h2>
        <p>
          <strong>Feriado nacional</strong> é o que está em lei federal e vale no país inteiro. São
          10 por ano desde 2024, quando o 20 de novembro (Dia Nacional de Zumbi e da Consciência
          Negra) passou a ser feriado nacional.
        </p>
        <p>
          <strong>Ponto facultativo</strong>, como o Carnaval e o Corpus Christi, é a dispensa dos
          servidores federais definida todo ano em portaria. A empresa privada não é obrigada a
          seguir.
        </p>
        <p>
          <strong>Feriados estaduais e municipais</strong> valem só no estado ou na cidade que os
          criou. Os das 27 capitais, com a lei de cada um, estão em{' '}
          <Link href={FERIADOS_CAPITAIS_PATH}>feriados estaduais e municipais das capitais</Link>.
        </p>
        <p>
          Precisa contar um prazo em dias úteis? A{' '}
          <Link href="/calculadora/datas">calculadora de datas</Link> já desconta os feriados
          nacionais.
        </p>
      </section>
    </div>
  )
}
