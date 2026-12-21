import { AccountCard } from '../components/accounts/AccountCard'
import { AccountsHero } from '../components/accounts/AccountsHero'
import { AccountTable } from '../components/accounts/AccountTable'
import { accounts, eligibility } from '../data/tradingAccounts'
import '../styles/accounts.css'

export function AccountsOverviewPage() {
  return (
    <div className="fx-wrap accounts-page">
      <AccountsHero />
      <section className="fx-section account-types" aria-labelledby="account-types-title">
        <h2 id="account-types-title">Account types</h2>
        <div className="account-grid">
          {accounts.map((account) => (
            <AccountCard key={account.id} account={account} overview />
          ))}
        </div>
        <AccountTable />
        <p className="account-note">{eligibility}</p>
      </section>
    </div>
  )
}
