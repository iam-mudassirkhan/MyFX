import { useState } from 'react'
import { useMarketNews } from '../../hooks/useMarketNews'
import { insightCategories, type InsightCategory } from '../../data/marketInsights'
import { GlassPanel } from '../ui/GlassPanel'
import { TradingViewToolWidget } from './TradingViewToolWidget'
import '../../styles/market-insights.css'

type NewsState = ReturnType<typeof useMarketNews>
const categoryLabels: Record<InsightCategory, string> = {
  forex: 'Forex', metals: 'Metals', indices: 'Indices', commodities: 'Commodities', crypto: 'Crypto',
}

export function MarketNewsUpdates({ news }: { news?: NewsState }) {
  if (!import.meta.env.VITE_MARKET_NEWS_ENDPOINT?.trim()) {
    return <GlassPanel id="market-updates" className="market-updates-panel tv-tool-panel" interactive={false}>
      <h2>Market updates</h2>
      <p className="tv-tool-intro">Market headlines supplied by TradingView.</p>
      <TradingViewToolWidget kind="news" />
    </GlassPanel>
  }
  return news ? <ProviderMarketNewsUpdates news={news} /> : <ConnectedMarketNewsUpdates />
}

function ConnectedMarketNewsUpdates() {
  const news = useMarketNews()
  return <ProviderMarketNewsUpdates news={news} />
}

function ProviderMarketNewsUpdates({ news }: { news: NewsState }) {
  const { status, feed, message, retry, canRetry } = news
  const [category, setCategory] = useState<InsightCategory | 'all'>('all')
  const articles = (feed?.articles ?? []).filter((article) => category === 'all' || article.category === category)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt))
  const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <GlassPanel id="market-updates" className="market-updates-panel" interactive={false}>
      <h2>Market updates</h2>
      <div className="market-news-status" role="status">
        <strong>{status === 'unconnected' ? 'News feed not connected' : status === 'loading' ? 'Loading market news' : status === 'stale' ? 'News may be stale' : status === 'error' ? 'News unavailable' : `Source · ${feed?.source}`}</strong>
        <p>{message || (status === 'unconnected' ? 'Live headlines will appear when an authorised news provider is connected. Explore the research links above in the meantime.' : feed ? `Last updated ${dateFormat.format(new Date(feed.updatedAt))}.` : 'Fetching the configured news feed.')}</p>
      </div>
      <p className="market-news-external">Visit <a href="https://www.forexfactory.com/news" target="_blank" rel="noopener noreferrer">Forex Factory news <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a> for the original news page.</p>
      {canRetry && <button className="fx-button fx-outline" type="button" onClick={retry}><span>Refresh news</span></button>}
      {feed && <>
        <label className="market-news-filter">Filter by market
          <select value={category} onChange={(event) => setCategory(event.target.value as InsightCategory | 'all')}>
            <option value="all">All markets</option>{insightCategories.map((item) => <option key={item} value={item}>{categoryLabels[item]}</option>)}
          </select>
        </label>
        {articles.length ? <ul className="market-news-list">{articles.map((article) => (
          <li key={article.id}>
            <div className="market-news-meta">{article.category} · {article.source} · <time dateTime={article.publishedAt}>{dateFormat.format(new Date(article.publishedAt))}</time></div>
            <h3><a href={article.url} target="_blank" rel="noopener noreferrer">{article.title}<span className="sr-only"> (opens in a new tab)</span></a></h3>
            <p>{article.summary}</p>
          </li>
        ))}</ul> : <p>No articles match this market.</p>}
      </>}
    </GlassPanel>
  )
}
