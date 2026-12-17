import { useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  ChartNoAxesColumnIncreasing,
  Layers3,
  UserRound,
  Monitor,
  Handshake,
  GraduationCap,
  Info,
  ChevronDown,
  Menu,
  type LucideIcon,
} from 'lucide-react'
import { markets } from '../../data/markets'
import type { DialogView, OpenDialog } from '../../types/markets'
import { Brand } from '../ui/Brand'
import { Modal } from '../ui/Modal'

interface Entry {
  label: string
  view: DialogView
}
interface Group {
  Icon: LucideIcon
  label: string
  items?: Entry[]
  view?: DialogView
}

const groups: Group[] = [
  {
    label: 'Trading',
    Icon: ChartNoAxesColumnIncreasing,
    items: [
      { label: 'Browse instruments', view: { type: 'instruments' } },
      { label: 'My watchlist', view: { type: 'instruments', watchlist: true } },
      { label: 'Market insights', view: { type: 'insights' } },
    ],
  },
  {
    label: 'Markets',
    Icon: Layers3,
    items: markets.map((m) => ({ label: m.name, view: { type: 'instruments', market: m.id } })),
  },
  {
    label: 'Accounts',
    Icon: UserRound,
    items: [
      { label: 'Login', view: { type: 'login' } },
      { label: 'Open Account', view: { type: 'account' } },
    ],
  },
  {
    label: 'Platforms',
    Icon: Monitor,
    items: [
      { label: 'Web platform', view: { type: 'platform' } },
      { label: 'Price explorer', view: { type: 'instruments' } },
    ],
  },
  { label: 'Partners', Icon: Handshake, view: { type: 'partners' } },
  { label: 'Academy', Icon: GraduationCap, view: { type: 'academy' } },
  { label: 'About Us', Icon: Info, view: { type: 'about' } },
]

export function Header({ open, select }: { open: OpenDialog; select: (index: number) => void }) {
  const [expanded, setExpanded] = useState('')
  const [drawer, showDrawer] = useState(false)
  const header = useRef<HTMLElement>(null)
  function close() {
    showDrawer(false)
    setExpanded('')
  }
  function launch(view: DialogView) {
    close()
    open(view)
  }
  useEffect(() => {
    const outside = (e: PointerEvent) => {
      if (!header.current?.contains(e.target as Node)) setExpanded('')
    }
    const resize = () => close()
    const desktop = matchMedia('(min-width: 1100px)')
    desktop.addEventListener('change', resize)
    document.addEventListener('pointerdown', outside)
    return () => {
      desktop.removeEventListener('change', resize)
      document.removeEventListener('pointerdown', outside)
    }
  }, [])
  const nav = (
    <nav
      aria-label="Main"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setExpanded('')
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && expanded) {
          event.preventDefault()
          event.currentTarget.querySelector<HTMLButtonElement>('[aria-expanded=true]')?.focus()
          setExpanded('')
        }
      }}
    >
      {groups.map((group) => {
        const active = expanded === group.label
        return (
          <div key={group.label} className="nav-group">
            <button
              className="nav-trigger"
              aria-current={group.label === 'Markets' ? 'page' : undefined}
              aria-expanded={group.items ? active : undefined}
              onClick={() =>
                group.view ? launch(group.view) : setExpanded(active ? '' : group.label)
              }
            >
              <group.Icon className="nav-icon" size={16} strokeWidth={1.75} />
              {group.label}
              {group.items && <ChevronDown className="chevron" size={13} />}
            </button>
            {active && (
              <div className="dropdown">
                {group.items?.map((item, index) =>
                  group.label === 'Markets' ? (
                    <a
                      key={item.label}
                      href="#markets"
                      onClick={() => {
                        close()
                        select(index)
                      }}
                    >
                      {item.label}
                    </a>
                  ) : (
                    <button key={item.label} onClick={() => launch(item.view)}>
                      {item.label}
                    </button>
                  ),
                )}
              </div>
            )}
          </div>
        )
      })}
    </nav>
  )
  const login = (
    <button className="btn outline-btn" onClick={() => launch({ type: 'login' })}>
      Login
    </button>
  )
  const account = (
    <button className="btn primary" onClick={() => launch({ type: 'account' })}>
      Open Account <ArrowUpRight size={16} />
    </button>
  )
  return (
    <header ref={header}>
      <div className="wrap header-row flex items-center justify-between">
        <Brand />
        <div className="desktop-nav">{nav}</div>
        <div className="flex items-center gap-3">
          <div className="header-login">{login}</div>
          {account}
          <button className="menu-btn" aria-label="Open menu" onClick={() => showDrawer(true)}>
            <Menu />
          </button>
        </div>
      </div>
      {drawer && (
        <Modal drawer onClose={close}>
          <h2 id="dialog-heading">Menu</h2>
          {nav}
          <div className="mt-6 flex gap-3">
            {login}
            {account}
          </div>
        </Modal>
      )}
    </header>
  )
}
