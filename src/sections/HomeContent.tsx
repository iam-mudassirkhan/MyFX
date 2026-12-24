import { Section } from '../components/ui/Section'
import { SiteLink } from '../components/ui/SiteLink'
import {
  about,
  accounts,
  academy,
  categories,
  eligibility,
  partnership,
  platforms,
  tools,
  type Feature,
  type OpenPreview,
} from '../data/homepage'
import { AccountCard } from '../components/accounts/AccountCard'
import { academyPath, compareAccountsPath, economicCalendarPath, marketNewsPath, tradingCalculatorsPath } from '../routing'
import { useCardTilt } from '../hooks/useCardTilt'
import '../styles/home-icons.css'
import '../styles/home-card-sizing.css'

type Props = { open: OpenPreview }
const homeIcon = (name: string) => '/foxnance/home-icons/' + name + '.webp'

function MarketCard({ entry, open, tool = false }: Props & { entry: Feature; tool?: boolean }) {
  return (
    <article className="fx-card fx-market">
      <img
        className="fx-art fx-home-icon"
        data-art={entry.art}
        alt=""
        src={homeIcon(entry.art)}
        width={600}
        height={420}
        loading="lazy"
      />
      <h3 className={entry.accent ? 'fx-red' : ''}>{entry.title}</h3>
      <p>{entry.description}</p>
      {entry.path ? (
        <SiteLink
          className="fx-link"
          href={entry.path}
          aria-label={(tool ? 'Explore tools for ' : 'Explore market for ') + entry.title}
        >
          {tool ? 'Explore tools' : 'Explore market'}
        </SiteLink>
      ) : (
        <button
          className="fx-link"
          aria-label={(tool ? 'Explore tools for ' : 'Explore market for ') + entry.title}
          onClick={() => open(entry)}
        >
          {tool ? 'Explore tools' : 'Explore market'}
        </button>
      )}
    </article>
  )
}

function TradingPlatformCard({ platform, open }: Props & { platform: (typeof platforms)[number] }) {
  return (
    <article className="fx-card fx-platform">
      <img
        loading="lazy"
        className="fx-art fx-home-icon"
        alt={platform.alt}
        src={homeIcon(platform.art)}
        width="600"
        height="420"
      />
      <h3 className={platform.accent ? 'fx-red' : ''}>{platform.title}</h3>
      <p>{platform.description}</p>
      {platform.path ? (
        <SiteLink className="fx-button fx-outline" href={platform.path}>
          {platform.cta}
        </SiteLink>
      ) : (
        <button className="fx-button fx-outline" onClick={() => open(platform)}>
          {platform.cta}
        </button>
      )}
    </article>
  )
}

function Spotlight({
  entry,
  reverse = false,
}: { entry: typeof partnership | typeof academy; reverse?: boolean }) {
  const isAcademy = entry.path === academyPath
  return (
    <article className={'fx-card fx-feature' + (reverse ? ' fx-reverse' : '')}>
      <div>
        <h3>
          {entry.lines[0]}
          <br />
          <span className="fx-red">{entry.lines[1]}</span>
        </h3>
        <p>{entry.description}</p>
        {isAcademy ? (
          <SiteLink className="fx-feature-destination" href={entry.path}>
            <span className="fx-button fx-outline">{entry.cta}</span>
          </SiteLink>
        ) : (
          <SiteLink className="fx-button fx-outline" href={entry.path}>
            {entry.cta}
          </SiteLink>
        )}
      </div>
      <div className="fx-portrait" aria-hidden="true">
        <img
          alt=""
          {...entry.media}
          loading="lazy"
          decoding="async"
        />
      </div>
    </article>
  )
}

export function HomeContent({ open }: Props) {
  const featuredAccountTilt = useCardTilt('.account-glass')
  return (
    <div className="fx-wrap fx-content">
      <Section
        id="markets"
        title="Explore our markets"
        subtitle="Six asset classes, one trading experience."
      >
        <div className="fx-grid fx-three">
          {categories.map((entry) => (
            <MarketCard key={entry.art} entry={entry} open={open} />
          ))}
        </div>
      </Section>
      <Section
        id="accounts"
        title="Trading accounts"
        subtitle="Choose an account that fits your trading approach."
      >
        <div ref={featuredAccountTilt} className="fx-grid fx-four">
          {accounts.map((account) => (
            <AccountCard
              key={account.id}
              account={account}
              overview={account.isFeatured}
              homeArtwork={homeIcon(account.id)}
            />
          ))}
        </div>
        <div className="fx-compare">
          <SiteLink className="fx-button fx-dark" href={compareAccountsPath}>
            Compare all accounts
          </SiteLink>
          <p>{eligibility}</p>
        </div>
      </Section>
      <Section
        id="platforms"
        title="Trade your way."
        subtitle="Choose the trading platform that fits your experience."
      >
        <div className="fx-grid fx-two">
          {platforms.map((platform) => (
            <TradingPlatformCard key={platform.art} platform={platform} open={open} />
          ))}
        </div>
      </Section>
      <Section
        id="partners"
        title={partnership.title}
        subtitle="Build your business with Foxnance."
      >
        <Spotlight entry={partnership} />
      </Section>
      <Section
        id="academy"
        title={academy.title}
        subtitle="Discover educational resources for every stage of your trading journey."
      >
        <Spotlight entry={academy} reverse />
      </Section>
      <Section
        id="tools"
        title="Tools & resources"
        subtitle="Plan, analyse and understand your trades."
      >
        <div className="fx-grid fx-three">
          {tools.map((entry) => (
            <MarketCard key={entry.art} entry={{ ...entry, path: entry.art === 'calculator' ? tradingCalculatorsPath : entry.art === 'economic-calendar' ? economicCalendarPath : entry.art === 'insights' ? marketNewsPath : undefined }} open={open} tool />
          ))}
        </div>
      </Section>
      <section id="about" className="fx-card fx-about" aria-labelledby="company-title">
        <div>
          <h2 id="company-title">Beyond boundaries. Beyond expectations.</h2>
          <p>Discover Foxnance.</p>
        </div>
        <SiteLink className="fx-button fx-outline" href={about.path}>
          About us
        </SiteLink>
      </section>
    </div>
  )
}
