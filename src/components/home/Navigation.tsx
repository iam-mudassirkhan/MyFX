import { SiteLink } from '../ui/SiteLink'
import { academyPath, partnershipsPath, toolsPath, tradingCalculatorsPath, economicCalendarPath, marketNewsPath, usePagePath } from '../../routing'
import { toolResources } from '../../data/toolResources'
import { useEffect, useRef, useState } from 'react'
import { Menu, ChevronDown } from 'lucide-react'
import { Modal } from '../ui/Modal'
import { useAccountAccess } from '../../auth/AccountAccess'
import {
  categories,
  comparison,
  conditions,
  platforms,
  tools,
  company,
  partnership,
  academy,
  type OpenPreview,
  type Preview,
} from '../../data/homepage'

type Link = { label: string; section: string } | { label: string; info: Preview }
type Group = { label: string; section: string; path?: string; links?: { label: string; info: Preview }[] }
const previews = (entries: Preview[]) => entries.map((info) => ({ label: info.title, info }))
const toolMenu = [
  { ...tools[0], path: tradingCalculatorsPath },
  { ...tools[1], path: economicCalendarPath },
  { ...tools[2], path: marketNewsPath },
]
const groups: Group[] = [
  { label: 'Markets', section: 'markets', links: previews(categories) },
  { label: 'Accounts', section: 'accounts', links: previews([comparison, conditions]) },
  { label: 'Platforms', section: 'platforms', links: previews(platforms) },
  { label: 'IB & Partnerships', section: 'partners', path: partnershipsPath },
  { label: 'Academy', section: 'academy', path: academyPath },
  { label: 'Tools', section: 'tools', links: previews(toolMenu) },
  { label: 'Company', section: 'about', links: previews(company) },
]

function Logo() {
  return (
    <SiteLink className="fx-logo" href="/" aria-label="Foxnance homepage">
      <img src="/foxnance/brand.webp" alt="Foxnance" width="580" height="192" />
    </SiteLink>
  )
}

function Navigation({ open, close }: { open: OpenPreview; close: () => void }) {
  const path = usePagePath()
  const [expanded, setExpanded] = useState('')
  const ref = useRef<HTMLElement>(null)
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const accountPinned = useRef(false)
  useEffect(() => () => clearTimeout(hoverTimer.current), [])
  useEffect(() => {
    if (!expanded) return
    function dismiss(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) setExpanded('')
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [expanded])
  function follow() {
    setExpanded('')
    close()
  }
  return (
    <nav
      aria-label="Main"
      ref={ref}
      className="fx-navigation"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setExpanded('')
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && expanded) {
          e.preventDefault()
          ref.current?.querySelector<HTMLButtonElement>('[aria-expanded=true]')?.focus()
          setExpanded('')
        }
      }}
    >
      {groups.map(({ label, section, links, path: destination }) => {
        const active = expanded === section
        return (
          <div
            className="fx-group"
            data-section={section}
            key={section}
            onPointerEnter={(e) => {
              if (!['accounts', 'platforms'].includes(section) || e.pointerType !== 'mouse' || !matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1120px)').matches) return
              clearTimeout(hoverTimer.current)
              setExpanded(section)
            }}
            onPointerLeave={(e) => {
              if (!['accounts', 'platforms'].includes(section) || e.pointerType !== 'mouse' || !matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1120px)').matches) return
              clearTimeout(hoverTimer.current)
              hoverTimer.current = setTimeout(() => {
                if (ref.current?.querySelector('.fx-group > :focus-visible, .fx-options :focus-visible')) return
                accountPinned.current = false
                setExpanded((current) => current === section ? '' : current)
              }, 180)
            }}
          >
            {links ? (
              <>
                <button
                  aria-current={
                    links.some((link) => link.info.path === path) || (section === 'tools' && path === toolsPath) ? 'location' : undefined
                  }
                  aria-expanded={active}
                  onClick={(e) => {
                    if (['accounts', 'platforms'].includes(section) && e.detail > 0 && matchMedia('(hover: hover) and (pointer: fine) and (min-width: 1120px)').matches) {
                      const pinned = active && accountPinned.current
                      accountPinned.current = !pinned
                      setExpanded(pinned ? '' : section)
                    } else setExpanded(active ? '' : section)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault()
                      setExpanded(section)
                      const trigger = e.currentTarget
                      const parent = trigger.parentElement
                      requestAnimationFrame(() => {
                        if (document.activeElement === trigger) parent?.querySelector('a')?.focus()
                      })
                    }
                  }}
                >
                  {label}
                  <ChevronDown size={14} />
                </button>
                {active && (
                  <div className="fx-options">
                      <SiteLink href={'/#' + section} onClick={follow}>
                      {label} overview
                    </SiteLink>
                    {links.map((link) =>
                      link.info.path ? (
                        <SiteLink
                          key={link.label}
                          href={link.info.path}
                          aria-current={path === link.info.path ? 'page' : undefined}
                          onClick={follow}
                        >
                          {link.label}
                        </SiteLink>
                      ) : (
                        <button
                          key={link.label}
                          onClick={() => {
                            ref.current
                              ?.querySelector<HTMLButtonElement>('[aria-expanded=true]')
                              ?.focus()
                            follow()
                            open(link.info)
                          }}
                        >
                          {link.label}
                        </button>
                      ),
                    )}
                  </div>
                )}
              </>
            ) : (
              <SiteLink
                href={destination || '/#' + section}
                aria-current={destination === path ? 'page' : destination === academyPath && path.startsWith(academyPath + '/') ? 'location' : undefined}
                onClick={follow}
              >
                {label}
              </SiteLink>
            )}
          </div>
        )
      })}
    </nav>
  )
}

