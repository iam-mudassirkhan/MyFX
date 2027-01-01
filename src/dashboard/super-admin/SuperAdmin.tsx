import { useCallback, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Bell, ChevronRight, Menu } from 'lucide-react'
import { GlassPanel } from '../../components/ui/GlassPanel'
import { SiteLink } from '../../components/ui/SiteLink'
import { PortalShell } from '../PortalShell'
import { PortalMenu } from '../PortalMenu'
import { ResourceStatus } from '../ResourceStatus'
import { usePortalResource } from '../usePortalResource'
import type { PortalServices, PortalSession } from '../domain'
import { destinations, nav } from './navigation'
import { Search } from './Search'
import { createPlatformService } from './service'
import './shell.css'
import { Dashboard } from './Overview'
import { hasPermission } from '../permissions'
import { createClientDirectory } from './clientDirectory'
import { ClientDirectoryPage } from './ClientDirectoryPage'
import { initialDirectoryNavigation } from './directoryNavigation'
import { ClientDetailsPage } from './ClientDetailsPage'
import { createClientAdministration } from './clientAdministration'
import { createAdministratorManagement } from './administratorManagement'
import { AdministratorDirectory, AdministratorDetails } from './AdministratorPages'
import { initialAdministratorNavigation } from './administratorNavigation'
import { createSalesTeam } from './salesTeam'
import { SalesDirectory, SalesDetails } from './SalesTeamPages'
import { initialSalesNavigation } from './salesNavigation'
import { createRoleManagement } from './roleManagement'
import { RoleDirectory, RoleDetails } from './RolePages'
import { initialRoleNavigation } from './roleNavigation'
import { createApprovalCenter } from './approvalCenter'
import { ApprovalQueue, ApprovalDetails, ApprovalRules, ApprovalHistory } from './ApprovalPages'
import { createKycManagement } from './kycManagement'
import { createDepositManagement } from './depositManagement'
import { DepositDirectory, DepositDetails } from './DepositManagementPages'
import { initialDepositNavigation } from './depositNavigation'
import { createWithdrawalManagement } from './withdrawalManagement'
import { WithdrawalDirectory, WithdrawalDetails } from './WithdrawalManagementPages'
import { initialWithdrawalNavigation } from './withdrawalNavigation'
import { createFinancialOversight } from './financialOversight'
import { FinancialDirectory, FinancialDetails } from './FinancialOversightPages'
import { initialFinancialNavigation } from './financialNavigation'
import { createPartnerManagement } from './partnerManagement'
import { PartnerDirectory, PartnerDetails } from './PartnerManagementPages'
import { initialPartnerNavigation } from './partnerNavigation'
import { createPromotionManagement } from './promotionManagement'
import { PromotionDirectory, PromotionDetails } from './PromotionManagementPages'
import { initialPromotionNavigation } from './promotionNavigation'
import { KycDirectory, KycDetails } from './KycPages'
import { initialKycNavigation } from './kycNavigation'
import { createTradingManagement } from './tradingManagement'
import { TradingDirectory, TradingDetails } from './TradingAccountPages'
import { initialTradingNavigation } from './tradingNavigation'
import { createPlatformReports } from './platformReports'
import { PlatformReportsPage } from './PlatformReportsPages'
import { createCmsService } from './cmsService'
import { CmsPages } from './CmsPages'
import { createSystemSettings, settingsPreferences } from './systemSettings'
import { SystemSettingsPages } from './SystemSettingsPages'
import { createSalesRoster } from './salesRoster'
import { createActivityAudit } from './activityAudit'
import { ActivityDirectory, ActivityDetails } from './ActivityAuditPages'
import { createPlatformNotifications, platformNoticePath, type PlatformNoticeQuery } from './platformNotifications'
import { PlatformInbox, PlatformNoticeDetails } from './PlatformNotificationPages'

