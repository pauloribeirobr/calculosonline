#!/usr/bin/env node
// Cadastra no GA4 as dimensões personalizadas dos parâmetros que o site já manda (apps/web/src/lib/analytics.ts) e que
// o GA4 descarta nos relatórios enquanto não forem cadastradas. Raio-X de 17/12/2026, manutenção (Paulo: "sim, faça o
// escopo do GA4"): sem elas, o erro de formulário só aparece por página, e não por campo; o erro de recurso, sem a URL.
//
//   calculator_slug → qual calculadora (o hub calcula quatro coisas na mesma URL)
//   error_fields    → quais campos falharam na validação (calculator_validation_error)
//   resource_url    → qual recurso não carregou (resource_error; adblock × defeito do site)
//
// O GA4 só passa a contar **a partir do cadastro**: o que veio antes não volta. Por isso, quanto antes, melhor.
//
// Uso:
//   node dados/ga4-dimensoes.mjs            → cadastra as que faltam e lista as dimensões personalizadas da propriedade
//   node dados/ga4-dimensoes.mjs --listar   → só lê
//
// O cadastro pede o escopo `analytics.edit`, que só o token próprio deste projeto tem: rodar `node dados/autorizar.mjs`
// uma vez. Sem ele, a Admin API devolve 403 e o script diz o que fazer. Rodar de novo não duplica nada.
import { argumentos, exigir } from './lib/config.mjs'
import { google } from './lib/google.mjs'
import { markdown } from './lib/tabela.mjs'

const API = 'https://analyticsadmin.googleapis.com/v1beta'
const args = argumentos()
const base = `${API}/properties/${exigir('GA4_PROPRIEDADE')}/customDimensions`

// Nome de exibição = nome do parâmetro: é o que o `ga4.mjs` usa (`customEvent:<parâmetro>`) e o que se procura no painel.
const DIMENSOES = [
  {
    parameterName: 'calculator_slug',
    description: 'Calculadora do evento (calculator_calculated, calculator_validation_error, result_copied...).',
  },
  {
    parameterName: 'error_fields',
    description: 'Campos que falharam na validação, separados por vírgula (calculator_validation_error).',
  },
  {
    parameterName: 'resource_url',
    description: 'URL do recurso que não carregou (resource_error). O GA4 guarda até 100 caracteres.',
  },
]

async function existentes() {
  const j = await google(`${base}?pageSize=200`, { method: 'GET' })
  return j.customDimensions || []
}

if (!args.listar) {
  const ja = new Set((await existentes()).map((d) => d.parameterName))
  for (const d of DIMENSOES) {
    if (ja.has(d.parameterName)) {
      console.log(`= ${d.parameterName}: já cadastrada`)
      continue
    }
    try {
      await google(base, {
        lancar: true,
        body: { parameterName: d.parameterName, displayName: d.parameterName, description: d.description, scope: 'EVENT' },
      })
      console.log(`✓ ${d.parameterName}: cadastrada`)
    } catch (e) {
      const semEscopo = /^403/.test(e.message)
      console.error(
        `\n✗ O GA4 recusou o cadastro de ${d.parameterName}: ${e.message}` +
          (semEscopo
            ? '\n  O token em uso não tem o escopo analytics.edit. Rode `node dados/autorizar.mjs` uma vez e tente de novo.'
            : '') +
          '\n',
      )
      process.exit(1)
    }
  }
  console.log('')
}

const todas = await existentes()
console.log(
  todas.length
    ? markdown(
        ['Parâmetro', 'Nome no painel', 'Escopo', 'Na API (ga4.mjs)'],
        todas.map((d) => [d.parameterName, d.displayName, d.scope, `customEvent:${d.parameterName}`]),
      )
    : 'Nenhuma dimensão personalizada cadastrada.',
)
