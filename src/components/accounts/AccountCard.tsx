import { useEffect, useRef } from 'react'
import { deposit, leverage, type TradingAccount } from '../../data/tradingAccounts'
import { compareAccountsPath } from '../../routing'
import { SiteLink } from '../ui/SiteLink'

export function AccountCard({
  account,
  overview = false,
}: {
  account: TradingAccount
  overview?: boolean
}) {
  const card = useRef<HTMLElement>(null)
  const bounds = useRef<DOMRect | null>(null)
  const frame = useRef(0)
  const point = useRef({ x: 0, y: 0 })

  function reset() {
    cancelAnimationFrame(frame.current)
    frame.current = 0
    bounds.current = null
    card.current?.style.removeProperty('--spot-x')
    card.current?.style.removeProperty('--spot-y')
  }

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  return (
    <article
      ref={card}
      className={
        overview
          ? 'account-glass' + (account.isFeatured ? ' account-featured' : '')
          : 'fx-card fx-account'
      }
      onPointerEnter={(event) => {
        if (
          overview &&
          event.pointerType === 'mouse' &&
          matchMedia(
            '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
          ).matches
        )
          bounds.current = event.currentTarget.getBoundingClientRect()
      }}
      onPointerMove={(event) => {
        if (!bounds.current) return
        point.current = {
          x: event.clientX - bounds.current.left,
          y: event.clientY - bounds.current.top,
        }
        if (!frame.current)
          frame.current = requestAnimationFrame(() => {
            frame.current = 0
            card.current?.style.setProperty('--spot-x', point.current.x + 'px')
            card.current?.style.setProperty('--spot-y', point.current.y + 'px')
          })
      }}
      onPointerLeave={reset}
      onPointerCancel={reset}
    >
      {account.isFeatured && overview && account.badgeLabel && (
        <span className="account-badge">{account.badgeLabel}</span>
      )}
      <img
        className="fx-art"
        alt=""
        src={account.artwork}
        width="131"
        height="124"
        loading="lazy"
        decoding="async"
      />
      <h3>{account.title}</h3>
      <strong className={account.accent ? 'fx-red' : ''}>{deposit(account)}</strong>
      <p>Minimum deposit</p>
      <div className="fx-leverage">
        <span>Leverage</span>
        <b>{leverage(account)}</b>
      </div>
      <SiteLink
        className="fx-link"
        href={compareAccountsPath + '#' + account.id}
        aria-label={'View account ' + account.title}
      >
        View account
      </SiteLink>
    </article>
  )
}
