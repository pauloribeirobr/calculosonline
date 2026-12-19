'use client'

import { z } from 'zod'
import { CalculatorForm } from '@calculosonline/ui'
import { calcularSeguroDesemprego } from '@calculosonline/core/trabalhista'
import { QUICK_ADD_MESES_SEGURO, QUICK_ADD_SALARIO } from '@/lib/quickAddPresets'
import type { FormProps } from './types'

// F99 — seguro-desemprego. A solicitação é `radio`, não `select`: o `<select>`
// nativo é o que sobra de clique morto no Clarity (decisão pendente de 20/12).
const schema = z.object({
  salario1: z.number().positive('Informe o último salário').default(0),
  salario2: z.number().min(0, 'Salário não pode ser negativo').default(0),
  salario3: z.number().min(0, 'Salário não pode ser negativo').default(0),
  mesesTrabalhados: z
    .number()
    .int('Use meses inteiros')
    .min(0, 'Meses não pode ser negativo')
    .max(36, 'Conta só os últimos 36 meses')
    .default(12),
  solicitacao: z.enum(['1', '2', '3']).default('1'),
})

export function SeguroDesempregoForm({
  onResult,
  onError,
  isLoading,
  sharedData,
  autoSubmit,
}: FormProps) {
  function handleSubmit(data: z.infer<typeof schema>) {
    const r = calcularSeguroDesemprego(data)
    if (r.sucesso) onResult(r.dados, data)
    else onError?.(r.erros)
  }

  return (
    <CalculatorForm
      schema={schema}
      fields={{
        salario1: {
          label: 'Último salário antes da demissão',
          prefix: 'R$',
          type: 'currency',
          quickAdd: QUICK_ADD_SALARIO,
          hint: 'Salário bruto do mês anterior à demissão',
        },
        salario2: {
          label: 'Penúltimo salário',
          prefix: 'R$',
          type: 'currency',
          quickAdd: QUICK_ADD_SALARIO,
          hint: 'Deixe em branco se for igual ao último',
        },
        salario3: {
          label: 'Antepenúltimo salário',
          prefix: 'R$',
          type: 'currency',
          quickAdd: QUICK_ADD_SALARIO,
          hint: 'Deixe em branco se for igual ao último',
        },
        mesesTrabalhados: {
          label: 'Meses com carteira nos últimos 36 meses',
          type: 'stepper',
          suffix: 'meses',
          max: 36,
          quickAdd: QUICK_ADD_MESES_SEGURO,
          hint: '15 dias ou mais contam como mês inteiro',
        },
        solicitacao: {
          label: 'Qual pedido de seguro-desemprego é este?',
          type: 'radio',
          options: [
            { value: '1', label: '1º pedido' },
            { value: '2', label: '2º pedido' },
            { value: '3', label: '3º ou mais' },
          ],
        },
      }}
      onSubmit={handleSubmit}
      submitLabel="Calcular seguro-desemprego"
      isLoading={!!isLoading}
      defaultValues={sharedData as Partial<z.infer<typeof schema>> | undefined}
      autoSubmit={autoSubmit}
    />
  )
}
