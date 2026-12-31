import type { PartnerQuery } from './partnerManagement'
export type PartnerNavigation=PartnerQuery
export const initialPartnerNavigation=():PartnerNavigation=>({search:'',status:'',from:'',to:'',category:'',flag:'',
  sort:'reference',direction:'asc',page:1,size:10})
