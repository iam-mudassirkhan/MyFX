import type { RoleQuery } from './roleManagement'
export type RoleNavigation={query:RoleQuery;scroll:number}
export const initialRoleNavigation=():RoleNavigation=>({query:{sort:'reference',direction:'asc',page:1,size:10},scroll:0})
