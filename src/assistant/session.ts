export const assistantKey = 'foxnance.assistant.v1'
export function clearAssistantSession() {
  try { sessionStorage.removeItem(assistantKey) } catch { /* Storage disabled. */ }
}
