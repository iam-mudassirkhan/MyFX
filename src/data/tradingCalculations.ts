export type CalculatorKind = 'profit-loss' | 'margin' | 'pip' | 'position-size'
export const calculatorInfo: Record<CalculatorKind, { title: string; description: string; result: string }> = {
  'profit-loss': { title: 'Profit & loss', description: 'Estimate the gross outcome of a forex position.', result: 'Estimated profit / loss' },
  margin: { title: 'Margin calculator', description: 'Estimate margin using your own leverage assumption.', result: 'Estimated margin' },
  pip: { title: 'Pip value', description: 'Estimate the value of one pip in your account currency.', result: 'Value per pip' },
  'position-size': { title: 'Position size', description: 'Estimate position units from a risk budget and stop distance.', result: 'Estimated position size' },
}
export const forexPairs = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'USD/CHF', 'AUD/USD', 'EUR/GBP'] as const
export const accountCurrencies = ['USD', 'EUR', 'GBP', 'JPY', 'CHF', 'AUD'] as const
export type ForexPair = (typeof forexPairs)[number]
export type AccountCurrency = (typeof accountCurrencies)[number]

export interface CalculatorInputs {
  pair: ForexPair
  account: AccountCurrency
  direction: 'buy' | 'sell'
  entry: string
  exit: string
  units: string
  leverage: string
  rate: string
  balance: string
  riskPercent: string
  stopPips: string
}

export const exampleInputs: CalculatorInputs = {
  pair: 'EUR/USD', account: 'USD', direction: 'buy', entry: '1.1000', exit: '1.1050',
  units: '10000', leverage: '20', rate: '', balance: '10000', riskPercent: '1', stopPips: '50',
}

export const quoteCurrency = (pair: ForexPair) => pair.split('/')[1]
export const pipSize = (pair: ForexPair) => quoteCurrency(pair) === 'JPY' ? 0.01 : 0.0001

type Field = 'entry' | 'exit' | 'units' | 'leverage' | 'rate' | 'balance' | 'riskPercent' | 'stopPips'
type Result = { ok: true; amount: number; unit: string; detail?: string; detailAmount?: number; detailUnit?: string }
  | { ok: false; errors: Partial<Record<Field, string>>; message?: string }

export function calculate(kind: CalculatorKind, input: CalculatorInputs): Result {
  const errors: Partial<Record<Field, string>> = {}
  function positive(field: Field) {
    const value = Number(input[field])
    if (!input[field].trim() || !Number.isFinite(value) || value <= 0) errors[field] = 'Enter a number greater than zero.'
    return value
  }
  const rate = quoteCurrency(input.pair) === input.account ? 1 : positive('rate')
  const units = kind !== 'position-size' ? positive('units') : 0
  let amount: number
  let unit: string = input.account
  let detail: string | undefined
  let detailAmount: number | undefined
  let detailUnit: string | undefined
  if (kind === 'profit-loss') {
    const entry = positive('entry')
    const exit = positive('exit')
    amount = (exit - entry) * units * (input.direction === 'buy' ? 1 : -1) * rate
  } else if (kind === 'margin') {
    const entry = positive('entry')
    const leverage = positive('leverage')
    if (leverage > 0 && leverage < 1) errors.leverage = 'Leverage must be at least 1.'
    detail = 'Position value'
    detailAmount = entry * units * rate
    detailUnit = input.account
    amount = detailAmount / leverage
  } else if (kind === 'pip') {
    amount = units * pipSize(input.pair) * rate
  } else {
    const balance = positive('balance')
    const riskPercent = positive('riskPercent')
    const stopPips = positive('stopPips')
    if (riskPercent > 100) errors.riskPercent = 'Enter a percentage of 100 or less.'
    detail = 'Risk budget'
    detailAmount = balance * riskPercent / 100
    detailUnit = input.account
    amount = detailAmount / (stopPips * pipSize(input.pair) * rate)
    unit = input.pair.split('/')[0] + ' units'
  }
  if (Object.keys(errors).length) return { ok: false, errors }
  if (!Number.isFinite(amount) || (detailAmount !== undefined && !Number.isFinite(detailAmount))) {
    return { ok: false, errors, message: 'These values are too large to calculate.' }
  }
  return { ok: true, amount, unit, detail, detailAmount, detailUnit }
}
