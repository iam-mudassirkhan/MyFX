import { browserMockStorage, readMockRecord, type MockStoragePort } from '../mockStorage'
import { campaigns } from './config'
import { demoProfile } from '../demoProfile'
import type { Campaign, PromotionTerms } from './model'

export const campaignStoreKey='foxnance.demo-promotion-catalog.v1'
export const campaignEvent='foxnance:promotion-catalog-changed'
export type CampaignAction='create'|'duplicate'|'edit'|'terms_version'|'request_review'|'approve_review'|'publish'|'pause'|'resume'|'cancel'
export type CatalogEvent={id:string;campaignId:string;actor:string;at:string;action:CampaignAction;reason:string;version:number;previous:string;next:string}
export type PublicationReview={campaignId:string;revision:number;status:'pending'|'approved';reason:string}
export type CampaignCatalog={schema:1;version:number;campaigns:Campaign[];terms:PromotionTerms[];events:CatalogEvent[];reviews:PublicationReview[]}
export const categories=['Welcome','Loyalty','Partner','Seasonal'] as const
export const artworks=['gift','trophy','partner','calendar'] as const
export const actions:CampaignAction[]=['create','duplicate','edit','terms_version','request_review','approve_review','publish','pause','resume','cancel']
export const dateValid=(v:unknown):v is string=>typeof v==='string' && Number.isFinite(Date.parse(v))
export const uuidPattern=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i
const text=(v:unknown,max:number):v is string=>typeof v==='string' && !!v.trim() && v.length<=max &&
  !/[<>]/.test(v) && !Array.from(v).some(c=>c.charCodeAt(0)<32 && ![9,10,13].includes(c.charCodeAt(0)))
export function validCampaign(c:Campaign) {
  return !!c && /^[a-zA-Z0-9-]{1,100}$/.test(c.id) && text(c.title,100) && text(c.description,1000) &&
    categories.includes(c.category) && artworks.includes(c.artwork) && dateValid(c.start) && dateValid(c.end) &&
    Date.parse(c.end)>Date.parse(c.start) && ['draft','scheduled','active','paused','expired','cancelled'].includes(c.state) &&
    ['public','hidden'].includes(c.visibility) && !!c.requirements && typeof c.requirements==='object' &&
    Object.entries(c.requirements).every(([k,v])=>['kycApproved','activeLiveAccount','activePartner'].includes(k)?typeof v==='boolean':k==='currency' && v==='USD') &&
    !!c.benefit && ['recognition','access'].includes(c.benefit.kind) && text(c.benefit.description,500) &&
    (c.featured===undefined || typeof c.featured==='boolean') && validTerms(c.terms,c.id)
}
function validTerms(t:PromotionTerms,id:string) {
  return !!t && t.campaignId===id && text(t.id,150) && text(t.version,40) && dateValid(t.effectiveAt) &&
    Array.isArray(t.conditions) && t.conditions.length>0 && t.conditions.length<=12 && t.conditions.every(c=>text(c,500))
}
export function readCampaignCatalog(storage:()=>MockStoragePort|null=browserMockStorage):CampaignCatalog {
  const seed=():CampaignCatalog=>({schema:1,version:0,campaigns:structuredClone([...campaigns]),terms:structuredClone(campaigns.map(c=>c.terms)),events:[],reviews:[]})
  // Non-browser service consumers use the immutable seed unless a storage port is supplied.
  if(typeof window==='undefined' && storage===browserMockStorage) return seed()
  const {raw}=readMockRecord(storage,campaignStoreKey)
  if(raw===null) return seed()
  try {
    const s=JSON.parse(raw) as CampaignCatalog
    if(!s || s.schema!==1 || !Number.isSafeInteger(s.version) || !Array.isArray(s.campaigns) || !Array.isArray(s.terms) ||
      !Array.isArray(s.events) || !Array.isArray(s.reviews) || s.version!==s.events.length ||
      s.campaigns.some(c=>!validCampaign(c)) || new Set(s.campaigns.map(c=>c.id)).size!==s.campaigns.length ||
      s.terms.some(t=>!s.campaigns.some(c=>c.id===t.campaignId) || !validTerms(t,t.campaignId)) ||
      new Set(s.terms.map(t=>t.id)).size!==s.terms.length ||
      new Set(s.terms.map(t=>t.campaignId+'~'+t.version)).size!==s.terms.length ||
      campaigns.some(seed=>!s.campaigns.some(c=>c.id===seed.id) ||
        !s.terms.some(t=>JSON.stringify(t)===JSON.stringify(seed.terms))) ||
      s.campaigns.some(c=>!s.terms.some(t=>JSON.stringify(t)===JSON.stringify(c.terms))) ||
      s.events.some((e,i)=>!e || !uuidPattern.test(e.id) || !actions.includes(e.action) || e.version!==i+1 ||
        !s.campaigns.some(c=>c.id===e.campaignId) || e.actor!==demoProfile('SUPER_ADMIN').id || !dateValid(e.at) ||
        typeof e.reason!=='string' || e.reason.length>500 || typeof e.previous!=='string' || typeof e.next!=='string') ||
      new Set(s.events.map(e=>e.id)).size!==s.events.length ||
      s.reviews.some(r=>!s.campaigns.some(c=>c.id===r.campaignId) || !['pending','approved'].includes(r.status) ||
        !Number.isSafeInteger(r.revision) || r.revision<1 || r.revision>s.version || !text(r.reason,500)) ||
      new Set(s.reviews.map(r=>r.campaignId)).size!==s.reviews.length) throw Error()
    return s
  } catch {throw Error('Campaign configuration is invalid. Please restore a valid demo store.')}
}
