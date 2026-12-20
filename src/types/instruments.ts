export interface Candle {
  open: number
  high: number
  low: number
  close: number
}

export interface Instrument {
  symbol: string
  market: string
  conditions: string
}
