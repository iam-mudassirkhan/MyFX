import { ToolPageLayout } from '../components/tools/ToolPageLayout'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Section } from '../components/ui/Section'
import { calendarRows } from '../data/toolResources'

export function EconomicCalendarPage() {
  return (
    <ToolPageLayout
      title="Economic calendar" accent="Market insight." breadcrumb="Tools & resources"
      description="Calendar integration is planned for the website."
      art="calculator" artworkAlt="Black and silver trading calculator"
    >
      <Section id="upcoming-events" title="Upcoming economic events" subtitle="No live event data is displayed in this concept.">
        <GlassPanel className="fx-card tool-table-panel">
          <div className="tool-table-scroll" role="region" aria-label="Economic calendar preview" tabIndex={0}>
            <table>
              <thead><tr>{['Date / time', 'Currency', 'Event', 'Impact'].map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
              <tbody>{calendarRows.map(([date, currency, event, impact], index) => (
                <tr key={index}><th scope="row">{date}</th><td>{currency}</td><td>{event}</td><td>{impact}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </GlassPanel>
      </Section>
      <GlassPanel className="fx-card tool-information">
        <h2>Market calendar information</h2>
        <p>Filter by date, currency and impact once an appropriate market-data provider is connected.</p>
      </GlassPanel>
    </ToolPageLayout>
  )
}
