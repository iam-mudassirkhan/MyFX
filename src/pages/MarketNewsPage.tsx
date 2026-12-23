import { useLayoutEffect, useRef, useState } from 'react'
import { ToolPageLayout } from '../components/tools/ToolPageLayout'
import { MarketNewsUpdates } from '../components/tools/MarketNewsUpdates'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Section } from '../components/ui/Section'
import { marketInsights, type InsightCategory } from '../data/marketInsights'
import { useMarketNews } from '../hooks/useMarketNews'
import '../styles/market-insights.css'

function focusDetail(heading: HTMLHeadingElement | null) {
  if (!heading) return
  heading.focus({ preventScroll: true })
  heading.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' })
}

export function MarketNewsPage() {
  const [selected, setSelected] = useState<InsightCategory>('forex')
  const detailHeading = useRef<HTMLHeadingElement>(null)
  const focusRequested = useRef(false)
  const news = useMarketNews()
  const customNews = Boolean(import.meta.env.VITE_MARKET_NEWS_ENDPOINT?.trim())
  const insight = marketInsights.find((item) => item.id === selected) ?? marketInsights[0]
  const related = (news.feed?.articles ?? []).filter((article) => article.category === selected)
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt)).slice(0, 3)
  useLayoutEffect(() => {
    if (!focusRequested.current) return
    focusRequested.current = false
    focusDetail(detailHeading.current)
  }, [selected])

  function select(id: InsightCategory) {
    if (id === selected) {
      focusDetail(detailHeading.current)
      return
    }
    focusRequested.current = true
    setSelected(id)
  }
  return (
    <ToolPageLayout
      title="Market news" accent="and analysis." breadcrumb="Tools & resources"
      description="Explore market research across forex, metals, indices, commodities and crypto CFDs."
      art="globe" artworkAlt="Polished black and silver globe"
    >
      <Section id="market-insights" title="Market insights" subtitle="Explore market themes and research sources. These guides are educational.">
        <div className="fx-grid fx-three tool-resource-grid">
          {marketInsights.map((item) => (
            <GlassPanel className={'fx-card tool-resource-card insight-card' + (selected === item.id ? ' is-selected' : '')} key={item.id}>
              <img src={`/foxnance/home-icons/${item.id}.webp`} alt="" width="600" height="420" loading="lazy" decoding="async" />
              <h3><button className="tool-card-action" type="button" aria-pressed={selected === item.id} aria-controls="insight-detail" onClick={() => select(item.id)}><span>{item.title}</span></button></h3>
              <p>{item.description}</p>
            </GlassPanel>
          ))}
        </div>
        <GlassPanel className="insight-detail" id="insight-detail" interactive={false}>
          <div className="insight-kicker">Market guide · Educational</div>
          <h2 ref={detailHeading} tabIndex={-1}>{insight.title}</h2>
          <h3>Market overview</h3>
          <p>{insight.overview}</p>
          <h3>Key drivers</h3>
          <ul>{insight.points.map((point) => <li key={point.title}><strong>{point.title}</strong><span>{point.text}</span></li>)}</ul>
          <h3>What to watch</h3>
          <ul className="insight-watch-list">{insight.watch.map((item) => <li key={item}>{item}</li>)}</ul>
          <h3>Market sentiment</h3>
          <p>Live sentiment is not connected. This guide does not provide a bullish or bearish signal.</p>
          <h3>Related news</h3>
          {customNews && related.length > 0 ? <>
            {news.status === 'stale' && <p role="status">These headlines may be out of date.</p>}
            <ul className="insight-related-list">{related.map((article) => <li key={article.id}>
              <a href={article.url} target="_blank" rel="noopener noreferrer">{article.title}<span className="sr-only"> (opens in a new tab)</span></a>
              <span>{article.source} · <time dateTime={article.publishedAt}>{new Date(article.publishedAt).toLocaleDateString()}</time></span>
            </li>)}</ul>
          </> : <p>{customNews ? 'No related headlines are currently available for this market.' : 'Browse the general TradingView headlines in Market updates below.'}</p>}
          <a href="#market-updates">View market updates</a>
          <h3>Research sources</h3>
          <div className="insight-sources">{insight.sources.map((source) => (
            <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer">{source.name} <span aria-hidden="true">↗</span><span className="sr-only"> (opens in a new tab)</span></a>
          ))}</div>
        </GlassPanel>
      </Section>
      <MarketNewsUpdates news={news} />
    </ToolPageLayout>
  )
}
