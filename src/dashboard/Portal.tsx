import { lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { ArrowLeft, ShieldAlert, Wrench } from 'lucide-react'
import { SiteLink } from '../components/ui/SiteLink'
import { GlassPanel } from '../components/ui/GlassPanel'
import { replaceLocation } from '../routing'
import { ClientOverview } from './ClientOverview'
import { AccountDetailsPage, PlatformInformation, TradingAccountsPage } from './TradingAccounts'
import { PortalShell } from './PortalShell'
import { demoAuthentication } from './demoAuthentication'
import { demoServices } from './demoServices'
import { destinations } from './navigation'
import { hasPermission } from './permissions'
import { portalRole, roleLabels, roleLanding, signInPath } from './routes'
import type { PortalSession } from './domain'
import { useAccountRevision } from './useAccountRevision'
import { useWorkspaceIdentity } from './clientWorkspace/useWorkspaceIdentity'
import { NotificationProvider } from './notifications/NotificationProvider'
import './portal.css'
import './portal-theme.css'

const SupportPages = lazy(() => import('./clientWorkspace/SupportPages'))
const SettingsPages = lazy(() => import('./clientWorkspace/SettingsPages'))
const AccountCreationPage = lazy(() => import('./AccountCreationPage'))
const VerificationPage = lazy(() => import('./VerificationPage'))
const DepositPage = lazy(() => import('./DepositPage'))
const WithdrawalPage = lazy(() => import('./WithdrawalPage'))
const PartnerPage = lazy(() => import('./partner/PartnerPage'))
const PromotionsPage = lazy(() => import('./promotions/PromotionsPage'))
const NotificationsPage = lazy(() => import('./notifications/NotificationsPage'))
const ReportsPage = lazy(() => import('./reports/ReportsPage'))
const TransferPage = lazy(() => import('./TransferPage'))
const TransactionHistoryPage = lazy(() => import('./TransactionHistoryPage'))
const SuperAdmin = lazy(() => import('./super-admin/SuperAdmin'))
const CmsPreview = lazy(() => import('./super-admin/CmsPreview'))

function ClientNotificationBoundary({ client, owner, revision, children }: { client: boolean; owner: string; revision: number; children: ReactNode }) {
  return client ? <NotificationProvider service={demoServices.notifications} owner={owner} revision={revision}>{children}</NotificationProvider> : children
}

function StatusPanel({ title, message, href, action, denied = false }: {
  title: string; message: string; href: string; action: string; denied?: boolean
}) {
  const Icon = denied ? ShieldAlert : Wrench
  return <GlassPanel className="portal-status-panel" interactive={false}>
    <Icon size={30} aria-hidden="true" />
    <h1>{title}</h1>
    <p>{message}</p>
    <SiteLink className="portal-primary" href={href}><ArrowLeft size={16} aria-hidden="true" />{action}</SiteLink>
  </GlassPanel>
}

export default function Portal({ path }: { path: string }) {
  const [session, setSession] = useState<PortalSession | null>()
  const accountRevision = useAccountRevision()
  const displayName = useWorkspaceIdentity(session?.role === 'CLIENT' ? session.user.id : null, accountRevision)
  useEffect(() => {
    let active = true
    void demoAuthentication.restore().then((current) => {
      if (active) setSession(current)
    })
    return () => { active = false }
  }, [])
  useEffect(() => {
    if (session === null) replaceLocation(new URL(signInPath, location.origin))
  }, [session])

  if (!session) return <main className="portal-loading" role="status">Opening Foxnance portal…</main>

  const allowed = portalRole(path) === session.role
  if (allowed && hasPermission(session, 'platform:view')) {
    const preview=path.match(/^\/super-admin\/cms\/preview\/([^/]+)$/)
    if(preview) return <Suspense fallback={<p role="status">Opening preview…</p>}>
      <CmsPreview session={session} id={preview[1]} revision={accountRevision}/></Suspense>
    return <Suspense fallback={<main className="portal-loading" role="status">Opening platform overview…</main>}>
      <SuperAdmin session={session} path={path} services={demoServices} revision={accountRevision}
        signOut={() => { void demoAuthentication.signOut().then(() => setSession(null)) }} />
    </Suspense>
  }
  const displaySession = session.role === 'CLIENT' && displayName ? { ...session, user: { ...session.user, name: displayName, initials: displayName.split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase() } } : session
  const support = path === '/client/support' || path.startsWith('/client/support/')
  const settings = path === '/client/settings' || path.startsWith('/client/settings/')
  const accountRoot = '/client/trading-accounts'
  const accountMatch = path.match(/^\/client\/trading-accounts\/([^/]+)(\/platform)?$/)
  const accountsAllowed = session.role === 'CLIENT' && hasPermission(session, 'client:accounts')
  const verificationPath = path === destinations.kyc.path || path === '/client/kyc'
  const depositMatch = path.match(/^\/client\/funds\/deposit(?:\/([^/]+))?$/)
  const partner = path.match(/^(\/client\/partner\/(?:dashboard|referral-links|referred-clients|commission-history|sub-affiliates))(?:\/([^/]+))?$/)
  const notices = path === '/client/notifications' || path.startsWith('/client/notifications/') || path === '/client/announcements' || path.startsWith('/client/announcements/')
  const promotions = path === destinations.promotions.path || path.startsWith(destinations.promotions.path + '/')
  const report = path.match(/^\/client\/reports(?:\/([^/]+))?$/)
  const transferMatch = path.match(/^\/client\/funds\/transfer(?:\/([^/]+))?$/)
  const historyMatch = path.match(/^\/client\/funds\/transactions(?:\/([^/]+))?$/)
  const withdrawalMatch = path.match(/^\/client\/funds\/withdraw(?:\/([^/]+))?$/)
  const creationKind = path === destinations.live.path || path === '/client/accounts/open-live' ? 'live'
    : path === destinations.demo.path || path === '/client/accounts/open-demo' ? 'demo' : null
  const home = roleLanding[session.role]
  const clientOverview = session.role === 'CLIENT' && (path === home || path === '/client') && hasPermission(session, 'client:overview')
  return (
    <ClientNotificationBoundary client={session.role === 'CLIENT'} owner={session.user.id} revision={accountRevision}>
    <PortalShell path={support ? destinations.support.path : settings ? destinations.settings.path : notices ? (path.startsWith('/client/announcements') ? destinations.announcements.path : destinations.notifications.path) : promotions ? destinations.promotions.path : report ? destinations.reports.path : partner ? partner[1] : transferMatch ? destinations.transfer.path : historyMatch ? destinations.transactions.path : withdrawalMatch ? destinations.withdraw.path : depositMatch ? destinations.deposit.path : verificationPath ? destinations.kyc.path : creationKind ? destinations[creationKind].path : path} revision={accountRevision} session={displaySession} service={demoServices.dashboard} signOut={() => {
      void demoAuthentication.signOut().then(() => setSession(null))
    }}>
      {!allowed
        ? <StatusPanel denied title="Access denied" message="This area belongs to a different portal role." href={home} action="Back to your dashboard" />
        : support || settings ? session.role === 'CLIENT' && hasPermission(session, 'client:overview')
          ? <Suspense fallback={<p role="status">Opening workspace…</p>}>{support ? <SupportPages key={path} path={path} owner={session.user.id} service={demoServices.workspace} revision={accountRevision} /> : <SettingsPages key={path} path={path} owner={session.user.id} service={demoServices.workspace} revision={accountRevision} />}</Suspense>
          : <StatusPanel denied title="Access denied" message="This workspace is unavailable for your profile." href={home} action="Back to dashboard" />
        : notices ? session.role === 'CLIENT' && hasPermission(session, 'client:overview')
          ? <Suspense fallback={<p role="status">Opening notifications…</p>}><NotificationsPage key={path} path={path} /></Suspense>
          : <StatusPanel denied title="Access denied" message="Notifications are unavailable for this profile." href={home} action="Back to dashboard" />
        : promotions ? session.role === 'CLIENT' && hasPermission(session, 'client:overview')
          ? <Suspense fallback={<p role="status">Opening promotions…</p>}><PromotionsPage key={path} path={path} owner={session.user.id} service={demoServices.promotions} revision={accountRevision} /></Suspense>
          : <StatusPanel denied title="Access denied" message="Promotions are unavailable for this profile." href={home} action="Back to dashboard" />
        : report ? session.role === 'CLIENT' && hasPermission(session, 'client:overview')
          ? <Suspense fallback={<p role="status">Opening reports…</p>}><ReportsPage key={path} path={path} owner={session.user.id} services={demoServices} /></Suspense>
          : <StatusPanel denied title="Access denied" message="Reports are unavailable for this profile." href={home} action="Back to your dashboard" />
        : partner && session.role === 'CLIENT' && hasPermission(session,'client:overview')
          ? <Suspense fallback={<p role="status">Opening partner dashboard…</p>}>
              <PartnerPage key={path} owner={session.user.id} path={partner[1]} reference={partner[2]} revision={accountRevision} service={demoServices.partner} />
            </Suspense>
        : transferMatch || historyMatch ? session.role === 'CLIENT' && hasPermission(session, 'client:funds')
          ? <Suspense fallback={<p role="status">Opening financial activity…</p>}>
            {transferMatch ? <TransferPage owner={session.user.id} service={demoServices.transfers} reference={transferMatch[1]} />
              : <TransactionHistoryPage owner={session.user.id} services={demoServices} reference={historyMatch?.[1]} />}
          </Suspense>
          : <StatusPanel denied title="Access denied" message="Financial activity is unavailable for this profile." href={home} action="Back to your dashboard" />
        : withdrawalMatch ? session.role === 'CLIENT' && hasPermission(session, 'client:funds')
          ? <Suspense fallback={<p role="status">Opening withdrawal…</p>}><WithdrawalPage owner={session.user.id} service={demoServices.withdrawals} reference={withdrawalMatch[1]} /></Suspense>
          : <StatusPanel denied title="Access denied" message="Withdrawals are unavailable for this profile." href={home} action="Back to your dashboard" />
        : depositMatch ? session.role === 'CLIENT' && hasPermission(session, 'client:funds')
          ? <Suspense fallback={<p role="status">Opening deposit…</p>}><DepositPage userId={session.user.id} services={demoServices} reference={depositMatch[1]} /></Suspense>
          : <StatusPanel denied title="Access denied" message="Deposits are unavailable for this profile." href={home} action="Back to your dashboard" />
        : verificationPath ? session.role === 'CLIENT' && hasPermission(session, 'client:kyc')
          ? <Suspense fallback={<p role="status">Opening verification…</p>}><VerificationPage userId={session.user.id} service={demoServices.verification} /></Suspense>
          : <StatusPanel denied title="Access denied" message="Verification is unavailable for this profile." href={home} action="Back to your dashboard" />
        : clientOverview ? <ClientOverview session={displaySession} services={demoServices} />
          : (path === accountRoot || path === '/client/accounts' || accountMatch || creationKind) && !accountsAllowed
            ? <StatusPanel denied title="Access denied" message="Your profile does not have access to trading accounts." href={home} action="Back to your dashboard" />
          : creationKind ? <Suspense fallback={<p role="status">Opening account setup…</p>}><AccountCreationPage key={creationKind} kind={creationKind} session={session} services={demoServices} /></Suspense>
          : (path === accountRoot || path === '/client/accounts') ? <TradingAccountsPage session={session} services={demoServices} />
          : accountMatch ? (accountMatch[2]
            ? <PlatformInformation session={session} services={demoServices} accountId={accountMatch[1]} />
            : <AccountDetailsPage key={accountMatch[1]} session={session} services={demoServices} accountId={accountMatch[1]} />)
          : <StatusPanel title={session.role === 'CLIENT' ? 'Page not found' : roleLabels[session.role] + ' Dashboard'}
            message={session.role === 'CLIENT' ? 'This page is unavailable. Return to your dashboard to continue.'
              : 'This module is planned for a later phase. Actions and data for this module are currently unavailable.'}
            href={path === home || session.role !== 'CLIENT' ? '/' : home}
            action={path === home || session.role !== 'CLIENT' ? 'Public website' : 'Back to dashboard'} />}
    </PortalShell>
    </ClientNotificationBoundary>
  )
}
