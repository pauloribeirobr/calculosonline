'use client'

import { z } from 'zod'
import { CalculatorForm } from '@calculosonline/ui'
import { calcularMargemLucro } from '@calculosonline/core/negocios'
import {
  QUICK_ADD_MARGEM,
  QUICK_ADD_MARKUP,
  QUICK_ADD_CUSTO_VENDA,
  QUICK_ADD_SALARIO,
  QUICK_ADD_TAXA_VENDA,
} from '@/lib/quickAddPresets'
import type { FormProps } from './types'

const schema = z.object({
  custoTotal: z.number().positive('Custo deve ser positivo').default(0),
  modo: z.enum(['preco', 'markup', 'margem']).default('preco'),
  precoVenda: z.number().min(0).default(0),
  markupPercent: z.number().min(0).default(0),
  margemDesejadaPercent: z.number().min(0).max(99.99).default(0),
  // F106: opcionais. Link ou histórico de antes não os traz, e o zero mantém a conta.
  taxaVendaPercent: z.number().min(0).max(99.99, 'A taxa deve ser menor que 100%').default(0),
  frete: z.number().min(0).default(0),
  embalagem: z.number().min(0).default(0),
  outrosCustos: z.number().min(0).default(0),
})

export function MargemLucroForm({
  onResult,
  onError,
  isLoading,
  sharedData,
  autoSubmit,
}: FormProps) {
  function handleSubmit(data: z.infer<typeof schema>) {
    const params: Parameters<typeof calcularMargemLucro>[0] = {
      custoTotal: data.custoTotal,
      frete: data.frete,
      embalagem: data.embalagem,
      outrosCustos: data.outrosCustos,
      taxaVendaPercent: data.taxaVendaPercent,
    }
    if (data.modo === 'preco') params.precoVenda = data.precoVenda
    if (data.modo === 'markup') params.markupPercent = data.markupPercent
    if (data.modo === 'margem') params.margemDesejadaPercent = data.margemDesejadaPercent
    const r = calcularMargemLucro(params)
    if (r.sucesso) onResult(r.dados, data)
    else onError?.(r.erros)
  }

  return (
    <CalculatorForm
      schema={schema}
      fields={{
        custoTotal: {
          label: 'Custo do produto ou serviço',
          prefix: 'R$',
          type: 'currency',
          hint: 'Quanto você gasta para comprar, produzir ou fazer',
          quickAdd: QUICK_ADD_SALARIO,
        },
        modo: {
          label: 'Calcular a partir de',
          type: 'select',
          options: [
            { value: 'preco', label: 'Preço de venda (calcular margem)' },
            { value: 'margem', label: 'Margem desejada (calcular preço)' },
            { value: 'markup', label: 'Markup desejado (calcular preço)' },
          ],
        },
        precoVenda: {
          label: 'Preço de venda',
          prefix: 'R$',
          type: 'currency',
          showWhen: (v) => v.modo === 'preco',
          quickAdd: QUICK_ADD_SALARIO,
        },
        margemDesejadaPercent: {
          label: 'Margem desejada',
          suffix: '%',
          hint: 'O lucro como parte do preço de venda',
          showWhen: (v) => v.modo === 'margem',
          quickAdd: QUICK_ADD_MARGEM,
        },
        markupPercent: {
          label: 'Markup desejado',
          suffix: '%',
          hint: 'O lucro como parte do custo',
          showWhen: (v) => v.modo === 'markup',
          quickAdd: QUICK_ADD_MARKUP,
        },
        taxaVendaPercent: {
          label: 'Taxa da maquininha ou da plataforma (opcional)',
          suffix: '%',
          hint: 'Cobrada sobre o preço: cartão, loja on-line ou aplicativo de entrega',
          quickAdd: QUICK_ADD_TAXA_VENDA,
        },
        frete: {
          label: 'Frete (opcional)',
          prefix: 'R$',
          type: 'currency',
          hint: 'Só o que você paga, por venda',
          quickAdd: QUICK_ADD_CUSTO_VENDA,
        },
        embalagem: {
          label: 'Embalagem (opcional)',
          prefix: 'R$',
          type: 'currency',
          quickAdd: QUICK_ADD_CUSTO_VENDA,
        },
        outrosCustos: {
          label: 'Outros custos (opcional)',
          prefix: 'R$',
          type: 'currency',
          hint: 'Por venda: comissão, brinde, parte das contas fixas',
          quickAdd: QUICK_ADD_CUSTO_VENDA,
        },
      }}
      onSubmit={handleSubmit}
      submitLabel="Calcular Margem"
      isLoading={!!isLoading}
      defaultValues={sharedData as Partial<z.infer<typeof schema>> | undefined}
      autoSubmit={autoSubmit}
    />
  )
}
