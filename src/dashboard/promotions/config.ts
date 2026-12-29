import type { Campaign, Category } from './model'

function campaign(id: string, title: string, category: Category, artwork: Campaign['artwork'], extra: Partial<Campaign> = {}): Campaign {
  return {
    id, title, category, artwork, description: 'Explore this illustrative Foxnance campaign and its sample participation conditions.',
    start: '2026-01-01T00:00:00Z', end: '2027-12-31T23:59:59Z', state: 'active', visibility: 'public',
    requirements: {}, benefit: { kind: 'recognition', description: 'A simulated participation recognition. No cash or trading credit is awarded.' },
    terms: { id: 'terms-' + id, campaignId: id, version: 'demo-v1', effectiveAt: id === 'archive' ? '2024-01-01T00:00:00Z' : '2026-01-01T00:00:00Z',
      conditions: ['This is a demonstration campaign with no financial benefit.', 'Submitting records a simulated participation request for review.'] },
    ...extra,
  }
}
// Illustrative configuration only. Publication and legal terms require client approval.
export const campaigns: readonly Campaign[] = [
  campaign('welcome', 'Welcome Experience', 'Welcome', 'gift', { featured: true,
    description: 'Explore the Foxnance welcome experience and submit a sample participation request.' }),
  campaign('loyalty', 'Client Loyalty', 'Loyalty', 'trophy', { requirements: { kycApproved: true, activeLiveAccount: true },
    description: 'Explore a provisional loyalty recognition for verified demo clients.' }),
  campaign('partner', 'Partner Recognition', 'Partner', 'partner', { requirements: { activePartner: true },
    description: 'A sample recognition experience for active demo partners.' }),
  campaign('seasonal', 'Seasonal Preview', 'Seasonal', 'calendar', { state: 'scheduled', start: '2028-01-01T00:00:00Z', end: '2028-12-31T23:59:59Z' }),
  campaign('archive', 'Community Preview', 'Welcome', 'gift', { state: 'expired', start: '2024-01-01T00:00:00Z', end: '2024-12-31T23:59:59Z' }),
  campaign('paused', 'Loyalty Preview', 'Loyalty', 'trophy', { state: 'paused' }),
  campaign('draft', 'Unpublished Preview', 'Seasonal', 'calendar', { state: 'draft', visibility: 'hidden' }),
]
