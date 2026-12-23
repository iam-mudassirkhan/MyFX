import { ToolPageLayout } from '../components/tools/ToolPageLayout'
import { TradingCalculator } from '../components/tools/TradingCalculator'
import { Section } from '../components/ui/Section'
import { tools } from '../data/homepage'
import { calculatorInfo, type CalculatorKind } from '../data/tradingCalculations'
import '../styles/trading-tools.css'

const calculators: CalculatorKind[] = ['profit-loss', 'margin', 'pip', 'position-size']

export function TradingCalculatorsPage() {
  return (
    <ToolPageLayout
      title="Trading calculators" accent="" breadcrumb="Tools / Trading calculators"
      description={tools[0].description}
      art="calculator" artworkAlt="Black and silver trading calculator"
    >
      <Section id="calculator-resources" title="Trading calculators" subtitle="Use your own assumptions to explore illustrative forex estimates.">
        <nav className="calculator-nav" aria-label="Calculators">
          {calculators.map((kind) => <a key={kind} href={'#' + kind}>{calculatorInfo[kind].title}</a>)}
        </nav>
        {calculators.map((kind) => <TradingCalculator key={kind} kind={kind} />)}
      </Section>
    </ToolPageLayout>
  )
}
