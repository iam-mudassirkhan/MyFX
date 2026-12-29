import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, Bell, ChevronDown, ChevronRight, Globe2, LogOut, PanelLeft, UserRound } from 'lucide-react'
import { GlassPanel } from '../components/ui/GlassPanel'
import { Modal } from '../components/ui/Modal'
import { SiteLink } from '../components/ui/SiteLink'
import type { DashboardService, PortalSession } from './domain'
import { destinations, groups, standalone, type Destination } from './navigation'
import { roleLabels, roleLanding } from './routes'
import { PortalMenu } from './PortalMenu'
import { usePortalResource } from './usePortalResource'
import { ResourceStatus } from './ResourceStatus'

function PortalNavigation({ path, home, client, unread, onNavigate }: {
  path: string; home: string; client: boolean; unread: boolean; onNavigate?: () => void
}) {
  const [expanded, setExpanded] = useState<string[]>(() => groups.map((group) => group.label))
  const link = ({ label, path: href, icon: Icon }: Destination) => (
    <SiteLink className="portal-nav-link" key={href} href={href} aria-current={href === path || (href === destinations.accounts.path && path.startsWith(href + '/') && path !== destinations.live.path && path !== destinations.demo.path) ? 'page' : undefined} onClick={onNavigate}>
      <Icon size={16} aria-hidden="true" /><span>{label}</span>
      {href === destinations.notifications.path && unread && <i className="portal-unread" aria-label="Unread notifications" />}
    </SiteLink>
  )
  return (
    <nav className="portal-nav" aria-label="Portal navigation">
      {link({ ...destinations.overview, path: home })}
      {client && <>
        {groups.map((group) => {
          const open = expanded.includes(group.label)
          return <div key={group.label} className="portal-nav-group">
            <button type="button" className="portal-nav-link" aria-expanded={open} onClick={() => setExpanded((previous) => open ? previous.filter((label) => label !== group.label) : [...previous, group.label])}>
              <group.icon size={16} aria-hidden="true" /><span>{group.label}</span>
              {open ? <ChevronDown size={14} aria-hidden="true" /> : <ChevronRight size={14} aria-hidden="true" />}
            </button>
            {open && <div className="portal-subnav">{group.items.map(link)}</div>}
          </div>
        })}
        {standalone.map(link)}
        <GlassPanel className="portal-promotion" interactive={false}>
          <strong>Upgrade Your Trading Experience</strong>
          <p>Open a Live Account and trade global markets.</p>
          <SiteLink className="portal-primary" href={destinations.live.path} onClick={onNavigate}>Open Live Account <ArrowRight size={14} aria-hidden="true" /></SiteLink>
        </GlassPanel>
      </>}
    </nav>
  )
}

function Notifications({ resource, unread, markRead }: {
  resource: ReturnType<typeof useNotifications>; unread: boolean; markRead: () => void
}) {
  const { state, retry } = resource
  return <PortalMenu label={unread ? 'Notifications, unread' : 'Notifications'} trigger={<><Bell size={19} aria-hidden="true" />{unread && <i className="portal-bell-dot" />}</>}>
    <div className="portal-popover-heading"><strong>Notifications</strong>{unread && <button type="button" onClick={markRead}>Mark all as read</button>}</div>
    {state.status !== 'success' ? <ResourceStatus status={state.status} retry={retry} /> : state.data.items.length
      ? <ul className="portal-notice-list">{state.data.items.map((item) => <li key={item.id}>
        <strong>{item.title}</strong><p>{item.description}</p>
        {item.id.startsWith('kyc-') && <SiteLink href={destinations.kyc.path}>View verification</SiteLink>}
        {item.href && <SiteLink href={item.href}>{item.linkLabel ?? 'View transaction details'}</SiteLink>}
      </li>)}</ul> : <p className="portal-muted">You’re all caught up.</p>}
    <SiteLink href={destinations.notifications.path}>View all notifications <ArrowRight size={14} aria-hidden="true" /></SiteLink>
  </PortalMenu>
}

function useNotifications(session: PortalSession, service: DashboardService, revision: number) {
  const load = useCallback((signal: AbortSignal) => session.role === 'CLIENT'
    ? service.notifications(session.user.id, signal)
    : Promise.resolve({ items: [] }), [service, session.role, session.user.id])
  return usePortalResource(load, revision)
}

