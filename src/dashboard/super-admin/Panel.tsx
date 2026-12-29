import { useState, type ReactNode } from 'react'
import { ArrowRight, EllipsisVertical } from 'lucide-react'
import { Modal } from '../../components/ui/Modal'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'

export function Panel({title,description,tools,children,className=''}: {
  title:string; description?:string; tools?:ReactNode; children:ReactNode; className?:string
}) {
  return <GlassPanel className={'sa-panel '+className} interactive={false}>
    <div className="sa-heading"><div><h3>{title}</h3>{description && <p>{description}</p>}</div>{tools}</div>
    {children}
  </GlassPanel>
}
export function ViewAll({href,label}: {href:string;label:string}) {
  return <SiteLink href={href} aria-label={'View all '+label}>View All <ArrowRight size={13}/></SiteLink>
}
export function Details({label,children}: {label:string; children:ReactNode}) {
  const [open,setOpen] = useState(false)
  return <>
    <button className="sa-detail" aria-label={'Preview '+label} onClick={()=>setOpen(true)}><EllipsisVertical size={15}/></button>
    {open && <Modal className="sa-modal" onClose={()=>setOpen(false)}>
      <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>{label}</h2>
      {children}<p>Read-only demo preview.</p>
    </Modal>}
  </>
}
export function Table({name,columns,children}: {name:string;columns:string[];children:ReactNode}) {
  return <div className="sa-scroll" role="region" aria-label={name} tabIndex={0}>
    <table aria-label={name}><thead><tr>{columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead>
      <tbody>{children}</tbody></table>
  </div>
}
