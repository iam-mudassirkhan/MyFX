import type { Instrument } from '../../types/instruments'
import { Section } from '../ui/Section'
import { GlassPanel } from '../ui/GlassPanel'

export function InstrumentOverviewTable({ rows }: { rows: Instrument[] }) {
  return (
    <Section
      id="overview"
      title="Instrument overview"
      subtitle="Example instruments only; actual availability and specifications will be confirmed."
    >
      <GlassPanel className="instrument-table">
        <table aria-labelledby="overview-title">
          <thead>
            <tr>
              <th scope="col">Instrument</th>
              <th scope="col">Market</th>
              <th scope="col">Trading conditions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ symbol, market, conditions }) => (
              <tr key={symbol}>
                <th scope="row">{symbol}</th>
                <td>{market}</td>
                <td>{conditions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </GlassPanel>
    </Section>
  )
}
