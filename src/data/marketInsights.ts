export const insightCategories = ['forex', 'metals', 'indices', 'commodities', 'crypto'] as const
export type InsightCategory = typeof insightCategories[number]

interface Insight {
  id: InsightCategory
  title: string
  description: string
  overview: string
  points: readonly { title: string; text: string }[]
  watch: readonly string[]
  sources: readonly { name: string; url: string }[]
}

export const marketInsights: readonly Insight[] = [
  {
    id: 'forex', title: 'Forex analysis', description: 'Explore currency market drivers.',
    overview: 'Currency pairs reflect the relative value of two currencies. These themes can help frame research around a pair.',
    points: [
      { title: 'Monetary policy', text: 'Compare central-bank statements and changing expectations for interest rates across both economies.' },
      { title: 'Economic releases', text: 'Review inflation, employment and growth releases alongside the expectations that preceded them.' },
      { title: 'Market context', text: 'Consider liquidity and broader risk sentiment. A single release does not determine the next price move.' },
    ],
    watch: ['Central-bank rate decisions and policy statements', 'Inflation and employment releases for both currencies'],
    sources: [
      { name: 'Federal Reserve monetary policy', url: 'https://www.federalreserve.gov/monetarypolicy.htm' },
      { name: 'ECB monetary policy statements', url: 'https://www.ecb.europa.eu/press/press_conference/monetary-policy-statement/html/index.en.html' },
    ],
  },
  {
    id: 'metals', title: 'Metals outlook', description: 'Explore precious metals themes.',
    overview: 'Gold and silver can respond to different combinations of investment demand, industrial activity and monetary conditions.',
    points: [
      { title: 'Rates and currencies', text: 'Track changes in interest-rate expectations and the US dollar when interpreting precious metals moves.' },
      { title: 'Supply and demand', text: 'Review mining supply, central-bank activity and industrial demand in the context of the metal you are studying.' },
      { title: 'Uncertainty', text: 'Risk events can affect demand, but the relationship varies across periods and metals.' },
    ],
    watch: ['US inflation and interest-rate announcements', 'Gold and silver demand and supply reports'],
    sources: [{ name: 'World Gold Council research', url: 'https://www.gold.org/goldhub/research/library' }],
  },
  {
    id: 'indices', title: 'Global indices', description: 'Explore equity index themes.',
    overview: 'Equity indices track baskets of shares using a defined methodology. Their composition helps explain how an index behaves.',
    points: [
      { title: 'Index composition', text: 'Check the index methodology and sector weights to understand which companies may influence its movement.' },
      { title: 'Earnings and rates', text: 'Follow company results and monetary policy expectations for context on changes in equity valuations.' },
      { title: 'Market breadth', text: 'Compare the direction of the wider market with the largest constituents when reviewing an index move.' },
    ],
    watch: ['Major company earnings and guidance', 'Economic releases and changes in sector breadth'],
    sources: [
      { name: 'S&P global equity indices', url: 'https://www.spglobal.com/spdji/en/index-family/equity/global-equity/' },
      { name: 'Nasdaq-100 index overview', url: 'https://indexes.nasdaqomx.com/Index/Overview/ndx' },
    ],
  },
  {
    id: 'commodities', title: 'Commodities outlook', description: 'Explore energy and commodity drivers.',
    overview: 'Commodity markets reflect physical supply and demand. Oil and natural gas can respond differently to changes in inventories, production and seasonal consumption.',
    points: [
      { title: 'Supply and inventories', text: 'Review production changes and inventory reports to understand shifts in available supply.' },
      { title: 'Demand and seasonality', text: 'Consider industrial activity, weather and seasonal consumption when researching energy markets.' },
      { title: 'Transport and disruptions', text: 'Watch how changes to shipping routes or production facilities may affect regional supply.' },
    ],
    watch: ['Energy inventory and production reports', 'Demand forecasts and seasonal changes'],
    sources: [{ name: 'EIA Short-Term Energy Outlook', url: 'https://www.eia.gov/outlooks/steo/' }],
  },
  {
    id: 'crypto', title: 'Crypto outlook', description: 'Explore digital asset market themes.',
    overview: 'Crypto CFDs provide exposure to price movements without direct ownership of the underlying assets. Market conditions can change rapidly and losses are possible.',
    points: [
      { title: 'Liquidity and volatility', text: 'Review trading activity and liquidity across venues when assessing the context of a price move.' },
      { title: 'Network developments', text: 'Follow protocol upgrades and network activity for context on individual assets.' },
      { title: 'Risk and policy', text: 'Consider broader risk appetite and regulatory announcements, which can affect markets differently.' },
    ],
    watch: ['Network upgrade announcements', 'Changes in liquidity and relevant policy releases'],
    sources: [
      { name: 'Ethereum protocol documentation', url: 'https://ethereum.org/developers/docs/' },
      { name: 'Investor.gov crypto exposure risks', url: 'https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins/ETPBulletinSeptember2024' },
    ],
  },
]

export interface MarketArticle {
  id: string
  category: InsightCategory
  title: string
  summary: string
  source: string
  publishedAt: string
  url: string
}

export interface MarketNewsFeed {
  source: string
  updatedAt: string
  articles: MarketArticle[]
}

function timestamp(value: unknown): value is string {
  return typeof value === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value))
}

function text(value: unknown, max: number): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= max
}

export function parseMarketNewsFeed(value: unknown): MarketNewsFeed {
  if (!value || typeof value !== 'object') throw new Error('Invalid news response')
  const feed = value as Record<string, unknown>
  if (!text(feed.source, 120) || !timestamp(feed.updatedAt) || !Array.isArray(feed.articles) || feed.articles.length > 200) throw new Error('Invalid news response')
  const articles = feed.articles.map((item: unknown): MarketArticle => {
    if (!item || typeof item !== 'object') throw new Error('Invalid article')
    const article = item as Record<string, unknown>
    if (!text(article.id, 150) || typeof article.category !== 'string' || !insightCategories.some((category) => category === article.category) ||
      !text(article.title, 250) || !text(article.summary, 1000) || !text(article.source, 120) ||
      !timestamp(article.publishedAt) || !text(article.url, 2048)) throw new Error('Invalid article')
    let url: URL
    try { url = new URL(article.url) } catch { throw new Error('Invalid article URL') }
    if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Invalid article URL')
    return { id: article.id, category: article.category as InsightCategory, title: article.title, summary: article.summary,
      source: article.source, publishedAt: article.publishedAt, url: url.href }
  })
  if (new Set(articles.map((article) => article.id)).size !== articles.length) throw new Error('Duplicate article IDs')
  return { source: feed.source, updatedAt: feed.updatedAt, articles }
}
