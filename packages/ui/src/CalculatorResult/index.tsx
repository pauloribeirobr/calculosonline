'use client'

import { useEffect, useId, useState, type Ref } from 'react'
import {
  ArrowUpTrayIcon,
  BookmarkIcon,
  ChevronDownIcon,
  DocumentDuplicateIcon,
  ExclamationTriangleIcon,
  PencilSquareIcon,
  TrashIcon,
} from '@heroicons/react/24/outline'
import { CheckCircleIcon, CheckIcon } from '@heroicons/react/20/solid'
import type { ItemDetalhamento, ResultadoCalculo } from '@calculosonline/core'
import { cn } from '../utils/cn'
import { useCopiarValor } from '../utils/copiar'

/** O que foi copiado (F70): o valor grande do resultado ou uma linha do detalhamento. */
export type AlvoCopia = 'resultado' | 'linha'

export type CalculatorResultFormato =
  | 'currency'
  | 'percent'
  | 'number'
  | 'integer'
  | 'kcal'
  | ((v: number) => string)

export interface CalculatorResultProps {
  resultado: ResultadoCalculo<unknown>
  /** Formatação do valor headline. `currency` por padrão. */
  formato?: CalculatorResultFormato
  titulo?: string
  /** Nome da calculadora pra compor a mensagem de compartilhamento (ex. "13º Salário"). */
  nomeCalculadora?: string | undefined
  /** Link com os valores do cálculo (base64) — presente só ativa o botão "Compartilhar via WhatsApp". */
  shareUrl?: string | undefined
  /** Chamado ao clicar em compartilhar, antes de abrir o WhatsApp (ex. para registrar analytics). */
  onShareClick?: (() => void) | undefined
  /**
   * Persiste o cálculo (IndexedDB, F37) — presente só ativa o botão "Salvar
   * cálculo". O componente só cuida do estado visual (salvando/salvo/erro);
   * quem chama decide onde/como guardar.
   */
  onSalvarCalculo?: (() => Promise<void>) | undefined
  /**
   * `true` quando o `resultado` atual já corresponde a um cálculo salvo
   * (ex.: aberto via "Abrir" em `/meus-calculos`) — troca o botão "Salvar
   * cálculo" por um indicador "Cálculo salvo" + botão "Excluir". Editar o
   * formulário e recalcular volta ao estado normal (é outro cálculo).
   */
  salvo?: boolean | undefined
  /** Remove o cálculo salvo (IndexedDB, F37) — presente só ativa "Excluir". */
  onExcluirCalculo?: (() => Promise<void>) | undefined
  /**
   * Volta ao formulário para alterar os valores (F59) — presente só ativa o
   * botão "Editar cálculo". Quem chama decide quando ele faz sentido: hoje,
   * só na abertura de um cálculo salvo ou compartilhado, em que a página já
   * chega rolada até aqui e o formulário ficou para trás.
   */
  onEditarCalculo?: (() => void) | undefined
  /**
   * Chamado depois de copiar um valor (F70), para registrar em analytics. O
   * valor grande e as linhas do detalhamento copiam ao clicar em qualquer
   * caso; o callback só diz o quê (`alvo`) e de qual linha (`descricao`).
   */
  onCopiar?: ((alvo: AlvoCopia, descricao: string) => void) | undefined
  /** Chamado quando a pessoa abre "Confira este cálculo na sua calculadora" (F107). */
  onAbrirConferencia?: (() => void) | undefined
  /**
   * Ref da região do resultado, para quem abre a página conseguir levar
   * scroll **e foco** até aqui (F59). A região é `tabIndex={-1}`: focável por
   * código, fora da ordem de Tab. Rolar sem mover o foco deixaria quem navega
   * por teclado ou leitor de tela parado no topo — a tela anda, o cursor não.
   */
  ref?: Ref<HTMLDivElement> | undefined
}

