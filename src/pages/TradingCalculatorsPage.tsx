import { ToolPageLayout } from '../components/tools/ToolPageLayout'
import { ToolResourceCard } from '../components/tools/ToolResourceCard'
import { Section } from '../components/ui/Section'
import { toolResources } from '../data/toolResources'
import { tools, type OpenPreview } from '../data/homepage'

export function TradingCalculatorsPage({ open }: { open: OpenPreview }) {
  return (
    <ToolPageLayout
      title="Trading calculators" accent="" breadcrumb="Tools / Trading calculators"
      description={tools[0].description}
      art="calculator" artworkAlt="Black and silver trading calculator"
    >
      <Section id="calculator-resources" title="Trading resources" subtitle={tools[0].body}>
        <div className="fx-grid fx-three tool-resource-grid">
          {toolResources.filter((resource) => ['profit-loss', 'margin', 'pip'].includes(resource.id)).map((resource) => (
            <ToolResourceCard key={resource.id} resource={resource} onPreview={open} />
          ))}
        </div>
      </Section>
    </ToolPageLayout>
  )
}
