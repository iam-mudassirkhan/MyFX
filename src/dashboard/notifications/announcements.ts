import type { Announcement } from './model'
// Illustrative content only. Publication and audience approval belong to a future backend.
export const demoAnnouncements: readonly Announcement[] = [
  { id: 'dashboard-guide', title: 'Explore your client dashboard', summary: 'A guide to the tools available in this demonstration.',
    message: 'This demonstration introduces the account overview, transaction history, reports and notification center. All displayed activity is synthetic.',
    category: 'General information', priority: 'general', publishedAt: '2025-01-24T09:00:00Z',
    startsAt: '2025-01-24T09:00:00Z', endsAt: '2030-01-01T00:00:00Z', state: 'published', audience: 'clients', visibility: 'public' },
  { id: 'report-guide', title: 'Reports and statements guide', summary: 'Learn how the demo report exports are organized.',
    message: 'Use Reports to review available sample statements and export a filtered snapshot. Exports contain demonstration data only.',
    category: 'Platform update', priority: 'important', publishedAt: '2025-01-28T09:00:00Z',
    startsAt: '2025-01-28T09:00:00Z', endsAt: '2030-01-01T00:00:00Z', state: 'published', audience: 'clients', visibility: 'public' },
  { id: 'scheduled-example', title: 'Scheduled example', summary: 'Internal lifecycle fixture.', message: 'Synthetic scheduled fixture.',
    category: 'Maintenance', priority: 'general', publishedAt: '2099-01-01T00:00:00Z',
    startsAt: '2099-01-01T00:00:00Z', endsAt: '2099-01-02T00:00:00Z', state: 'scheduled', audience: 'clients', visibility: 'public' },
  { id: 'staff-example', title: 'Staff example', summary: 'Internal fixture.', message: 'Synthetic staff fixture.',
    category: 'Service update', priority: 'critical', publishedAt: '2025-01-01T00:00:00Z',
    startsAt: '2025-01-01T00:00:00Z', endsAt: '2030-01-01T00:00:00Z', state: 'published', audience: 'staff', visibility: 'hidden' },
]
export function visibleAnnouncement(a: Announcement, now: number): boolean {
  const published = Date.parse(a.publishedAt), start = Date.parse(a.startsAt), end = Date.parse(a.endsAt)
  return a.visibility === 'public' && a.audience === 'clients' && (a.state === 'published' || a.state === 'scheduled')
    && [published, start, end, now].every(Number.isFinite) && published <= now && start <= now && now < end
}
