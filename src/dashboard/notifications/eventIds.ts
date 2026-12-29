// Preserve the original ID for the first occurrence of a status. Later visits
// to the same status are separate events with their own read state.
export function verificationEventId(requestId: string, history: readonly { status: string }[], index: number) {
  const status = history[index]?.status
  if (!status) throw new Error('Verification event unavailable.')
  const repeated = history.slice(0, index).some(event => event.status === status)
  return requestId + '-' + status + (repeated ? '-event-' + index : '')
}
