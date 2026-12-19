/**
 * Categoria Tempo (F68) — aritmética de calendário e de relógio.
 *
 * É o primeiro módulo do core sem legislação por trás: nada aqui muda de um
 * ano para o outro, e por isso nada aqui precisa ser revisado em janeiro.
 *
 * Hoje: **datas** (F68), **horas** (F73) e **feriados nacionais** (F72), que
 * alimentam os dias úteis das datas. A contagem regressiva (F74), no backlog,
 * reaproveita este módulo. Os feriados são a exceção
 * à regra de cima: a lista segue a lei, e uma lei nova de feriado obriga a
 * revisar `feriados.ts`. Desde 13/12/2026, também os **feriados estaduais e
 * municipais das 27 capitais** (`feriados-capitais.ts`), cada um com a fonte
 * oficial em que foi conferido.
 */

export * from './datas'
export * from './feriados'
export * from './feriados-capitais'
export * from './horas'
