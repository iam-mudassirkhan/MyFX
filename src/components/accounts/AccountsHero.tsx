import { SiteLink } from '../ui/SiteLink'
import { useEffect } from 'react'

export function AccountsHero() {
  useEffect(() => {
    const previousTitle = document.title
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]')!
    const previousDescription = description.content
    document.title = 'Compare accounts | Foxnance'
    description.content = 'Compare Foxnance trading accounts and their minimum deposits.'
    return () => {
      document.title = previousTitle
      description.content = previousDescription
    }
  }, [])
  return (
    <section className="account-hero" aria-labelledby="accounts-title">
      <div>
        <div className="fx-kicker">Accounts</div>
        <h1 id="accounts-title">
          Find your
          <br />
          <span>trading account.</span>
        </h1>
        <p>
          Four account types designed around your trading approach.
        </p>
        <SiteLink
          className="fx-button fx-primary"
          href="#account-comparison"
        >
          Compare accounts
        </SiteLink>
      </div>
      <img
        src="/foxnance/accounts-hero-transparent.webp"
        alt="Four ascending metallic blocks labeled S, E, P and R"
        width="960"
        height="540"
        fetchPriority="high"
      />
    </section>
  )
}
