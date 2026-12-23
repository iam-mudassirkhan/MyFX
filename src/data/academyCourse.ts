export interface LessonPage {
  title: string
  explanation: string
  detail: string
  points: readonly string[]
  example: string
}

interface Chapter {
  id: string
  title: string
  pages: readonly [LessonPage, LessonPage]
}

export const academyChapters: readonly Chapter[] = [
  {
    id: 'trading-basics', title: 'Trading basics', pages: [
      { title: 'Markets and instruments', explanation: 'A market connects buyers and sellers. An instrument is the product or contract whose price you follow.', detail: 'A quote can move as buyers and sellers change the prices they are willing to trade at. Different instruments follow different markets, so check what the symbol represents before interpreting its price.', points: ['A currency pair compares the value of one currency with another.', 'A CFD tracks a price through a contract and does not give ownership of the underlying asset.'], example: 'EUR/USD at 1.10 means one euro is quoted at 1.10 US dollars. This is an example, not a live quote.' },
      { title: 'Positions and orders', explanation: 'A position is exposure to a price movement. An order tells a platform how you want to enter or exit a position.', detail: 'An order and a position are different stages. An order can be pending or cancelled before execution. Once executed, a position may gain or lose value until it is closed.', points: ['A market order seeks execution at the available price.', 'A limit order sets a price boundary and may remain unfilled.'], example: 'A buy limit below the current price waits for the specified price or better. Execution is never guaranteed.' },
    ],
  },
  {
    id: 'technical-analysis', title: 'Technical analysis', pages: [
      { title: 'Reading candlesticks', explanation: 'A candlestick summarizes price movement over a chosen time period.', detail: 'Each candle represents the same interval on a given chart. Switching from a daily to an hourly chart changes the information in each candle, even when you are viewing the same instrument.', points: ['The body shows the opening and closing prices.', 'The wicks show the highest and lowest prices during the period.'], example: 'If a candle opens at 100 and closes at 103, its body shows a rise of 3 units. The wick can extend beyond either value.' },
      { title: 'Trends and price levels', explanation: 'A trend describes the general direction of prices over time. Support and resistance are areas where price has previously reacted.', detail: 'Look at several candles together to distinguish a broader direction from a short move. A level is an area to observe and can break as new information changes the balance of buyers and sellers.', points: ['A rising trend may show higher highs and higher lows.', 'Past reactions do not guarantee the next price move.'], example: 'A price that repeatedly pauses near 100 may make that area useful to watch. It can still move through it.' },
    ],
  },
  {
    id: 'risk-management', title: 'Risk management', pages: [
      { title: 'Understanding exposure', explanation: 'Risk is the possibility of losing money. Position size and price movement both affect the amount at risk.', detail: 'Exposure describes how much a position responds to a price change. Consider the instrument, position size and other open positions together when thinking about possible losses.', points: ['Leverage can magnify gains and losses relative to the amount committed.', 'A larger position generally creates greater exposure to the same price move.'], example: 'A move of 2 units has a larger effect on a position of 10 units than on one of 1 unit, before costs.' },
      { title: 'Planning for losses', explanation: 'A risk plan considers possible losses before a trade and defines how a position will be monitored.', detail: 'An exit plan can include a price level and a review time. Market gaps and limited liquidity can affect execution, so a stop should never be treated as a guaranteed loss limit.', points: ['A stop order can help manage an exit, but gaps can cause a different execution price.', 'Review total exposure across positions that may move together.'], example: 'Two positions linked to the same currency can both lose value when that currency moves against them.' },
    ],
  },
  {
    id: 'market-terminology', title: 'Market terminology', pages: [
      { title: 'Bid, ask and spread', explanation: 'The bid is the price at which a buyer is willing to buy. The ask is the price at which a seller is willing to sell.', detail: 'From a trader’s perspective, buying generally uses the ask and selling generally uses the bid. The difference is one possible trading cost, alongside any other applicable charges.', points: ['The spread is the difference between the ask and bid.', 'Spreads may change as market conditions change.'], example: 'With a bid of 100 and an ask of 101, the spread is 1 unit. These values are illustrative.' },
      { title: 'Margin and leverage', explanation: 'Margin is the amount required to support a leveraged position. Leverage increases exposure relative to that amount.', detail: 'Leverage lets a relatively small margin support a larger exposure. Both gains and losses are based on the exposure, and a fall in account equity may lead to positions being closed.', points: ['Margin is not a maximum-loss guarantee.', 'Requirements can change and depend on the product and account terms.'], example: 'A position with exposure greater than the margin committed can change in value by more than that margin.' },
    ],
  },
  {
    id: 'fundamental-analysis', title: 'Fundamental analysis', pages: [
      { title: 'Economic information', explanation: 'Fundamental analysis considers information about an economy, company or market that may influence value.', detail: 'Analysts compare new information with expectations and previous readings. A stronger number can still produce a muted reaction if market participants already expected it.', points: ['Economic releases can include inflation, employment and growth data.', 'Market reactions often depend on how results compare with expectations.'], example: 'An inflation release may affect currency expectations even when the published figure is close to the previous reading.' },
      { title: 'Company and market context', explanation: 'Company results and broader economic conditions can help explain why market expectations change.', detail: 'Company analysis can include cash flow, debt and the outlook for future activity. Comparing several reporting periods can add context to a single result.', points: ['Revenue and earnings describe different parts of a company’s performance.', 'One report rarely tells the whole story.'], example: 'Revenue can rise while earnings fall if expenses increase faster than sales.' },
    ],
  },
  {
    id: 'market-psychology', title: 'Market psychology', pages: [
      { title: 'Recognising decision bias', explanation: 'Emotions and mental shortcuts can influence trading decisions, especially during fast market moves.', detail: 'Bias can affect which information you notice and how quickly you act. Writing down both supporting and opposing evidence can help make your reasoning easier to review later.', points: ['Confirmation bias can make supporting information feel more convincing.', 'Fear of missing out can encourage rushed decisions.'], example: 'After a sharp price rise, a trader might focus only on optimistic commentary and overlook contrary evidence.' },
      { title: 'Building a review routine', explanation: 'A consistent review process can help you notice patterns in your decisions and understand your own reactions.', detail: 'A useful journal records the setup, intended risk and outcome in a consistent way. Looking back over several decisions may show habits that are hard to notice from one trade.', points: ['Record the reason for a decision and what would change your view.', 'Review the process separately from whether a single outcome was positive.'], example: 'A journal can reveal repeated rushed entries even when some of those trades ended profitably.' },
    ],
  },
]