function Navigation({ path, close, count }: { path: string; close?: () => void; count: number }) {
  return <nav className="portal-nav" aria-label="Portal navigation">
    {Object.values(nav).map(({icon: Icon,label,path:href,arrow}) =>
      <SiteLink key={href} className="portal-nav-link" href={href} onClick={close} aria-current={path === href || path.startsWith(href+'/') ? 'page' : undefined}>
        <Icon size={16} aria-hidden /><span>{label}</span>
        {arrow && <ChevronRight size={13} aria-hidden />}
        {href === nav.notifications.path && count > 0 && <b className="sa-count">{count}</b>}
      </SiteLink>)}
    <GlassPanel className="portal-promotion" interactive={false}><strong>Platform Control</strong>
      <p>Manage the entire Foxnance ecosystem from a single dashboard.</p>
      <SiteLink href={nav.settings.path} onClick={close} className="portal-primary">System Settings <ArrowRight size={14} /></SiteLink>
    </GlassPanel>
    <svg viewBox="0 0 200 86" className="sa-wave" aria-hidden>
      {Array.from({ length: 28 },(_,i) => <path key={i} d={'M0 84 Q60 ' + (15+i) + ' 110 ' + (41-i*.4) + ' T220 ' + i*2} />)}
    </svg>
  </nav>
}

