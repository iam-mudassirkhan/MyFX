import { login, type OpenPreview } from '../../data/homepage'
import { GlassPanel } from '../ui/GlassPanel'

export function AcademyAccountPanel({ onOpenAccount, open }: {
  onOpenAccount: (trigger: HTMLButtonElement) => void
  open: OpenPreview
}) {
  return (
    <GlassPanel className="academy-course-account">
      <div>
        <h3>Foxnance account</h3>
        <p>Sign up or log in to explore account options. Academy progress is currently stored on this device.</p>
      </div>
      <div className="course-actions">
        <button type="button" className="fx-button fx-primary" onClick={(event) => onOpenAccount(event.currentTarget)}>Sign up</button>
        <button type="button" className="fx-button fx-outline" onClick={() => open(login)}>Login</button>
      </div>
    </GlassPanel>
  )
}
