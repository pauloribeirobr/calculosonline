'use client'

import { z } from 'zod'
import { CalculatorForm } from '@calculosonline/ui'
import { calcularHoras } from '@calculosonline/core/tempo'
import { QUICK_ADD_INTERVALO } from '@/lib/quickAddPresets'
import type { FormProps } from './types'

/**
 * Calculadora de horas (F73) — três modos num formulário só, como a de datas (F68).
 *
 * A conta é um campo de texto, e não uma linha por hora: quem soma a semana copia do cartão de
 * ponto, e "8h30 + 7h45 - 1h15" se digita mais rápido do que seis caixas. O motor diz qual
 * trecho não entendeu.
 */

const schema = z.object({
  modo: z.enum(['somar', 'diferenca', 'converter']).default('somar'),
  conta: z.string().max(500, 'Use no máximo 500 caracteres').default(''),
  horaInicial: z.string().max(20, 'Escreva só o horário').default(''),
  horaFinal: z.string().max(20, 'Escreva só o horário').default(''),
  intervaloMinutos: z
    .number()
    .int('Use minutos inteiros')
    .min(0, 'Não pode ser negativo')
    .default(0),
  valor: z.string().max(40, 'Escreva uma hora só').default(''),
})

export function CalculadoraHorasForm({
  onResult,
  onError,
  isLoading,
  sharedData,
  autoSubmit,
}: FormProps) {
  function handleSubmit(data: z.infer<typeof schema>) {
    const r = calcularHoras(data)
    if (r.sucesso) onResult(r.dados, data)
    else onError?.(r.erros)
  }

  return (
    <CalculatorForm
      schema={schema}
      fields={{
        modo: {
          label: 'O que você quer calcular?',
          type: 'radio',
          options: [
            { value: 'somar', label: 'Somar e subtrair horas' },
            { value: 'diferenca', label: 'Tempo entre dois horários' },
            { value: 'converter', label: 'Converter hora e decimal' },
          ],
        },
        conta: {
          label: 'Horas da conta',
          type: 'text',
          placeholder: '8h30 + 7h45 - 1h15',
          hint: 'Use + para somar e - para subtrair. Vale 8h30, 8:30, 45min ou 2h. Só com espaço entre as horas, elas são somadas.',
          showWhen: (v) => v.modo === 'somar',
        },
        horaInicial: {
          label: 'Horário de início',
          type: 'text',
          placeholder: '08:00',
          hint: 'Digite direto: 0800 vira 08:00.',
          showWhen: (v) => v.modo === 'diferenca',
        },
        horaFinal: {
          label: 'Horário de fim',
          type: 'text',
          placeholder: '17:30',
          hint: 'Se for mais cedo que o início, conta como o dia seguinte.',
          showWhen: (v) => v.modo === 'diferenca',
        },
        intervaloMinutos: {
          label: 'Intervalo a descontar',
          type: 'stepper',
          min: 0,
          max: 1439,
          suffix: 'minutos',
          quickAdd: QUICK_ADD_INTERVALO,
          hint: 'O almoço, por exemplo. Deixe 0 se não houve pausa.',
          showWhen: (v) => v.modo === 'diferenca',
        },
        valor: {
          label: 'Hora para converter',
          type: 'text',
          placeholder: '7h30 ou 7,5',
          hint: 'Horas e minutos (7h30), decimal (7,5) ou só minutos (450min).',
          showWhen: (v) => v.modo === 'converter',
        },
      }}
      onSubmit={handleSubmit}
      submitLabel="Calcular"
      isLoading={!!isLoading}
      defaultValues={sharedData as Partial<z.infer<typeof schema>> | undefined}
      autoSubmit={autoSubmit}
    />
  )
}
