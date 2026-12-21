import { AccountsHero } from '../components/accounts/AccountsHero'
import { AccountTable } from '../components/accounts/AccountTable'
import { accounts, eligibility } from '../data/tradingAccounts'
import '../styles/accounts.css'
import { useEffect } from 'react'

export function CompareAccountsPage() {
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
    <div className="fx-wrap accounts-page">
      <AccountsHero compare />
      <section
        className="fx-section account-types account-comparison"
        aria-labelledby="account-comparison-title"
      >
        <h2 id="account-comparison-title">Account comparison</h2>
        <p className="fx-sub">Initial specifications are not final.</p>
        <AccountTable compare />
        <p className="account-note">{eligibility}</p>
      </section>
      <section className="account-before">
        <h2>Before you trade</h2>
        <p>
          Final pricing, swaps, instrument availability and regulatory details will be confirmed
          before launch.
        </p>
      </section>
    </div>
  )
}
