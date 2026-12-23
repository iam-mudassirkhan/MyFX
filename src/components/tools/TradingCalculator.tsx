import { useState } from 'react'
import { GlassPanel } from '../ui/GlassPanel'
import { accountCurrencies, calculate, calculatorInfo, exampleInputs, forexPairs, pipSize, quoteCurrency, type CalculatorInputs, type CalculatorKind, type ForexPair } from '../../data/tradingCalculations'

const fields: Record<CalculatorKind, readonly (keyof CalculatorInputs)[]> = {
  'profit-loss': ['direction', 'entry', 'exit', 'units'],
  margin: ['entry', 'units', 'leverage'],
  pip: ['units'],
  'position-size': ['balance', 'riskPercent', 'stopPips'],
}
const labels: Partial<Record<keyof CalculatorInputs, string>> = {
  entry: 'Entry price', exit: 'Exit price', units: 'Position size (base units)', leverage: 'Leverage (e.g. 20 for 20:1)',
  balance: 'Account balance', riskPercent: 'Risk percentage', stopPips: 'Stop distance (pips)',
}
const format = (value: number) => Math.abs(value) > 0 && Math.abs(value) < 0.00000001
  ? value.toExponential(3) : new Intl.NumberFormat('en-US', { maximumFractionDigits: 8 }).format(value)

export function TradingCalculator({ kind }: { kind: CalculatorKind }) {
  const [input, setInput] = useState<CalculatorInputs>({ ...exampleInputs })
  const result = calculate(kind, input)
  const quote = quoteCurrency(input.pair)
  const info = calculatorInfo[kind]
  function change(field: keyof CalculatorInputs, value: string) {
    setInput((previous) => {
      const next = { ...previous, [field]: value } as CalculatorInputs
      if (field === 'pair' || field === 'account') next.rate = ''
      if (field === 'pair') {
        const yen = quoteCurrency(value as ForexPair) === 'JPY'
        next.entry = yen ? '150.00' : '1.1000'
        next.exit = yen ? '150.50' : '1.1050'
      }
      return next
    })
  }
  function errorFor(field: string) {
    return !result.ok ? result.errors[field as keyof typeof result.errors] : undefined
  }
  return (
    <section id={kind} className="calculator-section" aria-labelledby={`${kind}-title`}>
      <div className="calculator-heading">
        <h2 id={`${kind}-title`}>{info.title}</h2><p>{info.description}</p>
      </div>
      <GlassPanel className="calculator-panel">
        <form className="calculator-fields" noValidate onSubmit={(event) => event.preventDefault()}>
          <label>Currency pair
            <select aria-label="Currency pair" value={input.pair} onChange={(event) => change('pair', event.target.value)}>
              {forexPairs.map((pair) => <option key={pair}>{pair}</option>)}
            </select>
          </label>
          <label>Account currency
            <select aria-label="Account currency" value={input.account} onChange={(event) => change('account', event.target.value)}>
              {accountCurrencies.map((currency) => <option key={currency}>{currency}</option>)}
            </select>
          </label>
          {fields[kind].map((field) => field === 'direction' ? (
            <label key={field}>Trade direction
              <select aria-label="Trade direction" value={input.direction} onChange={(event) => change(field, event.target.value)}>
                <option value="buy">Buy</option><option value="sell">Sell</option>
              </select>
            </label>
          ) : (
            <label key={field}>{labels[field]}
              <input type="number" inputMode="decimal" step="any" min="0" value={input[field]}
                aria-invalid={!!errorFor(field)} aria-describedby={errorFor(field) ? `${kind}-${field}-error` : undefined}
                onChange={(event) => change(field, event.target.value)} />
              {errorFor(field) && <small id={`${kind}-${field}-error`} className="calculator-error">{errorFor(field)}</small>}
            </label>
          ))}
          {quote !== input.account && <label>Conversion rate
            <input type="number" inputMode="decimal" step="any" min="0" value={input.rate} placeholder="Enter rate"
              aria-invalid={!!errorFor('rate')} aria-describedby={`${kind}-rate-hint`}
              onChange={(event) => change('rate', event.target.value)} />
            <small id={`${kind}-rate-hint`}>1 {quote} in {input.account}. Enter a rate manually.{errorFor('rate') && <span className="calculator-error"> {errorFor('rate')}</span>}</small>
          </label>}
          <button type="button" className="fx-button fx-outline calculator-reset" onClick={() => setInput({ ...exampleInputs })}><span>Reset example</span></button>
        </form>
        <div className="calculator-result" aria-live="polite" aria-atomic="true">
          <span>{info.result}</span>
          {result.ok ? <>
            <strong>{format(result.amount)} <small>{result.unit}</small></strong>
            {result.detail && result.detailAmount !== undefined && <p>{result.detail} · {format(result.detailAmount)} {result.detailUnit}</p>}
            {kind === 'pip' && <p>Standard pip size · {pipSize(input.pair)}</p>}
          </> : <p>{result.message || 'Complete the highlighted inputs to see an estimate.'}</p>}
          <p className="calculator-disclaimer">Illustrative estimate. Excludes fees, spread and slippage. Actual broker requirements may differ.</p>
        </div>
      </GlassPanel>
    </section>
  )
}
