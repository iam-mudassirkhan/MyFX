import { economicCalendarPath, marketNewsPath } from '../routing'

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
  { id: 'profit-loss', title: 'Profit & loss', description: 'Estimate example position outcomes.', body: 'The profit and loss calculator will be available once contract specifications are confirmed.', art: 'performance' },
  { id: 'margin', title: 'Margin calculator', description: 'Explore margin requirements.', body: 'The margin calculator will be available once contract specifications are confirmed.', art: 'calculator' },
  { id: 'pip', title: 'Pip value', description: 'Estimate pip values.', body: 'The pip value calculator will be available once contract specifications are confirmed.', art: 'precision' },
  { id: 'calendar', title: 'Economic calendar', description: 'Follow market events.', body: 'Calendar integration is planned for the website.', art: 'calendar', path: economicCalendarPath },
  { id: 'news', title: 'Market news', description: 'Market analysis and updates.', body: 'Market news and analysis will be added after data-provider integration.', art: 'globe', path: marketNewsPath },
  { id: 'charts', title: 'Charts', description: 'Explore trading charts.', body: 'Market charts are currently illustrative. Live chart integration is pending.', art: 'chart' },
]

export const calendarRows = [
  ['Pending integration', '—', 'Economic calendar feed', '—'],
  ['Pending integration', '—', 'Market event feed', '—'],
  ['Pending integration', '—', 'Economic calendar feed', '—'],
] as const

export const marketInsights = [
  { title: 'Forex analysis', description: 'Market analysis pending.', art: 'forex' },
  { title: 'Metals outlook', description: 'Market commentary pending.', art: 'metals' },
  { title: 'Global indices', description: 'Market news pending.', art: 'indices' },
] as const
