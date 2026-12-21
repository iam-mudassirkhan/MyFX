import { accounts, deposit } from '../../data/tradingAccounts'

export function AccountTable() {
  return (
    <div className="account-table-wrap" id="account-comparison" tabIndex={-1}>
      <table aria-label="Account comparison">
        <thead>
          <tr>
            <th scope="col">Account</th>
            <th scope="col">Deposit</th>
            <th scope="col">Leverage</th>
          </tr>
        </thead>
        <tbody>
          {accounts.map((account) => (
            <tr
              key={account.id}
              id={account.id}
              tabIndex={-1}
              className={account.isFeatured ? 'account-row-featured' : undefined}
            >
              <th scope="row">{account.title}</th>
              <td>{deposit(account)}</td>
              <td>{account.maxLeverage}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
