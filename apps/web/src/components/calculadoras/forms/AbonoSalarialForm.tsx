'use client'

import { z } from 'zod'
import { CalculatorForm } from '@calculosonline/ui'
import { calcularAbonoSalarial } from '@calculosonline/core/trabalhista'
import { QUICK_ADD_MESES_DO_ANO, QUICK_ADD_SALARIO } from '@/lib/quickAddPresets'
import type { FormProps } from './types'

// F100 — abono salarial 2027 (ano-base 2025). PIS e mês de nascimento em `radio`, não em `select`
// (o `<select>` nativo é o que sobra de clique morto no Clarity).
const schema = z.object({
  mesesTrabalhados: z
    .number()
    .int('Use meses inteiros')
    .min(0, 'Meses não pode ser negativo')
    .max(12, 'O ano tem 12 meses')
    .default(12),
  mediaMensal: z.number().positive('Informe a média mensal').default(0),
  pisCincoAnos: z.enum(['sim', 'nao']).default('sim'),
  mesNascimento: z.enum(['1', '2', '3-4', '5-6', '7-8', '9-10', '11-12']).default('1'),
})

export function AbonoSalarialForm({
  onResult,
  onError,
  isLoading,
  sharedData,
  autoSubmit,
}: FormProps) {
  function handleSubmit(data: z.infer<typeof schema>) {
    const r = calcularAbonoSalarial(data)
    if (r.sucesso) onResult(r.dados, data)
    else onError?.(r.erros)
  }

  return (
    <CalculatorForm
      schema={schema}
      fields={{
        mesesTrabalhados: {
          label: 'Meses com carteira em 2025',
          type: 'stepper',
          suffix: 'meses',
          max: 12,
          quickAdd: QUICK_ADD_MESES_DO_ANO,
          hint: '15 dias ou mais contam como mês inteiro',
        },
        mediaMensal: {
          label: 'Salário médio por mês em 2025',
          prefix: 'R$',
          type: 'currency',
          quickAdd: QUICK_ADD_SALARIO,
          hint: 'Média da remuneração bruta nos meses trabalhados',
        },
        pisCincoAnos: {
          label: 'Tem PIS/Pasep há 5 anos ou mais?',
          type: 'radio',
          hint: 'Conta desde o primeiro emprego com carteira',
          options: [
            { value: 'sim', label: 'Sim' },
            { value: 'nao', label: 'Não' },
          ],
        },
        mesNascimento: {
          label: 'Mês de nascimento',
          type: 'radio',
          options: [
            { value: '1', label: 'Janeiro' },
            { value: '2', label: 'Fevereiro' },
            { value: '3-4', label: 'Março ou abril' },
            { value: '5-6', label: 'Maio ou junho' },
            { value: '7-8', label: 'Julho ou agosto' },
            { value: '9-10', label: 'Setembro ou outubro' },
            { value: '11-12', label: 'Novembro ou dezembro' },
          ],
        },
      }}
      onSubmit={handleSubmit}
      submitLabel="Calcular abono salarial"
      isLoading={!!isLoading}
      defaultValues={sharedData as Partial<z.infer<typeof schema>> | undefined}
      autoSubmit={autoSubmit}
    />
  )
}
