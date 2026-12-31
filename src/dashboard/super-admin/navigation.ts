import {
  Bell, FileText, Gift, House, KeyRound, Settings, ShieldCheck, UsersRound, ArrowLeftRight,
} from 'lucide-react'
import {
  ControlApproval, ControlChart, ControlCms, ControlReport, ControlRole, ControlTeam,
  ControlUsers, ControlWallet, ControlWithdrawal,
} from './icons'
import { roleLanding } from '../routes'
import { modules } from './policy'

function link(key: string, label: string, icon: typeof House, arrow = false) {
  return { path: '/super-admin/' + key, label, icon, arrow }
}
export const nav = {
  home: { ...link('dashboard','Dashboard',House), path: roleLanding.SUPER_ADMIN },
  users: link('users',modules.users,ControlUsers,true),
  admins: link('admins','Admin Management',ControlRole,true),
  sales: link('sales','Sales Team',ControlTeam,true),
  accounts: link('trading-accounts',modules.accounts,ControlChart,true),
  kyc: link('kyc',modules.kyc,ShieldCheck,true),
  deposits: link('deposits','Deposits',ControlWallet,true),
  withdrawals: link('withdrawals','Withdrawals',ControlWithdrawal,true),
  partners: link('partners','IB / Partners',UsersRound,true),
  promotions: link('promotions','Promotions',Gift,true),
  reports: link('reports',modules.reports,ControlReport,true),
  cms: link('cms',modules.cms,ControlCms),
  settings: link('settings',modules.settings,Settings,true),
  roles: link('roles','Roles & Permissions',KeyRound),
  approvals: link('approvals','Approval Center',ControlApproval),
  logs: link('activity','Activity Logs',FileText),
  notifications: link('notifications','Notifications',Bell),
  financial: link('financial-oversight','Financial Oversight',ControlWallet,true),
}
export const destinations = { ...nav, transactions: link('transactions','Financial Transactions',ArrowLeftRight) }
