import footerSignature from '../../assets/footer-signature.svg'
import { SiteLink } from '../ui/SiteLink'
import { academyPath, partnershipsPath, toolsPath, tradingCalculatorsPath, economicCalendarPath, marketNewsPath, usePagePath } from '../../routing'
import { toolResources } from '../../data/toolResources'
import { legalDocuments, legalDocumentPath } from '../../data/legalDocuments'
import { LegalDisclosures } from '../company/LegalDisclosures'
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
    ],
  },
  { heading: 'Platforms', links: previews(platforms) },
  {
    heading: 'Resources',
    links: [
      { label: 'IB & Partnerships', info: partnership },
      { label: 'Academy', info: academy },
      { label: 'Trading tools', info: { title: 'Trading tools', body: '', path: toolsPath } },
      { label: 'Economic calendar', info: { title: 'Economic calendar', body: '', path: economicCalendarPath } },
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
          <div className="fx-legal-heading">
            <p>&copy; 2026 <strong>Foxnance.</strong> All rights reserved.</p>
            <nav className="fx-legal-links" aria-label="Legal policies">
              {legalDocuments.slice(0, 4).map((document) => (
                <SiteLink key={document.slug} href={legalDocumentPath(document.slug)}>{document.title}</SiteLink>
              ))}
              <SiteLink href="/company/legal-documents">All policies</SiteLink>
            </nav>
          </div>
          <div className="fx-legal-disclosures">
            <LegalDisclosures />
          </div>
        </div>
      </div>
      <div className="fx-footer-signature" aria-hidden="true">
        <svg className="fx-footer-horizon" viewBox="0 0 1440 260" preserveAspectRatio="none">
          <defs>
            <linearGradient id="footer-horizon-line" x1="0" x2="1">
              <stop offset="0" stopColor="#ed1f37" stopOpacity="0" />
              <stop offset=".5" stopColor="#ed1f37" stopOpacity=".55" />
              <stop offset="1" stopColor="#ed1f37" stopOpacity="0" />
            </linearGradient>
          </defs>
          <g fill="none" stroke="url(#footer-horizon-line)" strokeWidth="1">
            <path d="M-100 243 Q720 158 1540 243" />
            <path d="M-100 257 Q720 174 1540 257" />
            <path d="M-100 273 Q720 190 1540 273" />
          </g>
        </svg>
        <div className="fx-footer-signature-mark">
          <img src={footerSignature} alt="" width="580" height="192" />
        </div>
      </div>
    </footer>
  )
}
