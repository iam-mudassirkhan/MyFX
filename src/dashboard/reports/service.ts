import type { PortalServices } from '../domain'
import type { HistoryTransaction } from '../transactionDomain'
import { totals } from '../partner/model'
import {
  boundary,
  decimal,
  demoNotice,
  financialStatuses,
  reportTitles,
  reportTypes,
  type ReportQuery,
  type ReportService,
  type ReportSnapshot,
} from './model'

export function reconcile(opening: number | null, movements: readonly number[], complete: boolean) {
  if (!complete || opening === null) return null
  if (!Number.isSafeInteger(opening)) throw Error('Invalid balance.')
  const closing = movements.reduce((a, b) => {
    if (!Number.isSafeInteger(b) || !Number.isSafeInteger(a + b)) throw Error('Invalid balance.')
    return a + b
  }, opening)
  return closing
}
export function activityTotals(rows: readonly HistoryTransaction[], account: string) {
  const sum = { deposits: 0, withdrawals: 0, incoming: 0, outgoing: 0, unknownTransfer: 0, fees: 0, pending: 0 }
  const seen = new Set<string>()
  for (const r of rows) {
    if (r.amount.currency !== 'USD' || r.requested.currency !== 'USD' || (r.fee && r.fee.currency !== 'USD'))
      throw Error('Currency conversion is unavailable.')
    if (seen.has(r.id)) throw Error('Duplicate transaction.')
    seen.add(r.id)
    if (r.status !== 'completed') {
      if (
        [
          'pending',
          'pending_review',
          'information_required',
          'approved',
          'processing',
          'reconciliation_required',
        ].includes(r.status)
      )
        sum.pending++
      continue
    }
    // Requested principal excludes on-top fees included in account debits.
    const n = Math.abs(r.requested.minor)
    if (!Number.isSafeInteger(n)) throw Error('Invalid amount.')
    if (r.type === 'deposit') sum.deposits += n
    else if (r.type === 'withdrawal') sum.withdrawals += n
    else if (!r.destinationId) sum.unknownTransfer += n
    else if (account === r.destinationId) sum.incoming += n
    else sum.outgoing += n
    if (r.fee) sum.fees += Math.abs(r.fee.minor)
  }
  if (!Object.values(sum).every(Number.isSafeInteger)) throw Error('Invalid total.')
  return sum
}
export function createReportService(services: () => PortalServices): ReportService {
  return {
    async generate(owner, q: ReportQuery, signal): Promise<ReportSnapshot> {
      signal.throwIfAborted()
      if (!reportTypes.includes(q.type)) throw Error('Unknown report.')
      if (
        q.status &&
        !(
          q.type === 'commissions'
            ? ['Pending', 'Approved', 'Paid', 'Rejected']
            : ['transactions', 'account-statement', 'deposits', 'withdrawals', 'transfers'].includes(q.type)
              ? financialStatuses
              : []
        ).includes(q.status)
      )
        throw Error('Invalid status filter.')
      const start = boundary(q.from),
        end = boundary(q.to, true)
      if (start >= end) throw Error('End date must be on or after the start date.')
      const s = services()
      const accounts = (await s.accounts.list(owner, signal)).items
      const partner = ['commissions', 'referrals', 'sub-affiliates'].includes(q.type)
      const selected = accounts.find((a) => a.id === q.account)
      if (!partner && q.account !== 'all-live' && !selected) throw Error('Account unavailable.')
      if (!partner && selected?.kind === 'demo' && !['account-statement', 'trading-performance'].includes(q.type))
        throw Error('Live account required.')
      if (partner && q.account !== 'partner') throw Error('Partner scope unavailable.')
      const scope = partner ? 'Partner' : (selected?.reference ?? 'All live accounts')
      const snapshot: ReportSnapshot = {
        title: reportTitles[q.type],
        type: q.type,
        scope,
        from: q.from,
        to: q.to,
        generated: new Date().toISOString(),
        currency: 'USD',
        notice: demoNotice + '.',
        summary: [],
        columns: [],
        rows: [],
      }
      const inPeriod = (at: string) => Date.parse(at) >= start && Date.parse(at) < end
      const amount = (n: number) => decimal(n) + ' USD'
      const add = (label: string, value: string) => snapshot.summary.push({ label, value })
      if (partner) {
        const p = await s.partner.read(owner, signal)
        if (p.profile.status !== 'Active') throw Error('Partner unavailable.')
        snapshot.scope = p.profile.id
        if (q.type === 'commissions') {
          const rows = p.commissions.filter(
            (c) =>
              inPeriod(c.date) &&
              (!q.status || c.status === q.status) &&
              (!q.category || c.category === q.category) &&
              (!q.reference || c.client === q.reference),
          )
          const t = totals(rows)
          for (const k of ['Pending', 'Approved', 'Paid', 'Rejected', 'earned'] as const)
            add(k === 'earned' ? 'Earned (approved + paid)' : k, amount(t[k]))
          snapshot.columns = [
            'Reference',
            'Recorded UTC',
            'Category',
            'Client',
            'Amount',
            'Currency',
            'Status',
            'Last status UTC',
          ]
          snapshot.rows = rows.map((c) => [
            c.id,
            c.date,
            c.category,
            c.client,
            decimal(c.amount.minor),
            c.amount.currency,
            c.status,
            c.history.at(-1)!.at,
          ])
          snapshot.notice += ' Period uses recorded date. Paid is current status, not period payouts.'
        } else if (q.type === 'referrals') {
          const rows = p.clients.filter((c) => inPeriod(c.date) && (!q.category || c.campaign === q.category))
          add('Registrations', String(rows.length))
          add('Funded', String(rows.filter((c) => c.funded).length))
          snapshot.columns = ['Masked reference', 'Campaign', 'Registered UTC', 'Verified', 'Funded', 'Active']
          snapshot.rows = rows.map((c) => [
            c.id,
            c.campaign,
            c.date,
            String(c.verified),
            String(c.funded),
            String(c.active),
          ])
        } else {
          const rows = p.network.filter((c) => inPeriod(c.date))
          add('Direct partners enrolled', String(rows.length))
          add('Network registrations', String(rows.reduce((a, c) => a + c.referrals, 0)))
          snapshot.columns = ['Partner reference', 'Enrolled UTC', 'Status', 'Referrals']
          snapshot.rows = rows.map((c) => [c.id, c.date, c.status, String(c.referrals)])
          snapshot.notice += ' Referral counts are current snapshots for partners enrolled in the period.'
        }
      } else if (q.type === 'trading-performance') {
        const targets = selected ? [selected] : accounts.filter((a) => a.kind === 'live')
        snapshot.columns = ['Account', 'Snapshot UTC', 'Illustrative equity', 'Currency']
        for (const a of targets) {
          const points = await s.accounts.performance(owner, a.id, '1Y', signal)
          for (const p of points ?? []) {
            if (p.equity.currency !== 'USD') throw Error('Currency conversion is unavailable.')
            if (inPeriod(p.at)) snapshot.rows.push([a.reference, p.at, decimal(p.equity.minor), p.equity.currency])
          }
        }
        add('Illustrative points', String(snapshot.rows.length))
        snapshot.notice +=
          ' Illustrative equity series only. MT5 trades, realized P&L and historical margin are unavailable.'
      } else {
        snapshot.notice += ' Financial activity uses request creation dates and current statuses.'
        const type =
          q.type === 'deposits'
            ? 'deposit'
            : q.type === 'withdrawals'
              ? 'withdrawal'
              : q.type === 'transfers'
                ? 'transfer'
                : 'all'
        const rows: HistoryTransaction[] = []
        let cursor: string | undefined
        do {
          const page = await s.history.list(
            owner,
            { accountId: selected?.id, from: q.from, to: q.to, type, cursor, limit: 100 },
            signal,
          )
          rows.push(
            ...page.items.filter(
              (r) =>
                (selected || accounts.some((a) => a.id === r.accountId && a.kind === 'live')) &&
                (!q.status || r.status === q.status),
            ),
          )
          cursor = page.nextCursor
          if (rows.length > 10000) throw Error('Report exceeds the local export limit.')
        } while (cursor)
        const t = activityTotals(rows, selected?.id ?? '')
        add('Completed deposits', amount(t.deposits))
        add('Completed withdrawal principal', amount(t.withdrawals))
        add('Net external funding before fees', amount(t.deposits - t.withdrawals))
        add(
          selected ? 'Incoming transfers' : 'Internal transfers (volume)',
          amount(selected ? t.incoming : t.incoming + t.outgoing + t.unknownTransfer),
        )
        if (selected) {
          add('Outgoing transfers', amount(t.outgoing))
          if (t.unknownTransfer) add('Transfers with unknown direction', amount(t.unknownTransfer))
        }
        add('Pending records', String(t.pending))
        add('Known recorded fees', amount(t.fees))
        if (rows.some((r) => r.status === 'completed' && !r.fee))
          snapshot.notice += ' Some historical fees were not recorded.'
        if (rows.some((r) => r.type === 'transfer' && !r.destinationId))
          snapshot.notice += ' Some historical transfers lack destination details.'
        const pending = rows.filter((r) =>
          [
            'pending',
            'pending_review',
            'information_required',
            'approved',
            'processing',
            'reconciliation_required',
          ].includes(r.status),
        )
        for (const kind of ['deposit', 'withdrawal'] as const) {
          const n = pending.filter((r) => r.type === kind).reduce((sum, r) => sum + Math.abs(r.requested.minor), 0)
          add(kind === 'deposit' ? 'Pending deposits requested' : 'Pending withdrawals requested', amount(n))
        }
        const current = await s.withdrawals.accounts(owner, signal)
        const reserved = current
          .filter((a) => (selected ? a.account.id === selected.id : a.account.kind === 'live'))
          .reduce((n, a) => {
            if (a.funds.reserved.currency !== 'USD') throw Error('Currency conversion is unavailable.')
            return n + a.funds.reserved.minor
          }, 0)
        add('Current reserved funds (snapshot)', amount(reserved))
        if (q.type === 'account-statement') {
          add('Opening balance', 'Unavailable')
          add('Closing balance', 'Unavailable')
          snapshot.notice += ' Complete historical ledger and balance snapshots are unavailable. Activity is partial.'
        }
        snapshot.columns = [
          'Reference',
          'Created UTC',
          'Type',
          'Account',
          'Destination',
          'Method',
          'Requested',
          'Amount',
          'Fee',
          'Currency',
          'Status',
        ]
        snapshot.rows = rows.map((r) => [
          r.id,
          r.createdAt,
          r.type,
          r.accountReference,
          r.destinationReference ?? '',
          r.method,
          decimal(r.requested.minor),
          decimal(r.amount.minor),
          r.fee ? decimal(r.fee.minor) : 'Unknown',
          r.amount.currency,
          r.status,
        ])
      }
      signal.throwIfAborted()
      return snapshot
    },
  }
}
