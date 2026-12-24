import { SiteLink } from '../ui/SiteLink'
import { legalDocumentPath, policySectionId } from '../../data/legalDocuments'
import { PolicyContents, PolicySectionHeading } from './PolicyContents'

const headings = [
  'What are cookies?',
  'How we use browser storage',
  'Third-party market widgets',
  'Managing your choices',
  'Policy updates',
  'Contact information',
]

export function CookiePolicyContent() {
  return (
    <div className="policy-draft-copy agreement-reading cookie-policy-copy">
      <p>This Cookie Policy explains how Foxnance uses cookies and similar browser storage technologies when you visit our website.</p>
      <PolicyContents headings={headings} />
      <section id={policySectionId(headings[0])}>
        <PolicySectionHeading heading={headings[0]} index={0} />
        <p>Cookies are small files stored on your device by websites. Similar technologies, such as local storage, can also save information in your browser.</p>
      </section>
      <section id={policySectionId(headings[1])}>
        <PolicySectionHeading heading={headings[1]} index={1} />
        <p>Foxnance Academy uses local storage to remember your completed lessons, demo quiz score and demo credit status on this browser. This information is a learning preview and can be removed by clearing your browser's site data.</p>
        <p>Where account services are enabled, the authentication server may use session cookies to maintain a signed-in session. Cookie details depend on the configured service.</p>
      </section>
      <section id={policySectionId(headings[2])}>
        <PolicySectionHeading heading={headings[2]} index={2} />
        <p>Market prices, the economic calendar and market news may be displayed through TradingView widgets. Loading these widgets connects your browser to TradingView, which may use cookies or similar technologies under its own policies.</p>
        <p><a href="https://www.tradingview.com/privacy-policy/" target="_blank" rel="noopener noreferrer">TradingView Privacy Policy</a></p>
      </section>
      <section id={policySectionId(headings[3])}>
        <PolicySectionHeading heading={headings[3]} index={3} />
        <p>You can review, block or delete cookies and site storage in your browser settings. Blocking storage may affect features such as saved Academy progress or account sessions. Clearing site data removes locally saved progress.</p>
      </section>
      <section id={policySectionId(headings[4])}>
        <PolicySectionHeading heading={headings[4]} index={4} />
        <p>We may update this policy when the technologies used by the website change. Please review this page for the latest information.</p>
      </section>
      <section id={policySectionId(headings[5])}>
        <PolicySectionHeading heading={headings[5]} index={5} />
        <p>For questions about cookies or privacy, contact <a href="mailto:support@foxnance.com">support@foxnance.com</a> or read our <SiteLink href={legalDocumentPath('privacy-policy')}>Privacy Policy</SiteLink>.</p>
      </section>
    </div>
  )
}
