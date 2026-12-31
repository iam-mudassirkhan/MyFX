import { companyHeroes, aboutIntroduction } from '../data/company'
import { academyHero } from '../data/academy'
import { homeIntroduction, heroMedia } from '../data/homepage'

// Routes, assets, links and business rules remain code-managed.
export const cmsCatalog = {
  home: {title:'Homepage',route:'/',category:'Website',source:'src/data/homepage.ts · HomeHero',
    asset:heroMedia.src,fields:{description:{label:'Hero supporting text',max:160,baseline:homeIntroduction}}},
  about: {title:'About Us',route:'/company/about-us',category:'Company',source:'src/data/company.ts · AboutUsPage',
    asset:'/foxnance/company-art/about-hero.webp',fields:{
      description:{label:'Hero description',max:160,baseline:companyHeroes.about.description},
      introduction:{label:'About introduction',max:600,baseline:aboutIntroduction}}},
  help: {title:'Help Centre',route:'/company/help-center',category:'Support',source:'src/data/company.ts · HelpCenterPage',
    asset:'/foxnance/company-art/help-hero.webp',fields:{description:{label:'Hero description',max:160,baseline:companyHeroes.help.description}}},
  academy: {title:'Foxnance Academy',route:'/academy',category:'Education',source:'src/data/academy.ts · AcademyPage',
    asset:academyHero.artwork.src,fields:{description:{label:'Hero description',max:160,baseline:academyHero.description}}},
} as const
export type ContentId=keyof typeof cmsCatalog
export type ContentFields=Record<string,string>
export const contentIds=Object.keys(cmsCatalog) as ContentId[]
export function isContentId(id:string):id is ContentId {return Object.hasOwn(cmsCatalog,id)}
export function fieldDefinitions(id:ContentId):Record<string,{label:string;max:number;baseline:string}> {return cmsCatalog[id].fields}
export function baseline(id:ContentId):ContentFields {
  return Object.fromEntries(Object.entries(fieldDefinitions(id)).map(([key,f])=>[key,f.baseline]))
}
export function validateFields(id:ContentId,fields:ContentFields) {
  if(!isContentId(id) || !fields || typeof fields!=='object' || Array.isArray(fields)) throw Error('Unsupported content.')
  const defs=fieldDefinitions(id)
  if(Object.keys(fields).length!==Object.keys(defs).length || Object.keys(fields).some(k=>!Object.hasOwn(defs,k)))
    throw Error('Unsupported content field.')
  for(const [key,def] of Object.entries(defs)) {
    const value=fields[key]
    if(typeof value!=='string' || !value.trim() || value.length>def.max || /[<>]/.test(value) ||
      Array.from(value).some(c=>c.charCodeAt(0)<32) ||
      /(?:javascript|data|vbscript)\s*:/i.test(value) || /\bon\w+\s*=/i.test(value))
      throw Error(def.label+' must be plain text, 1–'+def.max+' characters.')
  }
  return {...fields}
}
export const protectedContent=[
  {title:'Legal documents',route:'/company/legal-documents',reason:'Legal, regulatory and entity information requires separate approval.'},
  {title:'Trading conditions',route:'/accounts/trading-conditions',reason:'Contractual specifications, fees and leverage are code-managed.'},
  {title:'Contact details',route:'/company/contact-us',reason:'Official contact information and forms remain protected.'},
  {title:'Market specifications',route:'/markets/forex',reason:'Instrument details and financial claims remain code-managed.'},
] as const
