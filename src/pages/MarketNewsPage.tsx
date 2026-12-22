import { ToolPageLayout } from '../components/tools/ToolPageLayout'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Section } from '../components/ui/Section'
import { marketInsights } from '../data/toolResources'

export function MarketNewsPage() {
  return (
    <ToolPageLayout
      title="Market news" accent="and analysis." breadcrumb="Tools & resources"
      description="Market news and analysis will be added after data-provider integration."
      art="globe" artworkAlt="Polished black and silver globe"
    >
      <Section id="market-insights" title="Market insights" subtitle="Live news not connected in this design preview.">
        <div className="fx-grid fx-three tool-resource-grid">
          {marketInsights.map((insight) => (
            <article className="fx-card tool-resource-card" key={insight.title}>
              <img src={`/foxnance/home-icons/${insight.art}.webp`} alt="" width="600" height="420" loading="lazy" decoding="async" />
              <h3>{insight.title}</h3>
              <p>{insight.description}</p>
            </article>
          ))}
        </div>
      </Section>
      <GlassPanel className="fx-card tool-information">
        <h2>Market updates</h2>
        <p>Verified news items and analysis will appear after provider integration.</p>
      </GlassPanel>
    </ToolPageLayout>
  )
}
