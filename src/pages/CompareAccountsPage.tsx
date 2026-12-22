import { AccountsHero } from '../components/accounts/AccountsHero'
import { AccountCard } from '../components/accounts/AccountCard'
import { AccountTable } from '../components/accounts/AccountTable'
import { accounts, eligibility } from '../data/tradingAccounts'
import '../styles/accounts.css'
import { useEffect } from 'react'
import { useCardTilt } from '../hooks/useCardTilt'

export function CompareAccountsPage() {
  const cardTilt = useCardTilt('.account-glass, .account-table-wrap')
  useEffect(() => {
    const focusAccount = () => {
      const id = location.hash.slice(1)
      if (accounts.some((account) => account.id === id))
        document.getElementById(id)?.focus({ preventScroll: true })
    }
    focusAccount()
    window.addEventListener('hashchange', focusAccount)
    return () => window.removeEventListener('hashchange', focusAccount)
  }, [])
  return (
    <div ref={cardTilt} className="fx-wrap accounts-page">
      <AccountsHero />
      <section
        className="fx-section account-types"
        aria-labelledby="account-types-title"
      >
        <h2 id="account-types-title">Account types</h2>
        <div className="account-grid">
          {accounts.map((account) => (
            <AccountCard
              key={account.id}
              account={account}
              overview
              homeArtwork={'/foxnance/home-icons/' + account.id + '.webp'}
            />
          ))}
        </div>
        <AccountTable />
        <p className="account-note">{eligibility}</p>
      </section>
    </div>
  )
}
