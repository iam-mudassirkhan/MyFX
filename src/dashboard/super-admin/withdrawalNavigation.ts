import type { WithdrawalQuery } from './withdrawalManagement'
export type WithdrawalNavigation={query:WithdrawalQuery;scroll:number}
export const initialWithdrawalNavigation=():WithdrawalNavigation=>({query:{search:'',sort:'created',direction:'desc',page:1,size:10},scroll:0})
