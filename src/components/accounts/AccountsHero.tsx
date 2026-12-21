import { accountsPath, compareAccountsPath } from '../../routing'
import { SiteLink } from '../ui/SiteLink'
import { useEffect } from 'react'

export function AccountsHero({ compare = false }: { compare?: boolean }) {
  useEffect(() => {
    const previousTitle = document.title
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')!
    const previousDescription = description.content
    document.title = (compare ? 'Compare accounts' : 'Trading accounts') + ' | Foxnance'
    description.content = compare
      ? 'Compare Foxnance account deposit requirements and maximum leverage.'
      : 'Explore the four Foxnance trading accounts and their minimum deposits.'
    return () => {
      document.title = previousTitle
      description.content = previousDescription
    }
  }, [compare])
  return (
    <section className="account-hero" aria-labelledby="accounts-title">
      <div>
        <div className="fx-kicker">{compare ? 'Trading accounts' : 'Accounts'}</div>
        <h1 id="accounts-title">
          {compare ? 'Compare your' : 'Find your'}
          <br />
          <span>{compare ? 'account options.' : 'trading account.'}</span>
        </h1>
        <p>
          {compare
            ? 'Compare initial account deposit requirements and maximum leverage.'
            : 'Four account types designed around your trading approach.'}
        </p>
        <SiteLink
          className="fx-button fx-primary"
          href={compare ? accountsPath : compareAccountsPath}
        >
          {compare ? 'View accounts' : 'Compare accounts'}
        </SiteLink>
      </div>
      <img
        src="/foxnance/accounts-hero.webp"
        alt="Four ascending metallic blocks labeled S, E, P and R"
        width="596"
        height="320"
        fetchPriority="high"
      />
    </section>
  )
}
