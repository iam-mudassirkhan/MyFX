import type { AdminQuery } from './administratorManagement'
export type AdministratorNavigation = {query:AdminQuery;scroll:number}
export const initialAdministratorNavigation = ():AdministratorNavigation => ({query:{sort:'reference',direction:'asc',page:1,size:10},scroll:0})
