import type { ReactNode } from 'react'

export function Section({
  id,
  title,
  subtitle,
  children,
}: {
  id: string
  title: string
  subtitle?: string
  children: ReactNode
}) {
  return (
    <section className="fx-section" id={id} aria-labelledby={id + '-title'}>
      <h2 id={id + '-title'}>{title}</h2>
      {subtitle && <p className="fx-sub">{subtitle}</p>}
      {children}
    </section>
  )
}
