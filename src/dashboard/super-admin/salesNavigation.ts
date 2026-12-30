import type { SalesQuery } from './salesTeam'
export type SalesNavigation={query:SalesQuery;scroll:number}
export const initialSalesNavigation=():SalesNavigation=>({query:{sort:'reference',direction:'asc',page:1,size:10},scroll:0})
