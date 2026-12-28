export function isDashboardDemoEnabled({ deployment, development, configured }: {
  deployment: string
  development: boolean
  configured?: string
}): boolean {
  // Shared demonstration credentials are never accepted in hosted production.
  if (deployment === 'preview') return configured === 'true'
  if (deployment === 'development' || deployment === 'local') {
    return configured ? configured === 'true' : development
  }
  return false
}
