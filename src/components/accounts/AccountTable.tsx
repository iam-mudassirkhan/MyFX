import { accounts, charge, deposit } from '../../data/tradingAccounts'
import { GlassPanel } from '../ui/GlassPanel'

export function AccountTable() {
  return (
    <GlassPanel className="account-table-wrap" id="account-comparison" tabIndex={-1}>
      <table aria-label="Account comparison" role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th scope="col" role="columnheader">Account</th>
            <th scope="col" role="columnheader">Deposit</th>
            <th scope="col" role="columnheader">Spread</th>
            <th scope="col" role="columnheader">Swap</th>
            <th scope="col" role="columnheader">Leverage</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {accounts.map((account) => (
            <tr
              role="row"
              key={account.id}
              id={account.id}
              tabIndex={-1}
              className={account.isFeatured ? 'account-row-featured' : undefined}
            >
              <th scope="row" role="rowheader">{account.title}</th>
              {[
                ['Deposit', deposit(account)],
                ['Spread', charge(account.spreadCharges)],
                ['Swap', charge(account.swapCharges)],
                ['Leverage', account.maxLeverage],
              ].map(([label, value]) => (
                <td key={label} role="cell">
                  <span className="account-cell-label" aria-hidden="true">{label}</span>
                  <span className="account-cell-value">{value}</span>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </GlassPanel>
  )
}
