import { useState, type ReactNode } from 'react'
import { GlassPanel } from '../../components/ui/GlassPanel'

export type Row = {
  id: string
  date: string
  status: string
  category?: string
  search: string
  amount?: number
  cells: ReactNode[]
}
const size = 6
export function Directory({ rows, columns, title }: { rows: Row[]; columns: string[]; title: string }) {
  const [filter, set] = useState({
    search: '',
    status: '',
    from: '',
    to: '',
    category: '',
    sort: 'Newest',
    page: 0,
  })
  const update = (field: string, value: string) => set({ ...filter, page: 0, [field]: value })
  const invalid = filter.from && filter.to && filter.from > filter.to
  const results = rows
    .filter(
      (r) =>
        (!filter.status || r.status === filter.status) &&
        (!filter.category || r.category === filter.category) &&
        (!filter.from || r.date.slice(0, 10) >= filter.from) &&
        (!filter.to || r.date.slice(0, 10) <= filter.to) &&
        (r.id + ' ' + r.search).toLowerCase().includes(filter.search.trim().toLowerCase()),
    )
    .sort((a, b) =>
      filter.sort === 'Highest amount'
        ? (b.amount ?? 0) - (a.amount ?? 0)
        : filter.sort === 'Oldest'
          ? a.date.localeCompare(b.date)
          : b.date.localeCompare(a.date),
    )
  const start = filter.page * size
  function select(field: 'status' | 'category' | 'sort', label: string, values: string[]) {
    return (
      <label>
        {label}
        <select value={filter[field]} onChange={(e) => update(field, e.target.value)}>
          {field !== 'sort' && <option value="">All</option>}
          {[...new Set(values)].map((v) => (
            <option key={v}>{v}</option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <GlassPanel className="portal-panel" interactive={false}>
      <h2>{title}</h2>
      <div className="ib-filters">
        <label>
          Search
          <input
            type="search"
            placeholder="Name or reference"
            value={filter.search}
            onChange={(e) => update('search', e.target.value)}
          />
        </label>
        {select(
          'status',
          'Status',
          rows.map((r) => r.status),
        )}
        {rows.some((r) => r.category) &&
          select(
            'category',
            'Category',
            rows.map((r) => r.category!),
          )}
        {(['from', 'to'] as const).map((k) => (
          <label key={k}>
            {k === 'from' ? 'From' : 'To'}
            <input type="date" value={filter[k]} onChange={(e) => update(k, e.target.value)} />
          </label>
        ))}
        {select(
          'sort',
          'Sort by',
          rows.some((r) => r.amount !== undefined) ? ['Newest', 'Oldest', 'Highest amount'] : ['Newest', 'Oldest'],
        )}
      </div>
      {invalid ? (
        <p role="alert">Choose an end date on or after the start date.</p>
      ) : !results.length ? (
        <p role="status">No matching records.</p>
      ) : (
        <>
          <table aria-label={title}>
            <thead>
              <tr>
                {columns.map((c) => (
                  <th scope="col" key={c}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {results.slice(start, start + size).map((r) => (
                <tr key={r.id}>
                  {r.cells.map((cell, i) => (
                    <td key={columns[i]} data-label={columns[i]}>
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="ib-row">
            <p role="status">
              {start + 1}–{Math.min(results.length, start + size)} of {results.length}
            </p>
            <div className="ib-row">
              <button
                className="accounts-secondary"
                disabled={!start}
                onClick={() => set({ ...filter, page: filter.page - 1 })}
              >
                Previous
              </button>
              <button
                className="accounts-secondary"
                disabled={start + size >= results.length}
                onClick={() => set({ ...filter, page: filter.page + 1 })}
              >
                Next
              </button>
            </div>
          </div>
        </>
      )}
    </GlassPanel>
  )
}
export function Badge({ value }: { value: string }) {
  return <span className={'ib-badge ib-' + value}>{value}</span>
}
