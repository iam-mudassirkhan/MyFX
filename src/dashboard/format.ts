import type { Money } from './domain'

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const amountDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })

export function money(value: Money, signed = false) {
  return (signed && value.minor > 0 ? '+' : '') + dollars.format(value.minor / 100)
}
export function transactionDate(value: string) {
  const date = new Date(value)
  return amountDate.format(date) + ' · ' + time.format(date) + ' UTC'
}
