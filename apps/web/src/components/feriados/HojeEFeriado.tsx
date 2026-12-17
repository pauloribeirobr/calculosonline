'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import {
  feriadosLocaisDoDia,
  formatarDataExtenso,
  respostaDoDia,
  type RespostaDoDia,
} from '@calculosonline/core/tempo'
import { hojeISO } from '@calculosonline/core/utils'
import { FERIADOS_CAPITAIS_PATH, ehAnoPublicado, pathDoAno, textoFacultativo } from '@/lib/feriados'

/** "Aracaju, Belém e Recife": as capitais com feriado local no dia, sem repetir a cidade. */
function capitaisDoDia(iso: string): string | null {
  const cidades = [...new Set(feriadosLocaisDoDia(iso).map((x) => x.capital.cidade))]
  if (cidades.length === 0) return null
  return cidades.length === 1
    ? cidades[0]!
    : `${cidades.slice(0, -1).join(', ')} e ${cidades[cidades.length - 1]}`
}

/**
 * "Hoje é feriado?", "amanhã é feriado?" e o próximo feriado nacional.
 *
 * **O navegador confere a data de Brasília.** Quem passa `inicial` (o `/feriados`, refeito
 * de hora em hora) entrega a resposta já no HTML, para o robô de busca e o snippet; depois
 * de montar, o componente recalcula com `hojeISO` e troca a resposta se a cópia em cache
 * for de outro dia. Sem `inicial` (as páginas de cada ano, estáticas), o HTML traz só o
 * espaço reservado, porque uma data do dia do build seria a resposta errada.
 *
 * 13/12/2026: diz também em quais capitais hoje ou amanhã é feriado estadual ou municipal
 * (`feriadosLocaisDoDia`, do core), com o link para a página das capitais.
 *
 * 17/12/2026: e quando hoje ou amanhã é ponto facultativo (vésperas de Natal e Ano-Novo a
 * partir das 13h, Carnaval), com a portaria do ano linkada.
 */
export function HojeEFeriado({ inicial = null }: { inicial?: RespostaDoDia | null }) {
  const [estado, setEstado] = useState<RespostaDoDia | null>(inicial)

  useEffect(() => {
    const hoje = hojeISO()
    setEstado((atual) => (atual?.hoje === hoje ? atual : respostaDoDia(hoje)))
  }, [])

  const proximo = estado?.proximo
  // 17/12/2026: a explicação do ponto facultativo, uma vez só, pelo de amanhã ou o de hoje.
  const facultativo = estado ? (estado.facultativoAmanha ?? estado.facultativoHoje) : null
  const locaisHoje = estado ? capitaisDoDia(estado.hoje) : null
  const locaisAmanha = estado ? capitaisDoDia(estado.amanha) : null
  const anoDoProximo = proximo ? Number(proximo.feriado.data.slice(0, 4)) : null

  return (
    <section
      aria-labelledby="hoje-e-feriado"
      aria-live="polite"
      data-testid="hoje-e-feriado"
      className="border-brand-200 bg-brand-50 min-h-[9.5rem] rounded-xl border p-5"
    >
      <h2
        id="hoje-e-feriado"
        className="text-brand-700 text-sm font-semibold uppercase tracking-wide"
      >
        Hoje é feriado? E amanhã?
      </h2>
      {!estado ? (
        <p className="mt-2 text-gray-500">Conferindo a data de hoje…</p>
      ) : (
        <>
          <p className="mt-2 text-xl font-bold text-gray-900" data-testid="resposta-hoje">
            {estado.feriadoHoje
              ? `Sim — hoje é ${estado.feriadoHoje.nome}.`
              : estado.facultativoHoje
                ? `Não, hoje não é feriado nacional: é ${textoFacultativo(estado.facultativoHoje)} (${estado.facultativoHoje.nome}).`
                : 'Não, hoje não é feriado nacional.'}
          </p>
          <p className="mt-1 text-lg font-semibold text-gray-900" data-testid="resposta-amanha">
            {estado.feriadoAmanha
              ? `Amanhã é feriado: ${estado.feriadoAmanha.nome}.`
              : estado.facultativoAmanha
                ? `Amanhã não é feriado nacional: é ${textoFacultativo(estado.facultativoAmanha)} (${estado.facultativoAmanha.nome}).`
                : 'Amanhã não é feriado nacional.'}
          </p>
          {facultativo && (
            <p className="mt-1 text-gray-700" data-testid="ponto-facultativo">
              Ponto facultativo vale para o serviço público federal
              {facultativo.portaria ? (
                <>
                  , pela{' '}
                  <a
                    href={facultativo.fonteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-brand-700 underline"
                  >
                    {facultativo.portaria}
                  </a>
                </>
              ) : (
                <>
                  {' '}
                  (a portaria de {facultativo.data.slice(0, 4)}, que confirma as datas, ainda não
                  saiu)
                </>
              )}
              . A empresa privada não é obrigada a dar folga, e estados e prefeituras decidem o
              expediente dos seus servidores.
            </p>
          )}
          {proximo && (
            <p className="mt-1 text-gray-700" data-testid="proximo-feriado">
              O próximo é <strong>{proximo.feriado.nome}</strong>,{' '}
              {formatarDataExtenso(proximo.feriado.data)} —{' '}
              {proximo.diasAte === 1 ? 'amanhã' : `daqui a ${proximo.diasAte} dias`}.
            </p>
          )}
          {(locaisHoje || locaisAmanha) && (
            <p className="mt-2 text-gray-700" data-testid="feriados-locais">
              {locaisHoje && <>Hoje é feriado estadual ou municipal em {locaisHoje}. </>}
              {locaisAmanha && <>Amanhã é feriado estadual ou municipal em {locaisAmanha}. </>}
              <Link href={FERIADOS_CAPITAIS_PATH} className="text-brand-700 underline">
                Ver os feriados das capitais
              </Link>
              .
            </p>
          )}
          <p className="mt-2 text-xs text-gray-500">
            Hoje é {formatarDataExtenso(estado.hoje)}, pelo horário de Brasília. Feriados estaduais
            e municipais: só os das{' '}
            <Link href={FERIADOS_CAPITAIS_PATH} className="text-brand-700 underline">
              27 capitais
            </Link>
            .
            {anoDoProximo !== null && ehAnoPublicado(anoDoProximo) && (
              <>
                {' '}
                <Link href={pathDoAno(anoDoProximo)} className="text-brand-700 underline">
                  Ver todos os feriados de {anoDoProximo}
                </Link>
                .
              </>
            )}
          </p>
        </>
      )}
    </section>
  )
}
