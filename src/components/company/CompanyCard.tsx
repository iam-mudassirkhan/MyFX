export function CompanyCard({ title, description, art, compact = false }: {
  title: string
  description: string
  art: string
  compact?: boolean
}) {
  return (
    <article className={'fx-card company-card' + (compact ? ' company-card-compact' : '')}>
      <img
        src={'/foxnance/company-art/' + art + '.webp'}
        alt=""
        loading="lazy"
        decoding="async"
      />
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </article>
  )
}
