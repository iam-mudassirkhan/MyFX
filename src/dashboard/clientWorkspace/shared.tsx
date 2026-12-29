import type { ReactNode } from 'react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { ResourceStatus } from '../ResourceStatus'
import type { ClientWorkspaceService, DisplayPreferences } from './model'

export type WorkspaceProps = { owner: string; service: ClientWorkspaceService; revision: number; path: string; preferences?: DisplayPreferences }
export function WorkspacePanel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <GlassPanel className={'workspace-panel ' + className}>{children}</GlassPanel>
}
export function WorkspaceHeading({ title, description, children }: { title: string; description: string; children?: ReactNode }) {
  return <div className="workspace-heading"><div><span className="workspace-kicker">Client workspace</span>
    <h1>{title}</h1><p>{description}</p></div>{children}</div>
}
export function WorkspaceLoading({ status, retry }: { status: 'loading' | 'error'; retry: () => void }) {
  return <ResourceStatus status={status} retry={retry} />
}
export function ActionFeedback({ text }: { text: string }) {
  return text ? <p className="workspace-feedback" role="status">{text}</p> : null
}
