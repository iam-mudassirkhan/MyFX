import { useCallback, useMemo } from 'react'
import type { PortalSession } from '../domain'
import { usePortalResource } from '../usePortalResource'
import { CmsContentContext } from '../../content/publicCms'
import { fieldDefinitions, isContentId, type ContentId } from '../../content/cmsCatalog'
import { AboutUsPage } from '../../pages/AboutUsPage'
import { HelpCenterPage } from '../../pages/HelpCenterPage'
import { AcademyPage } from '../../pages/AcademyPage'
import { Homepage } from '../../pages/Homepage'
import { createCmsService } from './cmsService'

export default function CmsPreview({session,id,revision}:{session:PortalSession;id:string;revision:number}) {
  const service=useMemo(()=>createCmsService(session),[session])
  const load=useCallback((s:AbortSignal)=>service.detail(id,s),[service,id])
  const {state}=usePortalResource(load,revision)
  if(state.status==='loading') return <p role="status">Loading preview…</p>
  if(state.status==='error' || !state.data || !isContentId(id)) return <p role="alert">Preview unavailable.</p>
  const record=state.data.record,fields=record.draft?.fields??record.published.at(-1)!.fields
  const section=new URLSearchParams(location.search).get('section')
  const schema=fieldDefinitions(id)
  const page=(key:ContentId)=>{
    switch(key) {
      case 'home': return <Homepage open={()=>{}}/>
      case 'about': return <AboutUsPage/>
      case 'help': return <HelpCenterPage/>
      case 'academy': return <AcademyPage open={()=>{}} onOpenAccount={()=>{}}/>
    }
  }
  return <CmsContentContext.Provider value={{[id]:fields}}>
    <div className="cms-preview-content" onClickCapture={e=>{
      if((e.target as Element).closest('a,button')) {e.preventDefault();e.stopPropagation()}
    }} onSubmitCapture={e=>{e.preventDefault();e.stopPropagation()}}>
      {section && Object.hasOwn(schema,section)?<section className="fx-wrap" style={{padding:'24px'}}>
        <p>{schema[section].label}</p><p>{fields[section]}</p></section>:page(id)}
    </div>
  </CmsContentContext.Provider>
}
