export interface TradingTopic {
  id: string
  title: string
  summary: string
  points: readonly string[]
  example?: string
}

export const tradingTopics: readonly TradingTopic[] = [
  {
    id: 'markets',
    title: 'Markets and instruments',
    summary: 'A market brings buyers and sellers together. An instrument is the product whose price you follow or trade.',
    points: [
      'Forex quotes one currency against another. EUR/USD shows the value of one euro in US dollars.',
      'Other markets include shares, commodities, indices and crypto. A CFD follows a price movement through a contract and does not give ownership of the underlying asset.',
    ],
  },
  {
    id: 'positions',
    title: 'Buy, sell and positions',
    summary: 'A position is an open trade. Its value changes as the market price moves.',
    points: [
      'A long position generally benefits when the price rises and loses value when it falls.',
      'A short position generally benefits when the price falls and loses value when it rises. Availability depends on the product and account.',
    ],
    example: 'If a hypothetical long position opens at 100 and closes at 103, the price movement is +3 per unit before costs.',
  },
  {
    id: 'spread',
    title: 'Bid, ask and spread',
    summary: 'The bid is the price available to sell and the ask is the price available to buy. The difference is the spread.',
    points: [
      'Spreads can change with market conditions and liquidity.',
      'Some accounts also charge a separate commission. Check the account’s published terms for the applicable costs.',
    ],
    example: 'Illustrative EUR/USD quote: bid 1.1000 and ask 1.1002. The spread is 0.0002, or 2 pips.',
  },
  {
    id: 'size',
    title: 'Trade size, lots and pips',
    summary: 'Trade size determines how much exposure a position represents and how strongly price changes affect it.',
    points: [
      'A lot is a standardized trading quantity. The contract size depends on the instrument and broker.',
      'A pip is a common unit of price movement in forex. Most currency pairs use 0.0001 per pip, while many yen pairs use 0.01.',
    ],
  },
  {
    id: 'orders',
    title: 'Common order types',
    summary: 'An order tells a broker how you want to enter or exit a position.',
    points: [
      'A market order seeks execution at the available market price. The execution price can differ from the quote.',
      'A limit order sets a maximum buy price or minimum sell price. It may remain unfilled.',
      'A stop order triggers when its stop price is reached. A standard stop can execute at a different price, especially in fast markets.',
    ],
  },
  {
    id: 'leverage',
    title: 'Leverage and margin',
    summary: 'Leverage allows exposure larger than the funds set aside for a position. It increases the impact of price movements in both directions.',
    points: [
      'Margin is the amount required to open or maintain a leveraged position. Requirements vary by instrument and account.',
      'If account equity falls below required levels, positions may be closed. Losses can be substantial.',
    ],
    example: 'At an illustrative 10:1 ratio, 100 of margin supports 1,000 of exposure. A 1% price move changes the position value by about 10 before costs.',
  },
  {
    id: 'overnight',
    title: 'Overnight financing and swap',
    summary: 'Holding certain positions past the broker’s daily cutoff can result in an overnight financing adjustment.',
    points: [
      'A swap can be a debit or credit, depending on the instrument, direction and applicable rate.',
      'Rates and charging schedules vary. Review the published contract specifications before holding a position overnight.',
    ],
  },
  {
    id: 'risk',
    title: 'Understanding trading risk',
    summary: 'Prices can move against a position, and leveraged trading can magnify losses.',
    points: [
      'A stop-loss can help define an exit trigger, but the execution price may differ from the stop level.',
      'Consider the amount at risk, potential costs and market conditions when learning how a position behaves. Practice environments can help explain order mechanics.',
    ],
  },
]
