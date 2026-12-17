import { useState } from 'react'
import { ArrowRight, Check, LockKeyhole, UserRound } from 'lucide-react'
import { brand } from '../../data/brand'
import { markets, instruments } from '../../data/markets'
import type { DialogView, OpenDialog } from '../../types/markets'

const highlights = [...instruments].sort((a, b) => b.change - a.change)
const top = highlights[0],
  bottom = highlights[highlights.length - 1]

const content = {
  academy: {
    title: 'Reading a market quote',
    body: 'In EUR/USD, the euro is the base currency. The quote shows how many US dollars equal one euro.',
    extra:
      'The percentage compares the sample price with the previous close. A minus sign means the quoted price fell.',
  },
  partners: {
    title: 'Partners',
    body: 'Preview a market walkthrough for your audience. Pick an asset class, compare sample quotes and build a watchlist for a lesson.',
    extra: 'Partner onboarding and referral services are outside this preview.',
  },
  about: {
    title: 'About ' + brand,
    body:
      brand +
      ' is a brokerage website concept that brings six asset classes into one searchable market view.',
    extra:
      'This interactive preview uses fictional prices. It does not offer financial services or accept funds.',
  },
  platform: {
    title: 'Web platform',
    body: 'Use the price explorer on desktop or mobile. Filter by asset class, find a symbol and star it to follow it during this session.',
    extra: 'Choose Watchlist in the filter to see your saved instruments together.',
  },
  insights: {
    title: 'Market insights',
    body:
      'In this sample snapshot, ' +
      top.symbol +
      ' shows the largest rise (+' +
      top.change +
      '%). ' +
      bottom.symbol +
      ' shows the largest fall (' +
      bottom.change +
      '%).',
    extra: 'These comparisons use simulated daily changes across all six categories.',
  },
}

export function Preview({
  view,
  open,
}: {
  view: Exclude<DialogView, { type: 'instruments' }>
  open: OpenDialog
}) {
  const [ready, setReady] = useState(false)
  const [market, setMarket] = useState(markets[0])
  if (view.type === 'account' || view.type === 'login') {
    const login = view.type === 'login'
    return (
      <>
        <h2 id="dialog-heading">{ready ? 'Preview ready' : login ? 'Login' : 'Open Account'}</h2>
        <p>Demo only. No personal details are collected and no real account is created.</p>
        {ready ? (
          <div className="preview-card">
            <Check /> {login ? 'Guest watchlist' : market.name + ' workspace'} ready to explore.
          </div>
        ) : login ? (
          <div className="preview-card">
            <UserRound /> Guest profile <LockKeyhole size={16} className="ml-auto" />
          </div>
        ) : (
          <label className="grid gap-2 my-6 text-sm">
            Choose your starting market
            <select
              value={market.id}
              onChange={(e) => setMarket(markets.find((m) => m.id === e.target.value)!)}
            >
              {markets.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <button
          className="btn primary w-full"
          onClick={() =>
            ready
              ? open({
                  type: 'instruments',
                  market: login ? undefined : market.id,
                  watchlist: login,
                })
              : setReady(true)
          }
        >
          {ready
            ? login
              ? 'View watchlist'
              : 'Explore ' + market.shortName
            : login
              ? 'Continue as guest'
              : 'Preview account'}{' '}
          <ArrowRight size={16} />
        </button>
        <button className="switch" onClick={() => open({ type: login ? 'account' : 'login' })}>
          {login ? 'Preview account setup' : 'Back to login'}
        </button>
      </>
    )
  }
  const info = content[view.type]
  return (
    <>
      <h2 id="dialog-heading">{info.title}</h2>
      <p>{info.body}</p>
      <p>{info.extra}</p>
      <button className="btn primary mt-6" onClick={() => open({ type: 'instruments' })}>
        Browse Instruments <ArrowRight size={16} />
      </button>
    </>
  )
}