function formatarValor(valor: number, formato: CalculatorResultFormato = 'currency'): string {
  if (typeof formato === 'function') return formato(valor)
  if (formato === 'currency') {
    return valor
      .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
      .replace(/\u00a0/g, ' ')
  }
  if (formato === 'percent') return `${valor.toFixed(2)}%`
  if (formato === 'integer') return valor.toLocaleString('pt-BR', { maximumFractionDigits: 0 })
  if (formato === 'kcal') {
    return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} kcal`
  }
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
}

function corNatureza(tipo: ItemDetalhamento['tipo']) {
  return {
    credito: 'text-result-positive',
    debito: 'text-result-negative',
    neutro: 'text-gray-700',
  }[tipo]
}

/** Prefixo (+)/(-) por linha — só nos itens que entram na soma (crédito/débito). */
function sinalNatureza(tipo: ItemDetalhamento['tipo']): string {
  return { credito: '+ ', debito: '− ', neutro: '' }[tipo]
}

type FormatoItem = 'currency' | 'percent' | 'number' | 'kg' | 'meter' | 'kcal' | 'gram' | 'empty'

function normalizarDescricao(descricao: string): string {
  return descricao
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

function inferirFormatoItem(item: ItemDetalhamento): FormatoItem {
  const titulo = normalizarDescricao(item.descricao)
  const natureza = item.tipo

  if (item.valor === 0 && natureza === 'neutro' && !item.formula) return 'empty'
  if (titulo.includes('aliquota')) return natureza === 'neutro' ? 'percent' : 'currency'
  if (titulo.includes('cet')) return 'percent'
  if (titulo.includes('taxa') && titulo.includes('efetiva')) return 'percent'
  if (titulo.includes('margem')) return 'percent'
  if (titulo.includes('rentabilidade') || titulo.includes('markup')) return 'percent'
  if (titulo === 'imc') return 'number'
  if (titulo === 'peso' || titulo.includes('peso ideal')) return 'kg'
  if (titulo === 'altura') return 'meter'
  if (titulo.includes('tmb') || titulo.includes('tdee') || titulo.includes('meta')) return 'kcal'
  if (titulo.includes('proteina') || titulo.includes('carboidrato') || titulo.includes('gordura')) {
    return 'gram'
  }
  return 'currency'
}

function formatarItem(item: ItemDetalhamento): string {
  // Texto pronto do cálculo ganha da inferência. A inferência abaixo chuta
  // pelo nome da linha e **assume moeda quando não reconhece** — regra que
  // funcionou enquanto tudo aqui era dinheiro e que viraria "R$ 265,00" num
  // "Dias corridos: 265". Ver `valorTexto` em `types.ts` (F68).
  if (item.valorTexto !== undefined) return item.valorTexto

  const formato = inferirFormatoItem(item)
  if (formato === 'empty') return ''
  if (formato === 'percent') return `${item.valor.toLocaleString('pt-BR')}%`
  if (formato === 'number') return item.valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })
  if (formato === 'kg')
    return `${item.valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`
  if (formato === 'meter')
    return `${item.valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} m`
  if (formato === 'kcal')
    return `${item.valor.toLocaleString('pt-BR', { maximumFractionDigits: 0 })} kcal`
  if (formato === 'gram')
    return `${item.valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} g`
  return item.valor
    .toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
    .replace(/\u00a0/g, ' ')
}

function buildWhatsAppShareHref(
  shareUrl: string,
  nomeCalculadora: string | undefined,
  valorHeadline: number,
  formato: CalculatorResultFormato | undefined,
): string {
  const nome = nomeCalculadora ?? 'este cálculo'
  const valor = formatarValor(valorHeadline, formato)
  const mensagem = `Calculei ${nome}: ${valor} — confira ou refaça com seus valores: ${shareUrl}`
  return `https://wa.me/?text=${encodeURIComponent(mensagem)}`
}

type EstadoSalvar = 'idle' | 'salvando' | 'salvo' | 'erro'

export function CalculatorResult({
  resultado,
  formato,
  titulo,
  nomeCalculadora,
  shareUrl,
  onShareClick,
  onSalvarCalculo,
  salvo = false,
  onExcluirCalculo,
  onEditarCalculo,
  onCopiar,
  onAbrirConferencia,
  ref,
}: CalculatorResultProps) {
  const [conferenciaAberta, setConferenciaAberta] = useState(false)
  const [estadoSalvar, setEstadoSalvar] = useState<EstadoSalvar>(salvo ? 'salvo' : 'idle')
  const [excluindo, setExcluindo] = useState(false)
  const { copiado, copiar } = useCopiarValor()
  const dicaCopiarId = useId()

  async function handleCopiar(chave: string, texto: string, alvo: AlvoCopia, descricao: string) {
    if (await copiar(chave, texto)) onCopiar?.(alvo, descricao)
  }

  // Novo cálculo (resultado trocou de referência) reseta o botão de salvar —
  // exceto quando `salvo` já vem `true` junto (aberto via cálculo salvo).
  useEffect(() => {
    setEstadoSalvar(salvo ? 'salvo' : 'idle')
  }, [resultado, salvo])

  async function handleSalvar() {
    if (!onSalvarCalculo) return
    setEstadoSalvar('salvando')
    try {
      await onSalvarCalculo()
      setEstadoSalvar('salvo')
    } catch {
      setEstadoSalvar('erro')
    }
  }

  async function handleExcluir() {
    if (!onExcluirCalculo) return
    setExcluindo(true)
    try {
      await onExcluirCalculo()
    } catch {
      // IndexedDB raramente falha aqui — deixa o usuário tentar de novo.
    } finally {
      setExcluindo(false)
    }
  }

  const evolucao = resultado.evolucao
  const conferencia = resultado.conferencia
  const temPotencia = conferencia?.some((p) => p.contas?.some((c) => c.includes(' ^ ')))
  const textoHeadline = resultado.resultadoTexto ?? formatarValor(resultado.resultado, formato)

  return (
    <div
      ref={ref}
      tabIndex={-1}
      className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
      role="region"
      aria-label="Resultado do cálculo"
    >
      <div className="bg-brand-600 px-6 py-5 text-white">
        {/*
          O rótulo do próprio resultado ganha do genérico da página: só o
          cálculo sabe o que o headline virou quando a modalidade muda o
          sentido do número (ver `rotuloResultado` em `types.ts`).
        */}
        {(resultado.rotuloResultado ?? titulo) && (
          <p className="mb-1 text-sm font-medium opacity-80">
            {resultado.rotuloResultado ?? titulo}
          </p>
        )}
        {/*
          `resultadoTexto` cobre o headline que não é uma quantidade — uma data
          ("1 de abril de 2026") ou um número que só faz sentido com a unidade
          ("265 dias"). Ver `types.ts` (F68).
        */}
        {/*
          F70 — o valor grande copia ao clicar. O Clarity mostrou cliques nele
          (e nas linhas do detalhamento) que não faziam nada; copiar é o que a
          pessoa mais provavelmente queria, e o `result_copied` no GA4 diz se
          a hipótese se sustenta. Copia o texto exibido, igual ao da tela.
        */}
        <p aria-live="polite">
          <button
            type="button"
            onClick={() => handleCopiar('resultado', textoHeadline, 'resultado', resultado.rotuloResultado ?? titulo ?? 'Resultado')}
            aria-describedby={dicaCopiarId}
            title="Copiar valor"
            className="group -mx-1.5 inline-flex max-w-full cursor-copy items-center gap-2 rounded-md px-1.5 text-left transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
          >
            <span className="text-result-lg font-semibold tabular-nums tracking-normal">
              {textoHeadline}
            </span>
            {copiado === 'resultado' ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium">
                <CheckIcon className="h-4 w-4" aria-hidden /> Copiado
              </span>
            ) : (
              <DocumentDuplicateIcon
                className="h-5 w-5 shrink-0 opacity-60 transition-opacity group-hover:opacity-100"
                aria-hidden
              />
            )}
          </button>
        </p>
        {/*
          Calculadora sem tabela legislativa manda `dataReferencia` vazia (a de
          datas, F68) — e aí o rótulo "Tabelas:" sozinho não significa nada.
        */}
        {resultado.dataReferencia && (
          <div className="mt-2 flex flex-wrap gap-3 text-xs opacity-75">
            <span>Tabelas: {resultado.dataReferencia}</span>
          </div>
        )}
      </div>

      {resultado.avisos && resultado.avisos.length > 0 && (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-3">
          {resultado.avisos.map((aviso, i) => (
            <p key={i} className="flex items-start gap-1 text-xs text-amber-800">
              <ExclamationTriangleIcon className="h-3.5 w-3.5 shrink-0" aria-hidden /> {aviso}
            </p>
          ))}
        </div>
      )}

      <div className="divide-y divide-gray-100">
        <p className="px-4 py-3 text-sm font-medium text-gray-700">Detalhamento do cálculo</p>

        <ul
          id="detalhamento-lista"
          className="space-y-1 px-4 py-2"
          role="list"
          aria-label="Detalhamento linha a linha"
        >
          {resultado.detalhamento.map((item, i) => {
            const valorFormatado = formatarItem(item)
            const descricao = (
              <span className="flex-1 pr-4 text-sm text-gray-600">
                {item.descricao}
                {item.formula && (
                  <span className="ml-1 font-mono text-xs text-gray-400">({item.formula})</span>
                )}
              </span>
            )

            // Linha sem valor (subtítulo de grupo) não tem o que copiar.
            if (!valorFormatado) {
              return (
                <li key={i} className="flex items-baseline justify-between py-1">
                  {descricao}
                </li>
              )
            }

            const chave = `linha-${i}`
            return (
              <li key={i}>
                {/*
                  F70 — a linha inteira copia o valor (sem o sinal + / −, que
                  não cola como número numa planilha). O ícone só aparece no
                  hover para não poluir a lista; o "✓" confirma a cópia.
                */}
                <button
                  type="button"
                  onClick={() => handleCopiar(chave, valorFormatado, 'linha', item.descricao)}
                  aria-describedby={dicaCopiarId}
                  title="Copiar valor"
                  className="group -mx-1.5 flex w-[calc(100%+0.75rem)] cursor-copy items-baseline justify-between rounded px-1.5 py-1 text-left transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  {descricao}
                  <span className="inline-flex items-baseline gap-1.5">
                    {copiado === chave ? (
                      <CheckIcon className="h-3.5 w-3.5 self-center text-brand-600" aria-hidden />
                    ) : (
                      <DocumentDuplicateIcon
                        className="h-3.5 w-3.5 self-center text-gray-400 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
                        aria-hidden
                      />
                    )}
                    <span className={cn('text-sm font-medium tabular-nums', corNatureza(item.tipo))}>
                      {sinalNatureza(item.tipo)}
                      {valorFormatado}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      {/* Descrição dos botões de copiar e o aviso de cópia para leitor de tela (F70). */}
      <span id={dicaCopiarId} className="sr-only">
        Clique para copiar o valor
      </span>
      <span role="status" className="sr-only">
        {copiado ? 'Valor copiado' : ''}
      </span>

      {/*
        Fechada por padrão: um financiamento de 35 anos tem 420 linhas, e o
        detalhamento acima já responde quem só quer o total. Rola dentro da
        própria caixa (cabeçalho fixo), para não empurrar a página nem estourar
        a largura no celular (F86).
      */}
      {evolucao && evolucao.linhas.length > 0 && (
        <details className="group border-t border-gray-100">
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-brand-700 hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
            <span>
              {evolucao.titulo}
              <span className="ml-1 font-normal text-gray-500">
                ({evolucao.linhas.length}{' '}
                {evolucao.linhas.length === 1 ? 'linha' : 'linhas'})
              </span>
            </span>
            <ChevronDownIcon
              className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          <div className="max-h-96 overflow-auto border-t border-gray-100">
            <table className="w-full border-separate border-spacing-0 text-xs tabular-nums sm:text-sm">
              {/* z-[1]: sem ele, a 1ª coluna fixa do corpo cobre o título "Mês" ao rolar. Abaixo do z-10 do menu do site. */}
              <thead className="sticky top-0 z-[1] bg-gray-50 text-gray-600">
                <tr>
                  {evolucao.colunas.map((coluna) => (
                    <th
                      key={coluna.chave}
                      scope="col"
                      className="whitespace-nowrap bg-gray-50 px-2 py-2 text-right font-medium first:sticky first:-left-px first:z-10 first:text-left sm:px-3"
                    >
                      {coluna.rotulo}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-gray-700">
                {evolucao.linhas.map((linha, i) => (
                  <tr key={i}>
                    {evolucao.colunas.map((coluna) => (
                      <td
                        key={coluna.chave}
                        // Mês/parcela fixo à esquerda: no celular a tabela
                        // rola para o lado e a linha perderia a referência.
                        // `border-separate` na tabela: com `collapse`, a célula
                        // fixa deixa vazar o texto que passa por baixo dela.
                        className="whitespace-nowrap border-b border-gray-100 px-2 py-1.5 text-right first:sticky first:-left-px first:bg-white first:text-left sm:px-3"
                      >
                        {formatarValor(linha[coluna.chave] ?? 0, coluna.formato ?? 'currency')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      {/* Ideia que veio do Recibo Fácil (F107): a conta escrita do jeito que se digita. */}
      {conferencia && conferencia.length > 0 && (
        <details
          className="group border-t border-gray-100"
          onToggle={(e) => {
            setConferenciaAberta(e.currentTarget.open)
            if (e.currentTarget.open) onAbrirConferencia?.()
          }}
        >
          <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-brand-700 hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
            <span>Confira este cálculo na sua calculadora</span>
            <ChevronDownIcon
              className="h-4 w-4 shrink-0 transition-transform group-open:rotate-180"
              aria-hidden
            />
          </summary>
          {/* Só monta aberto: os valores repetem os do detalhamento, e a lista chega a 25 contas. */}
          {conferenciaAberta && (
            <ol
              className="space-y-3 border-t border-gray-100 px-4 py-3 text-sm text-gray-600"
              aria-label="Passo a passo na calculadora"
            >
              {conferencia.map((passo, i) => (
                <li key={i}>
                  <p>
                    <strong className="font-medium text-gray-900">
                      {i + 1}. {passo.titulo}.
                    </strong>{' '}
                    {passo.texto}
                  </p>
                  {passo.contas?.map((linha, j) => (
                    <p
                      key={j}
                      className="mt-1 break-words rounded bg-gray-50 px-2 py-1 font-mono text-[13px] tabular-nums text-gray-800"
                    >
                      {linha}
                    </p>
                  ))}
                </li>
              ))}
            </ol>
          )}
          {conferenciaAberta && temPotencia && (
            <p className="px-4 pb-3 text-xs text-gray-500">
              O sinal ^ é a tecla de potência (xʸ) da calculadora científica. No celular, ela costuma
              aparecer ao virar a tela de lado.
            </p>
          )}
        </details>
      )}

      <div className="border-t border-gray-100 bg-gray-50 px-4 py-3">
        {/*
          Aritmética de data e de hora não tem base legal, e inventar uma seria
          o oposto do que o selo existe para fazer. Quando `fonteJuridica` vem
          vazia sobra só a `baseCalculo`, que continua explicando a conta.
        */}
        {resultado.fonteJuridica && (
          <p className="text-xs text-gray-500">
            <strong>Base legal:</strong> {resultado.fonteJuridica}
          </p>
        )}
        <p className={cn('text-xs text-gray-400', resultado.fonteJuridica && 'mt-0.5')}>
          {resultado.baseCalculo}
        </p>
      </div>

      {(shareUrl || onSalvarCalculo || onExcluirCalculo || onEditarCalculo) && (
        <div className="flex flex-wrap items-center gap-2 border-t border-gray-100 px-4 py-3">
          {/* Primeiro da barra: é a ação de quem acabou de chegar aqui vindo de
              um cálculo salvo, e a única que não depende de nada ter sido
              salvo ou compartilhado antes. */}
          {onEditarCalculo && (
            <button
              type="button"
              onClick={onEditarCalculo}
              className="inline-flex items-center gap-2 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50"
            >
              <PencilSquareIcon className="h-4 w-4" aria-hidden /> Editar cálculo
            </button>
          )}

          {shareUrl && (
            <a
              href={buildWhatsAppShareHref(shareUrl, nomeCalculadora, resultado.resultado, formato)}
              target="_blank"
              rel="noopener noreferrer"
              onClick={onShareClick}
              className="inline-flex items-center gap-2 rounded-md border border-green-200 bg-green-50 px-3 py-2 text-sm font-medium text-green-700 transition-colors hover:bg-green-100"
            >
              <ArrowUpTrayIcon className="h-4 w-4" aria-hidden /> Compartilhar via WhatsApp
            </a>
          )}

          {estadoSalvar === 'salvo' ? (
            <>
              {/* Status, não ação — sem borda/fundo de botão, pra não parecer
                  clicável ao lado de "Compartilhar"/"Excluir" de verdade. */}
              <span className="inline-flex items-center gap-1.5 py-2 text-sm font-medium text-gray-500">
                <CheckCircleIcon className="h-4 w-4 text-brand-600" aria-hidden /> Cálculo salvo
              </span>
              {onExcluirCalculo && (
                <button
                  type="button"
                  onClick={handleExcluir}
                  disabled={excluindo}
                  className="inline-flex items-center gap-1.5 rounded-md px-2 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 disabled:cursor-default disabled:opacity-70"
                >
                  <TrashIcon className="h-4 w-4" aria-hidden />
                  {excluindo ? 'Excluindo…' : 'Excluir'}
                </button>
              )}
            </>
          ) : (
            onSalvarCalculo && (
              <button
                type="button"
                onClick={handleSalvar}
                disabled={estadoSalvar === 'salvando'}
                className="inline-flex items-center gap-2 rounded-md border border-brand-200 bg-brand-50 px-3 py-2 text-sm font-medium text-brand-700 transition-colors hover:bg-brand-100 disabled:cursor-default disabled:opacity-90"
              >
                <BookmarkIcon className="h-4 w-4" aria-hidden />
                {estadoSalvar === 'salvando'
                  ? 'Salvando…'
                  : estadoSalvar === 'erro'
                    ? 'Erro ao salvar — tentar de novo'
                    : 'Salvar cálculo'}
              </button>
            )
          )}
        </div>
      )}
    </div>
  )
}
