import { periodFor } from './analytics'
import type { FinancialQuery } from './financialOversight'
export type FinancialNavigation={query:FinancialQuery;section:'activity'|'reservations'|'reconciliation'}
export const initialFinancialNavigation=():FinancialNavigation=>({
  query:{...periodFor('1M'),sort:'date',direction:'desc',page:1,size:10},section:'activity'
})
