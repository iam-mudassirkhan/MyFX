export function ResourceStatus({ status, retry }: { status: 'loading' | 'error'; retry: () => void }) {
  return status === 'loading'
    ? <p className="portal-data-state" role="status">Loading demo data…</p>
    : <div className="portal-data-state"><p role="alert">This data couldn’t be loaded.</p><button type="button" onClick={retry}>Try again</button></div>
}
