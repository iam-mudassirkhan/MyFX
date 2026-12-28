import { Banknote } from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'

export function FinancialSummary({ title, rows, note }: {
  title: string; rows: readonly (readonly [string, string])[]; note?: string
}) {
  return <GlassPanel className="portal-panel deposit-summary" interactive={false}>
    <div className="deposit-heading"><Banknote size={21} aria-hidden="true" /><h2>{title}</h2></div>
    <dl className="accounts-fields">{rows.map(([label, value]) =>
      <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    {note && <p className="deposit-muted">{note}</p>}
  </GlassPanel>
}