interface Props {
  path: string
  session: PortalSession
  services: PortalServices
  revision: number
  signOut: () => void
}
export default function SuperAdmin(props: Props) {
  const {session} = props
  return <SuperAdminSession key={JSON.stringify([session.user.id,session.role,session.permissions])} {...props}/>
}
function SuperAdminSession({path,session,services,revision,signOut}: Props) {
  const [navigation,setNavigation] = useState(initialDirectoryNavigation)
  const [adminNavigation,setAdminNavigation] = useState(initialAdministratorNavigation)
  const [salesNavigation,setSalesNavigation] = useState(initialSalesNavigation)
  const [kycNavigation,setKycNavigation] = useState(initialKycNavigation)
  const [depositNavigation,setDepositNavigation] = useState(initialDepositNavigation)
  const [withdrawalNavigation,setWithdrawalNavigation] = useState(initialWithdrawalNavigation)
  const [financialNavigation,setFinancialNavigation] = useState(initialFinancialNavigation)
  const [partnerNavigation,setPartnerNavigation] = useState(initialPartnerNavigation)
  const [promotionNavigation,setPromotionNavigation] = useState(initialPromotionNavigation)
  const [tradingNavigation,setTradingNavigation] = useState(initialTradingNavigation)
  const [roleNavigation,setRoleNavigation] = useState(initialRoleNavigation)
  const [noticeQuery,setNoticeQuery] = useState<PlatformNoticeQuery>({})
  const service = useMemo(() => createPlatformService(session,services),[session,services])
  const directory = useMemo(() => createClientDirectory(session,services),[session,services])
  const administration = useMemo(() => createClientAdministration(session,directory),[session,directory])
  const adminService = useMemo(() => createAdministratorManagement(session),[session])
  const salesService = useMemo(() => createSalesTeam(session,administration),[session,administration])
  const roleService = useMemo(() => createRoleManagement(session,adminService,salesService),[session,adminService,salesService])
  const approvals = useMemo(() => createApprovalCenter(session,services,directory),[session,services,directory])
  const financial = useMemo(() => createFinancialOversight(session,services,directory,approvals),[session,services,directory,approvals])
  const partners = useMemo(() => createPartnerManagement(session,services),[session,services])
  const promotions = useMemo(() => createPromotionManagement(session,services),[session,services])
  const promotionRoute = path===nav.promotions.path || path.startsWith(nav.promotions.path+'/')
  let promotionId=''
  try { promotionId=decodeURIComponent(path.slice(nav.promotions.path.length+1)) } catch { /* Unavailable reference. */ }
  const partnerRoute = path===nav.partners.path || path.startsWith(nav.partners.path+'/')
  let partnerId=''
  try { partnerId=decodeURIComponent(path.slice(nav.partners.path.length+1)) } catch { /* Unavailable reference. */ }
  const financialRoute = path === nav.financial.path || path.startsWith(nav.financial.path+'/')
  let financialId = ''
  try { financialId=decodeURIComponent(path.slice(nav.financial.path.length+1)) } catch { /* Unavailable reference. */ }
  const deposits = useMemo(() => createDepositManagement(session,services,directory,approvals),[session,services,directory,approvals])
  const withdrawals = useMemo(() => createWithdrawalManagement(session,services,directory,approvals),[session,services,directory,approvals])
  const withdrawalRoute = path === nav.withdrawals.path || path.startsWith(nav.withdrawals.path+'/')
  let withdrawalId = ''
  try { withdrawalId = decodeURIComponent(path.slice(nav.withdrawals.path.length+1)) } catch { /* Invalid references remain unavailable. */ }
  const depositRoute = path === nav.deposits.path || path.startsWith(nav.deposits.path+'/')
  let depositId = ''
  try { depositId = decodeURIComponent(path.slice(nav.deposits.path.length+1)) } catch { /* Invalid references remain unavailable. */ }
  const kyc = useMemo(() => createKycManagement(session,services,directory,approvals),[session,services,directory,approvals])
  const reports = useMemo(() => createPlatformReports(session,{financial,directory,kyc,partners,promotions,approvals}),
    [session,financial,directory,kyc,partners,promotions,approvals])
  const cms = useMemo(()=>createCmsService(session),[session])
  const systemSettings = useMemo(()=>createSystemSettings(session),[session])
  const preferences = settingsPreferences(session)
  const kycRoute = path === nav.kyc.path || path.startsWith(nav.kyc.path+'/')
  let kycId = ''
  try { kycId = decodeURIComponent(path.slice(nav.kyc.path.length+1)) } catch { /* Invalid references remain unavailable. */ }
  const trading = useMemo(() => createTradingManagement(session,services,directory,approvals),[session,services,directory,approvals])
  const salesRoster = useMemo(()=>createSalesRoster(session),[session])
  const activity = useMemo(()=>createActivityAudit(session,{directory,clients:administration,admins:adminService,
    sales:salesRoster,roles:roleService,approvals,trading,partners,reports,settings:systemSettings}),
    [session,directory,administration,adminService,salesRoster,roleService,approvals,trading,partners,reports,systemSettings])
  const platformNotices=useMemo(()=>createPlatformNotifications(session,activity,approvals),[session,activity,approvals])
  const loadNotices=useCallback((signal:AbortSignal)=>platformNotices.snapshot(signal),[platformNotices])
  const notices=usePortalResource(loadNotices,revision,true)
  const noticeSnapshot=notices.state.status==='success'?notices.state.data:null
  const unread=noticeSnapshot?.items.filter(n=>!n.read).length??0
  const noticeRoute=path===nav.notifications.path || path.startsWith(nav.notifications.path+'/')
  let noticeId=''
  try {noticeId=decodeURIComponent(path.slice(nav.notifications.path.length+1))} catch { /* Unavailable reference. */ }
  const activityRoute=path===nav.logs.path || path.startsWith(nav.logs.path+'/')
  let activityId=''
  try {activityId=decodeURIComponent(path.slice(nav.logs.path.length+1))} catch { /* Unavailable reference. */ }
  const tradingRoute = path === nav.accounts.path || path.startsWith(nav.accounts.path+'/')
  let tradingId = ''
  try { tradingId = decodeURIComponent(path.slice(nav.accounts.path.length+1)) } catch { /* Invalid references remain unavailable. */ }
  const approvalRoute = path === nav.approvals.path || path.startsWith(nav.approvals.path+'/')
  let approvalId = ''
  try { approvalId = decodeURIComponent(path.slice(nav.approvals.path.length+1)) } catch { /* Unavailable reference. */ }
  const roleRoute = path === nav.roles.path || path.startsWith(nav.roles.path+'/')
  let roleId = ''
  try { roleId = decodeURIComponent(path.slice(nav.roles.path.length+1)) } catch { /* Invalid references remain unavailable. */ }
  const salesRoute = path === nav.sales.path || path.startsWith(nav.sales.path+'/')
  let salesId = ''
  try { salesId = decodeURIComponent(path.slice(nav.sales.path.length+1)) } catch { /* Invalid references remain unavailable. */ }
  const adminRoute = path === nav.admins.path || path.startsWith(nav.admins.path+'/')
  let administratorId = ''
  try { administratorId = decodeURIComponent(path.slice(nav.admins.path.length+1)) } catch { /* Invalid references remain unavailable. */ }
  const userRoute = path === nav.users.path || path.startsWith(nav.users.path+'/')
  const rawId = path.slice(nav.users.path.length+1)
  let clientId = ''
  try { clientId = decodeURIComponent(rawId) } catch { /* Invalid references remain unavailable. */ }
  const current = path === '/super-admin' ? nav.home : Object.values(destinations).find(d => d.path === path)
  const tools = <>
    <Search key={path} service={service} revision={revision} />
    <PortalMenu key={'alerts'+path} label="Platform notifications" trigger={<><Bell size={19} />
      {unread > 0 && <i className="portal-bell-dot" />}</>} description={unread+' unread notifications'}>
      <div className="portal-popover-heading"><strong>Notifications</strong></div>
      {notices.state.status !== 'success' ? <ResourceStatus status={notices.state.status} retry={notices.retry} />
        : noticeSnapshot?.items.length ? noticeSnapshot.items.slice(0,5).map(e => <SiteLink key={e.id}
          href={hasPermission(session,'notifications:details:view')?platformNoticePath(e.id):nav.notifications.path}>{e.title} · {e.read?'Read':'Unread'}</SiteLink>)
        : <p>No platform notifications.</p>}
      <SiteLink href={nav.notifications.path}>View all notifications <ArrowRight size={14} /></SiteLink>
    </PortalMenu>
  </>
  return <PortalShell session={session} revision={revision} path={path} service={services.dashboard} signOut={signOut} options={{
    className:'sa', navigation: close => <Navigation path={noticeRoute ? nav.notifications.path : activityRoute ? nav.logs.path : path.startsWith(nav.reports.path+'/') ? nav.reports.path : promotionRoute ? nav.promotions.path : partnerRoute ? nav.partners.path : withdrawalRoute ? nav.withdrawals.path : depositRoute ? nav.deposits.path : kycRoute ? nav.kyc.path : tradingRoute ? nav.accounts.path : approvalRoute ? nav.approvals.path : roleRoute ? nav.roles.path : salesRoute ? nav.sales.path : adminRoute ? nav.admins.path : userRoute ? nav.users.path : current?.path ?? path} count={unread} close={close} />,
    heading: <><SiteLink href={nav.home.path} className="sa-brand"><img src="/foxnance/brand.webp" alt="Foxnance" width="580" height="192" /></SiteLink>
      <div className="sa-title"><h1>Super Admin Dashboard</h1><p>Platform Control Center — Manage Users, Access, Approvals, Operations &amp; System</p></div></>,
    tools, profileLabel:'SA Super Admin Platform Owner profile menu', profile:<span className="sa-profile"> Super Admin <small>Platform Owner</small></span>,
  }}>
    {toggle => noticeRoute ? !hasPermission(session,'notifications:view') || path!==nav.notifications.path && !hasPermission(session,'notifications:details:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>Notifications are unavailable.</p></GlassPanel> :
      !noticeSnapshot ? <ResourceStatus status={notices.state.status==='error'?'error':'loading'} retry={notices.retry}/> :
      path===nav.notifications.path ? <PlatformInbox service={platformNotices} session={session} snapshot={noticeSnapshot}
        query={noticeQuery} setQuery={setNoticeQuery} refresh={notices.retry}/> :
      <PlatformNoticeDetails key={noticeId} id={noticeId} service={platformNotices} session={session} snapshot={noticeSnapshot} revision={revision}/> :
      activityRoute ? !hasPermission(session,'activity:view') || path!==nav.logs.path && !hasPermission(session,'activity:details:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>Activity logs are unavailable.</p></GlassPanel> :
      path===nav.logs.path ? <ActivityDirectory service={activity} session={session} revision={revision}/> :
      <ActivityDetails key={activityId} id={activityId} service={activity} session={session} revision={revision}/> :
      (path===nav.settings.path || path.startsWith(nav.settings.path+'/')) ? !hasPermission(session,'system-settings:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>System settings are unavailable.</p></GlassPanel> :
      <SystemSettingsPages service={systemSettings} session={session} path={path} revision={revision}/> :
      (path===nav.cms.path || path.startsWith(nav.cms.path+'/')) ? !hasPermission(session,'cms:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>CMS access is unavailable.</p></GlassPanel> :
      <CmsPages service={cms} session={session} path={path} revision={revision}/> :
      (path===nav.reports.path || path.startsWith(nav.reports.path+'/')) ? !hasPermission(session,'reports:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>Platform reporting is unavailable.</p></GlassPanel> :
      <PlatformReportsPage service={reports} path={path} revision={revision} defaultPreset={preferences.reportPreset}/> :
      promotionRoute ? !hasPermission(session,'promotions:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>Promotion management access is unavailable.</p></GlassPanel> :
      path===nav.promotions.path ? <PromotionDirectory service={promotions} session={session} revision={revision}
        query={promotionNavigation} setQuery={setPromotionNavigation}/> :
      <PromotionDetails key={promotionId} id={promotionId} service={promotions} session={session} revision={revision}/> :
      partnerRoute ? !hasPermission(session,'partners:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>Partner management access is unavailable.</p></GlassPanel> :
      path===nav.partners.path ? <PartnerDirectory service={partners} navigation={partnerNavigation} setNavigation={setPartnerNavigation} revision={revision}/> :
      <PartnerDetails key={partnerId} service={partners} id={partnerId} session={session} revision={revision}/> :
      financialRoute ? !hasPermission(session,'financial-oversight:view') ||
      path!==nav.financial.path && !hasPermission(session,'financial-oversight:history:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>Financial oversight access is unavailable.</p></GlassPanel> :
      path===nav.financial.path ? <FinancialDirectory service={financial} session={session} revision={revision}
        navigation={financialNavigation} setNavigation={setFinancialNavigation}/> :
        <FinancialDetails key={financialId} id={financialId} service={financial} revision={revision}/> :
      withdrawalRoute ? !hasPermission(session,'withdrawals:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>Withdrawal management access is unavailable.</p></GlassPanel> :
      path === nav.withdrawals.path ? <WithdrawalDirectory service={withdrawals} revision={revision} navigation={withdrawalNavigation} setNavigation={setWithdrawalNavigation}/> :
      <WithdrawalDetails key={withdrawalId} id={withdrawalId} service={withdrawals} session={session} revision={revision}/> :
      depositRoute ? !hasPermission(session,'deposits:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>Deposit management access is unavailable.</p></GlassPanel> :
      path === nav.deposits.path ? <DepositDirectory service={deposits} revision={revision} navigation={depositNavigation} setNavigation={setDepositNavigation}/> :
      <DepositDetails key={depositId} id={depositId} service={deposits} session={session} revision={revision}/> :
      kycRoute ? !hasPermission(session,'kyc:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>KYC management access is unavailable.</p></GlassPanel> :
      path === nav.kyc.path ? <KycDirectory service={kyc} revision={revision} navigation={kycNavigation} setNavigation={setKycNavigation}/> :
      <KycDetails key={kycId} id={kycId} service={kyc} session={session} revision={revision}/> :
      tradingRoute ? !hasPermission(session,'trading-accounts:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>Trading account access is unavailable.</p></GlassPanel> :
      path === nav.accounts.path ? <TradingDirectory service={trading} session={session} revision={revision} navigation={tradingNavigation} setNavigation={setTradingNavigation}/> :
      <TradingDetails key={tradingId} id={tradingId} service={trading} session={session} revision={revision}/> :
      approvalRoute ? !hasPermission(session,'approvals:view') ||
      path===nav.approvals.path+'/rules' && !hasPermission(session,'approvals:rules:view') ||
      path===nav.approvals.path+'/history' && !hasPermission(session,'approvals:history:view') ?
      <GlassPanel className="portal-status-panel" interactive={false}><h2>Access denied</h2><p>Approval Center access is unavailable.</p></GlassPanel> :
      path===nav.approvals.path ? <ApprovalQueue service={approvals} session={session} revision={revision}/> :
      path===nav.approvals.path+'/rules' ? <ApprovalRules service={approvals} session={session} revision={revision}/> :
      path===nav.approvals.path+'/history' ? <ApprovalHistory service={approvals} session={session} revision={revision}/> :
      <ApprovalDetails key={approvalId} id={approvalId} service={approvals} session={session} revision={revision}/> :
      roleRoute ? !hasPermission(session,'roles:view') ? <GlassPanel className="portal-status-panel" interactive={false}>
      <h2>Access denied</h2><p>Role management is unavailable for this profile.</p></GlassPanel> :
      path === nav.roles.path ? <RoleDirectory service={roleService} session={session} revision={revision}
        navigation={roleNavigation} setNavigation={setRoleNavigation}/> :
        <RoleDetails key={roleId} id={roleId} service={roleService} session={session} revision={revision}/> :
      salesRoute ? !hasPermission(session,'sales-team:view') ? <GlassPanel className="portal-status-panel" interactive={false}>
      <h2>Access denied</h2><p>Sales management is unavailable for this profile.</p></GlassPanel> :
      path === nav.sales.path ? <SalesDirectory service={salesService} session={session} revision={revision}
        navigation={salesNavigation} setNavigation={setSalesNavigation}/> :
        <SalesDetails key={salesId} id={salesId} service={salesService} session={session} revision={revision}/> :
      adminRoute ? !hasPermission(session,'admins:view') ? <GlassPanel className="portal-status-panel" interactive={false}>
      <h2>Access denied</h2><p>Administrator management is unavailable for this profile.</p></GlassPanel> :
      path === nav.admins.path ? <AdministratorDirectory service={adminService} session={session} revision={revision}
        navigation={adminNavigation} setNavigation={setAdminNavigation}/> :
        <AdministratorDetails key={administratorId} id={administratorId} service={adminService} session={session} revision={revision}/> :
      userRoute ? !hasPermission(session,'clients:view') ? <GlassPanel className="portal-status-panel" interactive={false}>
      <h2>Access denied</h2><p>Client directory access is unavailable for this profile.</p></GlassPanel> :
      path === nav.users.path ? <ClientDirectoryPage service={directory} admin={administration} session={session} revision={revision} navigation={navigation} setNavigation={setNavigation} preferences={preferences}/> :
        <ClientDetailsPage key={clientId} id={clientId} service={directory} admin={administration} session={session} revision={revision}/> :
      current === nav.home ? <Dashboard service={service} roles={roleService} approvals={approvals} revision={revision} toggle={toggle}/> : <>
      <div className="sa-welcome">
        <button className="portal-icon-button" onClick={toggle} aria-label="Toggle sidebar"><Menu size={20} /></button>
        <div><h2>{current?.label ?? 'Unknown module'}</h2>
          <p>You have full control over the Foxnance platform. Monitor operations, manage users, set permissions, and configure approval rules.</p>
        </div>
      </div>
      <GlassPanel className="portal-status-panel" interactive={false}>
        <h2>{current ? 'Upcoming module' : 'Page unavailable'}</h2>
        <p>{current?.label ?? 'This page'} is unavailable in this preview. No changes can be made here.</p>
        <SiteLink href={nav.home.path} className="portal-primary"><ArrowLeft size={16}/>Back to dashboard</SiteLink>
      </GlassPanel>
    </>}
  </PortalShell>
}
