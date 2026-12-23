import { lazy, Suspense, useLayoutEffect, useRef, useState } from 'react'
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
import { AcademyLessonPage } from './pages/AcademyLessonPage'
import { AcademyQuizPage } from './pages/AcademyQuizPage'
import { allLessonIds, quizPath } from './data/academyCourse'
import { TradingBasicsPage } from './pages/TradingBasicsPage'
import { tradingBasicsPath } from './routing'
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
import { ToolsPage } from './pages/ToolsPage'
import { TradingCalculatorsPage } from './pages/TradingCalculatorsPage'
import { EconomicCalendarPage } from './pages/EconomicCalendarPage'
import { MarketNewsPage } from './pages/MarketNewsPage'
import { toolsPath, tradingCalculatorsPath, economicCalendarPath, marketNewsPath } from './routing'
import { accountsPath, compareAccountsPath, tradingConditionsPath, metatrader5Path, replaceLocation } from './routing'
import { leverage } from './data/tradingAccounts'
import { aboutUsPath, contactUsPath, helpCenterPath, legalDocumentsPath } from './routing'
import { AboutUsPage } from './pages/AboutUsPage'
import { ContactUsPage } from './pages/ContactUsPage'
import { HelpCenterPage } from './pages/HelpCenterPage'
import { LegalDocumentsPage } from './pages/LegalDocumentsPage'

const SignupDialog = lazy(() => import('./components/auth/SignupDialog'))

const instrumentPages = new Map([
  [aboutUsPath, <AboutUsPage />],
  [contactUsPath, <ContactUsPage />],
  [helpCenterPath, <HelpCenterPage />],
  [legalDocumentsPath, <LegalDocumentsPage />],
  [tradingBasicsPath, <TradingBasicsPage />],
  [partnershipsPath, <IBPartnershipsPage />],
  [metatrader5Path, <MetaTrader5Page />],
  [webTraderPath, <WebTraderPage />],
  [compareAccountsPath, <CompareAccountsPage />],
  [tradingConditionsPath, <TradingConditionsPage />],
  [economicCalendarPath, <EconomicCalendarPage />],
  [marketNewsPath, <MarketNewsPage />],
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
  const [signupOpen, setSignupOpen] = useState(false)
  const signupTrigger = useRef<HTMLButtonElement | null>(null)
  useLayoutEffect(() => {
    if (!signupOpen && signupTrigger.current) {
      signupTrigger.current.focus({ preventScroll: true })
      signupTrigger.current = null
    }
  }, [signupOpen])
  const cardTilt = useCardTilt()
  const edgeTargets = useEdgeMotion(cardTilt)
  const close = () => open(null)
  const onOpenAccount = (trigger: HTMLButtonElement) => {
    signupTrigger.current = trigger
    open(null)
    setSignupOpen(true)
  }
  const lesson = allLessonIds.find((id) => path === '/academy/' + id)
  const [chapterId, page] = lesson?.split('/') ?? []
  const content = path === academyPath ? <AcademyPage onOpenAccount={onOpenAccount} open={open} />
    : path === quizPath ? <AcademyQuizPage onOpenAccount={onOpenAccount} open={open} />
    : lesson ? <AcademyLessonPage chapterId={chapterId} page={Number(page)} />
    : path === toolsPath ? <ToolsPage open={open} />
    : path === tradingCalculatorsPath ? <TradingCalculatorsPage open={open} />
    : instrumentPages.get(path) ?? <Homepage open={open} />
  return (
    <div ref={cardTilt} className={path === '/' ? 'fx fx-home' : 'fx'} id="top">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SiteHeader open={open} onOpenAccount={onOpenAccount} />
      <main id="main">{content}</main>
      <SiteFooter open={open} />
      <EdgeTraces targets={edgeTargets} />
      {signupOpen && (
        <Suspense fallback={
          <Modal onClose={() => setSignupOpen(false)}>
            <h2 id="dialog-heading">Loading sign-up</h2>
          </Modal>
        }>
          <SignupDialog onClose={() => setSignupOpen(false)} />
        </Suspense>
      )}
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