export const lessonPath = (chapter: string, page: number) => `/academy/${chapter}/${page}`
export const quizPath = '/academy/quiz'
export const lessonId = (chapter: string, page: number) => `${chapter}/${page}`
export const allLessonIds = academyChapters.flatMap((chapter) => chapter.pages.map((_, index) => lessonId(chapter.id, index + 1)))

export const demoQuiz = {
  passMarks: 5,
  credit: 100,
  questions: [
    { question: 'What does a CFD generally track?', options: ['A price movement through a contract', 'Direct ownership of the underlying asset', 'A guaranteed return'], answer: 0 },
    { question: 'What do candlestick wicks show?', options: ['Only the opening price', 'The high and low during the period', 'The spread charged'], answer: 1 },
    { question: 'What can leverage do?', options: ['Remove the possibility of loss', 'Guarantee execution', 'Magnify both gains and losses'], answer: 2 },
    { question: 'What is the spread?', options: ['The difference between ask and bid', 'The total position size', 'The holding period'], answer: 0 },
    { question: 'Why might an economic release move a market?', options: ['It guarantees a price direction', 'It can change expectations', 'It sets every trading price'], answer: 1 },
    { question: 'Which is an example of confirmation bias?', options: ['Reviewing both sides of an argument', 'Recording the reasons for a decision', 'Seeking only information that supports an existing view'], answer: 2 },
  ],
} as const
