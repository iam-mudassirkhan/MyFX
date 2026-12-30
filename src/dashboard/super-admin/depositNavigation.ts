import type { DepositQuery } from './depositManagement'
export type DepositNavigation={query:DepositQuery;scroll:number}
export const initialDepositNavigation=():DepositNavigation=>({query:{search:'',sort:'created',direction:'desc',page:1,size:10},scroll:0})
