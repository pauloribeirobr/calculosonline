/**
 * Referências de mercado usadas quando o formulário não pede a taxa
 * (CDB "% do CDI", Tesouro Selic, poupança, IPCA+).
 *
 * Fonte única para as três calculadoras de investimento (F82). Antes cada
 * módulo tinha a sua, e elas divergiram: o CDB simulava com CDI de 10,65%
 * enquanto o CDI real estava em 13,65%.
 *
 * Fonte: Banco Central, SGS (api.bcb.gov.br/dados/serie/bcdata.sgs.<série>):
 *  - 432:   meta Selic definida pelo Copom (% a.a.)
 *  - 4389:  CDI anualizado base 252 (% a.a.)
 *  - 13522: IPCA acumulado em 12 meses (%)
 *  - 226:   TR (% no período; usar a que vai do dia 1º ao dia 1º do mês seguinte)
 *  - 195:   rendimento da poupança (% ao mês), para conferir a conta da TR
 *
 * Para atualizar: consultar as séries com `/dados/ultimos/1?formato=json`,
 * trocar os valores e a data abaixo, e regerar os exemplos dos MDX de CDB,
 * poupança e Tesouro Direto pelo motor (disciplina do F47).
 */
export const REFERENCIAS_MERCADO = {
  dataConsulta: '2026-12-13',
  selicAnual: 0.1375,
  cdiAnual: 0.1365,
  /** IPCA de 12 meses até nov/2026 (dez/2025 a nov/2026), o último publicado na data da consulta. */
  ipcaAnual: 0.0482,
  /**
   * TR do período de 01/12/2026 a 01/01/2027 (série 226: 0,1705%). Com ela, a
   * poupança rende 0,6714% ao mês, igual à série 195 do mesmo período (F94).
   */
  trMensal: 0.001705,
  trDataConsulta: '2026-12-02',
} as const
