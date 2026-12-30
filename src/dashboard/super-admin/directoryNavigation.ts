import type { AdminDirectoryQuery } from './clientAdministration'
export type DirectoryNavigation = {query:AdminDirectoryQuery;scroll:number}
export const initialDirectoryNavigation = (): DirectoryNavigation => ({
  query:{search:'',sort:'reference',direction:'asc',page:1,size:10},scroll:0,
})
