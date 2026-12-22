import { ToolPageLayout } from '../components/tools/ToolPageLayout'
import { ToolResourceCard } from '../components/tools/ToolResourceCard'
import { Section } from '../components/ui/Section'
import { toolResources } from '../data/toolResources'
import type { OpenPreview } from '../data/homepage'

export function ToolsPage({ open }: { open: OpenPreview }) {
  return (
    <ToolPageLayout
      title="Make informed" accent="decisions." breadcrumb="Tools"
      description="Trading calculators, economic calendar and market resources."
      art="calculator" artworkAlt="Black and silver trading calculator" overview
    >
      <Section id="trading-resources" title="Trading resources">
        <div className="fx-grid fx-three tool-resource-grid">
          {toolResources.map((resource) => (
            <ToolResourceCard key={resource.id} resource={resource} onPreview={open} />
          ))}
        </div>
      </Section>
    </ToolPageLayout>
  )
}
