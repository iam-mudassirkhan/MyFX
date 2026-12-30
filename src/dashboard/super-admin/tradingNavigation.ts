import type { TradingQuery } from './tradingManagement'
export type TradingNavigation = {query:TradingQuery; scroll:number}
export const initialTradingNavigation = ():TradingNavigation => ({query:{sort:'reference',direction:'asc',page:1,size:10,search:''},scroll:0})
