import { useLayoutEffect, useState } from 'react'
import { SiteHeader, SiteFooter } from './components/home/Navigation'
import { Homepage } from './pages/Homepage'
import { ForexPage } from './pages/ForexPage'
import { PreciousMetalsPage } from './pages/PreciousMetalsPage'
import { IndicesPage } from './pages/IndicesPage'
import { CommoditiesPage } from './pages/CommoditiesPage'
import { SharesCfdsPage } from './pages/SharesCfdsPage'
import { CryptoCfdsPage } from './pages/CryptoCfdsPage'
import { WebTraderPage } from './pages/WebTraderPage'
import { MetaTrader5Page } from './pages/MetaTrader5Page'
import { IBPartnershipsPage } from './pages/IBPartnershipsPage'
import { AcademyPage } from './pages/AcademyPage'
import { webTraderPath, partnershipsPath, academyPath } from './routing'
import { SiteLink } from './components/ui/SiteLink'
import { forexPath, preciousMetalsPath, indicesPath, commoditiesPath, sharesCfdsPath, cryptoCfdsPath, usePagePath } from './routing'
import { Modal } from './components/ui/Modal'
import { accounts, deposit, type Preview } from './data/homepage'
import { useCardTilt } from './hooks/useCardTilt'
import { useEdgeMotion } from './hooks/useEdgeMotion'
import { EdgeTraces } from './components/ui/EdgeTraces'
import { CompareAccountsPage } from './pages/CompareAccountsPage'
import { TradingConditionsPage } from './pages/TradingConditionsPage'
import { accountsPath, compareAccountsPath, tradingConditionsPath, metatrader5Path, replaceLocation } from './routing'
import { leverage } from './data/tradingAccounts'

const instrumentPages = new Map([
  [academyPath, <AcademyPage />],
  [partnershipsPath, <IBPartnershipsPage />],
  [metatrader5Path, <MetaTrader5Page />],
  [webTraderPath, <WebTraderPage />],
  [compareAccountsPath, <CompareAccountsPage />],
  [tradingConditionsPath, <TradingConditionsPage />],
  [forexPath, <ForexPage />],
  [preciousMetalsPath, <PreciousMetalsPage />],
  [indicesPath, <IndicesPage />],
  [commoditiesPath, <CommoditiesPage />],
  [sharesCfdsPath, <SharesCfdsPage />],
  [cryptoCfdsPath, <CryptoCfdsPage />],
])

export function App() {
  const path = usePagePath()
  useLayoutEffect(() => {
    if (path === accountsPath) {
      replaceLocation(new URL('/#accounts', location.origin))
      return
    }
    const target = location.hash && document.getElementById(location.hash.slice(1))
    if (target) target.scrollIntoView({ behavior: 'instant' })
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [path])

  if (path === accountsPath) return null
  return <Site key={path} path={path} />
}

function Site({ path }: { path: string }) {
  const [info, open] = useState<Preview | null>(null)
  const cardTilt = useCardTilt()
  const edgeTargets = useEdgeMotion(cardTilt)
  const close = () => open(null)
  return (
    <div ref={cardTilt} className={path === '/' ? 'fx fx-home' : 'fx'} id="top">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SiteHeader open={open} />
      <main id="main">{instrumentPages.get(path) ?? <Homepage open={open} />}</main>
      <SiteFooter open={open} />
      <EdgeTraces targets={edgeTargets} />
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
                  <tr key={account.id}>
                    <th scope="row">{account.title}</th>
                    <td>{deposit(account)}</td>
                    <td>{leverage(account)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {info.next && (
            <SiteLink className="fx-button fx-secondary" href={'/#' + info.next} onClick={close}>
              Explore {info.next}
            </SiteLink>
          )}
        </Modal>
      )}
    </div>
  )
}
