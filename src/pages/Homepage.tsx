import { useState } from 'react'
import { SiteHeader, SiteFooter } from '../components/home/Navigation'
import { HomeHero } from '../sections/HomeHero'
import { HomeContent } from '../sections/HomeContent'
import { Modal } from '../components/ui/Modal'
import { accounts, deposit, type Preview } from '../data/homepage'

export function Homepage() {
  const [info, open] = useState<Preview | null>(null)
  const close = () => open(null)
  return (
    <div className="fx" id="top">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SiteHeader open={open} />
      <main id="main">
        <HomeHero />
        <HomeContent open={open} />
      </main>
      <SiteFooter open={open} />
      {info && (
        <Modal onClose={close}>
          <div className="fx-kicker">Website preview</div>
          <h2 id="dialog-heading">{info.title}</h2>
          <p>{info.body}</p>
          {info.items && (
            <ul className="fx-list">
              {info.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {info.compare && (
            <table className="fx-table">
              <thead>
                <tr>
                  <th>Account</th>
                  <th>Min. deposit</th>
                  <th>Leverage</th>
                </tr>
              </thead>
              <tbody>
                {accounts.map((account) => (
                  <tr key={account.art}>
                    <th scope="row">{account.title}</th>
                    <td>{deposit(account)}</td>
                    <td>Up to 1:500</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {info.next && (
            <a className="fx-button fx-secondary" href={'#' + info.next} onClick={close}>
              Explore {info.next}
            </a>
          )}
        </Modal>
      )}
    </div>
  )
}
