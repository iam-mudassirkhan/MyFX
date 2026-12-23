import { economicCalendarPath, marketNewsPath, tradingCalculatorsPath } from '../routing'

export type ToolArt = 'calculator' | 'globe' | 'calendar' | 'performance' | 'precision' | 'chart'

const artSizes = {
  calculator: [213, 320],
  globe: [315, 320],
  calendar: [320, 310],
  performance: [320, 273],
  precision: [320, 198],
  chart: [320, 257],
} satisfies Record<ToolArt, [number, number]>

export function toolArtwork(art: ToolArt, hero = false) {
  const large = hero && (art === 'calculator' || art === 'globe')
  const size = large ? 900 : 320
  const [width, height] = large ? (art === 'calculator' ? [599, 900] : [886, 900]) : artSizes[art]
  return { src: `/foxnance/tool-art/${art}-${size}.webp`, width, height }
}

export interface ToolResource {
  id: string
  title: string
  description: string
  body: string
  art: ToolArt
  path?: string
}

export const toolResources: ToolResource[] = [
  { id: 'profit-loss', title: 'Profit & loss', description: 'Estimate example position outcomes.', body: 'Estimate gross forex profit or loss.', art: 'performance', path: tradingCalculatorsPath + '#profit-loss' },
  { id: 'margin', title: 'Margin calculator', description: 'Explore margin requirements.', body: 'Estimate margin using your inputs.', art: 'calculator', path: tradingCalculatorsPath + '#margin' },
  { id: 'pip', title: 'Pip value', description: 'Estimate pip values.', body: 'Estimate the value of one pip.', art: 'precision', path: tradingCalculatorsPath + '#pip' },
  { id: 'calendar', title: 'Economic calendar', description: 'Follow market events.', body: 'Explore scheduled economic events and their impact.', art: 'calendar', path: economicCalendarPath },
  { id: 'news', title: 'Market news', description: 'Market analysis and updates.', body: 'Explore market themes and research sources. Live news requires an authorised provider.', art: 'globe', path: marketNewsPath },
  { id: 'charts', title: 'Charts', description: 'Explore trading charts.', body: 'Market charts are currently illustrative. Live chart integration is pending.', art: 'chart' },
]