export function SiteHeader({ open, onOpenAccount }: { open: OpenPreview; onOpenAccount: (trigger: HTMLButtonElement) => void }) {
  const { logIn } = useAccountAccess()
  const [drawer, setDrawer] = useState(false)
  const close = () => setDrawer(false)
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1120px)')
    desktop.addEventListener('change', close)
    return () => desktop.removeEventListener('change', close)
  }, [])
  return (
    <header className="fx-header">
      <div className="fx-wrap flex items-center">
        <Logo />
        <button
          className="fx-toggle"
          aria-label="Open menu"
          aria-expanded={drawer}
          onClick={() => setDrawer(true)}
        >
          <Menu size={19} />
        </button>
        <Navigation open={open} close={close} />
        <button className="fx-login" onClick={(event) => logIn(event.currentTarget)}>
          Login
        </button>
        <button className="fx-button fx-primary" onClick={(event) => onOpenAccount(event.currentTarget)}>
          <span>Open Account</span>
        </button>
      </div>
      {drawer && (
        <Modal drawer onClose={close}>
          <h2 id="dialog-heading">Menu</h2>
          <Navigation open={open} close={close} />
        </Modal>
      )}
    </header>
  )
}

const footerLinks: { heading: string; links: Link[] }[] = [
  {
    heading: 'Trading',
    links: [
      { label: 'Markets', section: 'markets' },
      { label: 'Accounts', section: 'accounts' },
      { label: 'Trading conditions', info: conditions },
      { label: 'Platforms', section: 'platforms' },
    ],
  },
  {
    heading: 'Resources',
    links: [
      { label: 'IB & Partnerships', info: partnership },
      { label: 'Academy', info: academy },
      { label: 'Trading tools', info: { title: 'Trading tools', body: '', path: toolsPath } },
      { label: 'Market analysis', info: toolResources.find((resource) => resource.id === 'news')! },
    ],
  },
  { heading: 'Company', links: previews(company) },
]
export function SiteFooter({ open }: { open: OpenPreview }) {
  return (
    <footer className="fx-footer">
      <div className="fx-wrap">
        <div className="fx-footer-grid">
          <div>
            <Logo />
            <p>Beyond Boundaries. Beyond Expectations.</p>
          </div>
          {footerLinks.map(({ heading, links }) => (
            <nav key={heading} aria-label={heading}>
              <h2>{heading}</h2>
              {links.map((link) =>
                'info' in link && link.info.path ? (
                  <SiteLink key={link.label} href={link.info.path}>
                    {link.label}
                  </SiteLink>
                ) : 'info' in link ? (
                  <button key={link.label} onClick={() => open(link.info)}>
                    {link.label}
                  </button>
                ) : (
                  <SiteLink key={link.label} href={'/#' + link.section}>
                    {link.label}
                  </SiteLink>
                ),
              )}
            </nav>
          ))}
        </div>
        <div className="fx-risk">
          <p>
            Risk warning: Trading leveraged products involves a high risk of loss. This is a design
            preview. Company details, market data and trading conditions are pending confirmation.
          </p>
          <p>&copy; 2026 Foxnance</p>
        </div>
      </div>
    </footer>
  )
}