interface ShellOptions {
  className: string
  navigation: (close?: () => void) => ReactNode
  heading: ReactNode
  tools: ReactNode
  profile: ReactNode
  profileLabel: string
}

export function PortalShell({ session, path, service, revision, signOut, children, options }: {
  session: PortalSession; path: string; service: DashboardService; revision: number; signOut: () => void
  children: ReactNode | ((toggleSidebar: () => void) => ReactNode)
  options?: ShellOptions
}) {
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const main = useRef<HTMLElement>(null)
  const previousPath = useRef(path)
  const client = session.role === 'CLIENT'
  const notices = useNotifications(session, service, revision)
  const [read, setRead] = useState<ReadonlySet<string>>(() => new Set())
  const unread = notices.state.status === 'success' && notices.state.data.items.some((item) => !item.read && !read.has(item.id))
  function markRead() {
    if (notices.state.status !== 'success') return
    const ids = notices.state.data.items.map((item) => item.id)
    setRead((previous) => new Set([...previous, ...ids]))
  }
  useEffect(() => {
    const media = matchMedia('(max-width: 900px)')
    function closeDrawer() { if (!media.matches) setDrawer(false) }
    media.addEventListener('change', closeDrawer)
    return () => media.removeEventListener('change', closeDrawer)
  }, [])
  useEffect(() => {
    if (previousPath.current !== path) {
      previousPath.current = path
      main.current?.focus({ preventScroll: true })
    }
  }, [path])
  function toggleSidebar() {
    if (matchMedia('(max-width: 900px)').matches) setDrawer(true)
    else setCollapsed((value) => !value)
  }
  const navigation = { path, home: roleLanding[session.role], client, unread }
  return (
    <div className={'fx portal ' + (options?.className ?? '') + (collapsed ? ' portal-collapsed' : '')}>
      <a className="skip" href="#portal-main">Skip to dashboard content</a>
      <aside className="portal-sidebar">
        <SiteLink href={roleLanding[session.role]} className="portal-logo" aria-label="Foxnance dashboard">
          <img src="/foxnance/brand.webp" width="580" height="192" alt="Foxnance" />
        </SiteLink>
        {options?.navigation() ?? <PortalNavigation key={path} {...navigation} />}
      </aside>
      <div className="portal-workspace">
        <header className="portal-header">
          {options?.heading ?? <div className="portal-identity">
            <button type="button" className="portal-icon-button" aria-label="Toggle sidebar" onClick={toggleSidebar}><PanelLeft size={21} aria-hidden="true" /></button>
            <div><strong>Hello, {session.user.name}</strong><small>{client ? 'Client ID: ' + session.user.clientReference : roleLabels[session.role]}</small></div>
          </div>}
          {options?.tools}
          <div className="portal-header-actions">
            {client && <Notifications key={'notifications' + path} resource={notices} unread={unread} markRead={markRead} />}
            <PortalMenu key={'language' + path} label="EN, Language, English" trigger={<><Globe2 size={17} aria-hidden="true" /><span>EN</span><ChevronDown size={13} aria-hidden="true" /></>}>
              <div className="portal-popover-heading"><strong>Language</strong></div><p className="portal-muted">English is currently available.</p>
            </PortalMenu>
            <PortalMenu key={'profile' + path} label={options?.profileLabel ?? session.user.initials + ' profile menu'} trigger={<><span className="portal-avatar">{session.user.initials}</span>{options?.profile}<ChevronDown size={14} aria-hidden="true" /></>}>
              <div className="portal-popover-heading"><strong>{session.user.name}</strong></div>
              {client && <SiteLink href={destinations.settings.path}><UserRound size={17} aria-hidden="true" /> Profile &amp; settings</SiteLink>}
              <SiteLink href="/">Public website</SiteLink>
              <button type="button" onClick={signOut}><LogOut size={16} aria-hidden="true" /> Log out</button>
            </PortalMenu>
          </div>
        </header>
        <main className="portal-main" id="portal-main" ref={main} tabIndex={-1}>{typeof children === 'function' ? children(toggleSidebar) : children}</main>
      </div>
      {drawer && <Modal drawer className="portal-drawer" onClose={() => setDrawer(false)}>
        <h2 id="dialog-heading" tabIndex={-1} data-dialog-initial-focus>Portal navigation</h2>
        {options?.navigation(() => setDrawer(false)) ?? <PortalNavigation key={path} {...navigation} onNavigate={() => setDrawer(false)} />}
      </Modal>}
    </div>
  )
}
