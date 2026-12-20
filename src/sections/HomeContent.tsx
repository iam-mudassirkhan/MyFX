import type { ReactNode } from 'react'
import {
  about,
  accounts,
  academy,
  categories,
  comparison,
  deposit,
  eligibility,
  partnership,
  platforms,
  tools,
  type Account,
  type Feature,
  type OpenPreview,
} from '../data/homepage'

type Props = { open: OpenPreview }
function Section({
  id,
  title,
  subtitle,
  children,
}: {
  id: string
  title: string
  subtitle: string
  children: ReactNode
}) {
  return (
    <section className="fx-section" id={id} aria-labelledby={id + '-title'}>
      <h2 id={id + '-title'}>{title}</h2>
      <p className="fx-sub">{subtitle}</p>
      {children}
    </section>
  )
}

function MarketCard({ entry, open, tool = false }: Props & { entry: Feature; tool?: boolean }) {
  return (
    <article className="fx-card fx-market">
      <img
        className="fx-art"
        alt=""
        src={'/foxnance/' + entry.art + '.webp'}
        width={420}
        height={265}
        loading="lazy"
      />
      <h3 className={entry.accent ? 'fx-red' : ''}>{entry.title}</h3>
      <p>{entry.description}</p>
      <button
        className="fx-link"
        aria-label={(tool ? 'Explore tools for ' : 'Explore market for ') + entry.title}
        onClick={() => open(entry)}
      >
        {tool ? 'Explore tools' : 'Explore market'}
      </button>
    </article>
  )
}

function TradingAccountCard({ account, open }: Props & { account: Account }) {
  return (
    <article className="fx-card fx-account">
      <img
        className="fx-art"
        alt=""
        src={'/foxnance/' + account.art + '.webp'}
        width={131}
        height={124}
        loading="lazy"
      />
      <h3>{account.title}</h3>
      <strong className={account.accent ? 'fx-red' : ''}>{deposit(account)}</strong>
      <p>Minimum deposit</p>
      <div className="fx-leverage">
        <span>Leverage</span>
        <b>Up to 1:500</b>
      </div>
      <button
        className="fx-link"
        aria-label={'View account ' + account.title}
        onClick={() =>
          open({
            title: account.title,
            body: 'Minimum deposit ' + deposit(account) + '. Leverage up to 1:500. ' + eligibility,
            next: 'accounts',
          })
        }
      >
        View account
      </button>
    </article>
  )
}

function TradingPlatformCard({ platform, open }: Props & { platform: (typeof platforms)[number] }) {
  return (
    <article className="fx-card fx-platform">
      <img
        loading="lazy"
        className="fx-art"
        alt={platform.alt}
        src={'/foxnance/' + platform.art + '.webp'}
        width="1000"
        height="618"
      />
      <h3 className={platform.accent ? 'fx-red' : ''}>{platform.title}</h3>
      <p>{platform.description}</p>
      <button className="fx-button fx-outline" onClick={() => open(platform)}>
        {platform.cta}
      </button>
    </article>
  )
}

function Spotlight({
  entry,
  open,
  reverse = false,
}: Props & { entry: typeof partnership; reverse?: boolean }) {
  return (
    <article className={'fx-card fx-feature' + (reverse ? ' fx-reverse' : '')}>
      <div>
        <h3>
          {entry.lines[0]}
          <br />
          <span className="fx-red">{entry.lines[1]}</span>
        </h3>
        <p>{entry.description}</p>
        <button className="fx-button fx-outline" onClick={() => open(entry)}>
          {entry.cta}
        </button>
      </div>
      <div className="fx-portrait" aria-hidden="true">
        <img
          alt=""
          src={'/foxnance/' + entry.art + '.webp?v=fox'}
          loading="lazy"
          decoding="async"
        />
      </div>
    </article>
  )
}

export function HomeContent({ open }: Props) {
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
        <div className="fx-grid fx-four">
          {accounts.map((account) => (
            <TradingAccountCard key={account.art} account={account} open={open} />
          ))}
        </div>
        <div className="fx-compare">
          <button className="fx-button fx-dark" onClick={() => open(comparison)}>
            Compare all accounts
          </button>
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
        <Spotlight entry={partnership} open={open} />
      </Section>
      <Section
        id="academy"
        title={academy.title}
        subtitle="Discover educational resources for every stage of your trading journey."
      >
        <Spotlight entry={academy} open={open} reverse />
      </Section>
      <Section
        id="tools"
        title="Tools & resources"
        subtitle="Plan, analyse and understand your trades."
      >
        <div className="fx-grid fx-three">
          {tools.map((entry) => (
            <MarketCard key={entry.art} entry={entry} open={open} tool />
          ))}
        </div>
      </Section>
      <section id="about" className="fx-card fx-about" aria-labelledby="company-title">
        <div>
          <h2 id="company-title">Beyond boundaries. Beyond expectations.</h2>
          <p>Discover Foxnance.</p>
        </div>
        <button className="fx-button fx-outline" onClick={() => open(about)}>
          About us
        </button>
      </section>
    </div>
  )
}
