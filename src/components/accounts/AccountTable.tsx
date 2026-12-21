import { accounts, deposit } from '../../data/tradingAccounts'

export function AccountTable({ compare = false }: { compare?: boolean }) {
  return (
    <>
      {compare && <p className="account-scroll-hint">Scroll the table to see all columns.</p>}
      <div
        className={'account-table-wrap' + (compare ? ' account-table-compare' : '')}
        role={compare ? 'region' : undefined}
        aria-label={compare ? 'Account comparison table' : undefined}
        tabIndex={compare ? 0 : undefined}
      >
        <table aria-label={compare ? 'Account comparison' : 'Account summary'}>
          <thead>
            <tr>
              <th scope="col">Account</th>
              <th scope="col">{compare ? 'Min. deposit' : 'Deposit'}</th>
              <th scope="col">{compare ? 'Max leverage' : 'Leverage'}</th>
              {compare && (
                <>
                  <th scope="col">Spreads</th>
                  <th scope="col">Commission</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {accounts.map((account) => (
              <tr
                key={account.id}
                id={compare ? account.id : undefined}
                tabIndex={compare ? -1 : undefined}
                className={account.isFeatured ? 'account-row-featured' : undefined}
              >
                <th scope="row">{account.title}</th>
                <td>{deposit(account)}</td>
                <td>{account.maxLeverage}</td>
                {compare && (
                  <>
                    <td>Pending</td>
                    <td>Pending</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
