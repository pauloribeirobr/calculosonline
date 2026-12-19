'use client'

import { useMemo } from 'react'
import { z } from 'zod'
import { CalculatorForm } from '@calculosonline/ui'
import { calcularJurosCompostos } from '@calculosonline/core/financeiro'
import {
  QUICK_ADD_APORTE,
  QUICK_ADD_INVESTIMENTO,
  QUICK_ADD_MESES,
  QUICK_ADD_TAXA_JUROS,
} from '@/lib/quickAddPresets'
import { migrarJurosCompostos, paraDecimal } from '@/lib/taxasInvestimento'
import type { FormProps } from './types'

// 18/12/2026: taxa em porcentagem, como na F84. Antes era decimal (0.01 = 1%), e quem digitava "1"
// recebia 100% ao mês. O campo mudou de nome para o link antigo (`taxaJuros`) ser reconhecido.
const schema = z.object({
  principal: z.number().min(0, 'Capital não pode ser negativo').default(0),
  taxa: z.number().positive('Taxa deve ser positiva').default(0),
  periodoTaxa: z.enum(['mensal', 'anual', 'diario']).default('mensal'),
  prazoMeses: z.number().positive('Prazo deve ser positivo').default(0),
  aporteMensal: z.number().min(0).default(0),
})

export function JurosCompostosForm({
  onResult,
  onError,
  isLoading,
  sharedData,
  autoSubmit,
}: FormProps) {
  const iniciais = useMemo(() => migrarJurosCompostos(sharedData), [sharedData])

  function handleSubmit(data: z.infer<typeof schema>) {
    const { taxa, ...resto } = data
    const r = calcularJurosCompostos({ ...resto, taxaJuros: paraDecimal(taxa) })
    if (r.sucesso) onResult(r.dados, data)
    else onError?.(r.erros)
  }

  return (
    <CalculatorForm
      schema={schema}
      fields={{
        principal: {
          label: 'Capital inicial',
          prefix: 'R$',
          type: 'currency',
          quickAdd: QUICK_ADD_INVESTIMENTO,
        },
        taxa: {
          label: 'Taxa de juros',
          suffix: '%',
          hint: 'Em porcentagem: 1 é 1%; 0,8 é 0,8%.',
          quickAdd: QUICK_ADD_TAXA_JUROS,
        },
        periodoTaxa: {
          label: 'Período da taxa',
          type: 'select',
          options: [
            { value: 'mensal', label: 'Mensal (% a.m.)' },
            { value: 'anual', label: 'Anual (% a.a.)' },
            { value: 'diario', label: 'Diário (% a.d.)' },
          ],
        },
        prazoMeses: {
          label: 'Prazo (meses)',
          type: 'stepper',
          min: 1,
          suffix: 'meses',
          quickAdd: QUICK_ADD_MESES,
        },
        aporteMensal: {
          label: 'Aporte mensal',
          prefix: 'R$',
          type: 'currency',
          hint: 'Contribuição mensal adicional (opcional)',
          quickAdd: QUICK_ADD_APORTE,
        },
      }}
      onSubmit={handleSubmit}
      submitLabel="Calcular Montante"
      isLoading={!!isLoading}
      defaultValues={iniciais as Partial<z.infer<typeof schema>> | undefined}
      autoSubmit={autoSubmit}
    />
  )
}
