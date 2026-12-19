'use client'

import { z } from 'zod'
import { CalculatorForm } from '@calculosonline/ui'
import { calcularAposentadoria } from '@calculosonline/core/trabalhista'
import {
  QUICK_ADD_IDADE,
  QUICK_ADD_MESES_RESTANTES,
  QUICK_ADD_SALARIO,
} from '@/lib/quickAddPresets'
import type { FormProps } from './types'

// F101 — aposentadoria por idade do INSS. Escolhas em `radio`, não em `select` (o `<select>` nativo é o que sobra de
// clique morto no Clarity). O tempo vai em anos + meses porque é assim que o extrato do Meu INSS mostra.
const schema = z.object({
  sexo: z.enum(['feminino', 'masculino']).default('feminino'),
  dataNascimento: z.string().min(10, 'Informe a data de nascimento'),
  anosContribuicao: z
    .number()
    .int('Use anos inteiros')
    .min(0, 'Anos não pode ser negativo')
    .max(60, 'Informe até 60 anos')
    .default(15),
  mesesContribuicao: z
    .number()
    .int('Use meses inteiros')
    .min(0, 'Meses não pode ser negativo')
    .max(11, 'De 0 a 11 meses (12 meses = 1 ano)')
    .default(0),
  mediaSalarios: z.number().positive('Informe a média dos salários').default(0),
  contribuiaAntesReforma: z.enum(['sim', 'nao']).default('sim'),
  continuaContribuindo: z.enum(['sim', 'nao']).default('sim'),
})

export function AposentadoriaForm({ onResult, onError, isLoading, sharedData, autoSubmit }: FormProps) {
  function handleSubmit(data: z.infer<typeof schema>) {
    const r = calcularAposentadoria(data)
    if (r.sucesso) onResult(r.dados, data)
    else onError?.(r.erros)
  }

  return (
    <CalculatorForm
      schema={schema}
      fields={{
        sexo: {
          label: 'Sexo',
          type: 'radio',
          options: [
            { value: 'feminino', label: 'Mulher' },
            { value: 'masculino', label: 'Homem' },
          ],
        },
        dataNascimento: {
          label: 'Data de nascimento',
          type: 'date',
        },
        anosContribuicao: {
          label: 'Tempo de contribuição até hoje (anos)',
          type: 'stepper',
          suffix: 'anos',
          max: 60,
          quickAdd: QUICK_ADD_IDADE,
          hint: 'Está no extrato do Meu INSS (CNIS). Conta todo período com contribuição, com ou sem carteira',
        },
        mesesContribuicao: {
          label: 'E mais quantos meses',
          type: 'stepper',
          suffix: 'meses',
          max: 11,
          quickAdd: QUICK_ADD_MESES_RESTANTES,
        },
        mediaSalarios: {
          label: 'Média dos salários de contribuição',
          prefix: 'R$',
          type: 'currency',
          quickAdd: QUICK_ADD_SALARIO,
          hint: 'Média de todos os salários desde julho de 1994, corrigidos. Sem ela, use o salário de hoje como estimativa',
        },
        contribuiaAntesReforma: {
          label: 'Já contribuía antes de 13/11/2019?',
          type: 'radio',
          hint: 'A data da reforma da Previdência. Muda o tempo mínimo do homem e abre as regras de transição',
          options: [
            { value: 'sim', label: 'Sim' },
            { value: 'nao', label: 'Não, comecei depois' },
          ],
        },
        continuaContribuindo: {
          label: 'Vai continuar contribuindo até se aposentar?',
          type: 'radio',
          options: [
            { value: 'sim', label: 'Sim' },
            { value: 'nao', label: 'Não' },
          ],
        },
      }}
      onSubmit={handleSubmit}
      submitLabel="Calcular aposentadoria"
      isLoading={!!isLoading}
      defaultValues={sharedData as Partial<z.infer<typeof schema>> | undefined}
      autoSubmit={autoSubmit}
    />
  )
}
