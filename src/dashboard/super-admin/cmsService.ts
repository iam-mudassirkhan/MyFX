import type { PortalSession } from '../domain'
import { browserMockStorage, type MockStoragePort } from '../mockStorage'
import { cmsCatalog, contentIds, isContentId, fieldDefinitions, type ContentId } from '../../content/cmsCatalog'
import { cmsAuthorize, initialPage, readCms, settleCmsSchedules, updateCms, type CmsCommand } from '../../content/cmsStore'

export type CmsQuery={search?:string;category?:string;state?:string;review?:string;from?:string;to?:string;
  sort?:'name'|'updated';direction?:'asc'|'desc';page?:number;size?:number}
export function createCmsService(session:PortalSession,storage:()=>MockStoragePort|null=browserMockStorage) {
  async function load(signal:AbortSignal) {
    cmsAuthorize(session,'cms:view',signal)
    await settleCmsSchedules(storage)
    signal.throwIfAborted()
    return readCms(storage)
  }
  return {
    async list(q:CmsQuery,signal:AbortSignal) {
      const store=await load(signal)
      const all=contentIds.map(id=>{
        const record=store.pages[id]??initialPage(id),meta=cmsCatalog[id],published=record.published.at(-1)!
        return {id,...meta,revision:record.revision,published:published.id,draft:record.draft?.state??null,
          updated:record.events.at(-1)?.at??null}
      })
      const summary={pages:all.length,published:all.length,drafts:all.filter(p=>!!p.draft).length,
        review:all.filter(p=>p.draft==='review').length,scheduled:all.filter(p=>p.draft==='scheduled').length}
      const term=q.search?.trim().toLowerCase()??''
      const items=all.filter(p=>(!term || [p.title,p.route,p.id].some(v=>v.toLowerCase().includes(term))) &&
        (!q.category || p.category===q.category) && (!q.state || (q.state==='draft'?!!p.draft:q.state==='published'?!p.draft:false)) &&
        (!q.review || p.draft===q.review) && (!q.from || !!p.updated && p.updated.slice(0,10)>=q.from) &&
        (!q.to || !!p.updated && p.updated.slice(0,10)<=q.to))
      items.sort((a,b)=>(q.direction==='desc'?-1:1)*(q.sort==='updated'?(a.updated??'').localeCompare(b.updated??''):
        a.title.localeCompare(b.title)) || a.id.localeCompare(b.id))
      const size=[2,5,10,25].includes(q.size??10)?q.size??10:10,pages=Math.max(1,Math.ceil(items.length/size))
      const page=Math.min(pages,Math.max(1,Math.floor(q.page||1)))
      return {items:items.slice((page-1)*size,page*size),total:items.length,page,pages,summary}
    },
    async detail(id:string,signal:AbortSignal) {
      const store=await load(signal)
      if(!isContentId(id)) return null
      return {id,meta:cmsCatalog[id],schema:fieldDefinitions(id),record:store.pages[id]??initialPage(id)}
    },
    async history(id:ContentId,signal:AbortSignal) {
      cmsAuthorize(session,'cms:history:view',signal)
      const store=await load(signal)
      if(!isContentId(id)) throw Error('Content unavailable.')
      return (store.pages[id]??initialPage(id)).events.slice().reverse()
    },
    async execute(command:CmsCommand,signal:AbortSignal) {
      signal.throwIfAborted()
      return updateCms(command,session,storage)
    },
  }
}
export type CmsService=ReturnType<typeof createCmsService>
export function cmsPagePath(id:ContentId) {return '/super-admin/cms/'+id}
