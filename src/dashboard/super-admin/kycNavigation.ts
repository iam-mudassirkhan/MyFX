import type { KycQuery } from './kycManagement'
export type KycNavigation={query:KycQuery;scroll:number}
export const initialKycNavigation=():KycNavigation=>({query:{search:'',sort:'submitted',direction:'desc',page:1,size:10},scroll:0})
