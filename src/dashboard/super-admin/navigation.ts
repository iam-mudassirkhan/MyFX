import {
  Bell, ChartColumnIncreasing, CopyCheck, FileText, Gift, House, KeyRound, PanelsTopLeft, Settings,
  ShieldCheck, UserRoundCog, Users, Wallet, WalletMinimal, ContactRound, UsersRound, ArrowLeftRight,
} from 'lucide-react'
import { roleLanding } from '../routes'
import { modules } from './policy'

function link(key: string, label: string, icon: typeof House, arrow = false) {
  return { path: '/super-admin/' + key, label, icon, arrow }
}
export const nav = {
  home: { ...link('dashboard','Dashboard',House), path: roleLanding.SUPER_ADMIN },
  users: link('users',modules.users,Users,true),
  admins: link('admins','Admin Management',UserRoundCog,true),
  sales: link('sales','Sales Team',ContactRound,true),
  accounts: link('trading-accounts',modules.accounts,ChartColumnIncreasing,true),
  kyc: link('kyc',modules.kyc,ShieldCheck,true),
  deposits: link('deposits','Deposits',Wallet,true),
  withdrawals: link('withdrawals','Withdrawals',WalletMinimal,true),
  partners: link('partners','IB / Partners',UsersRound,true),
  promotions: link('promotions','Promotions',Gift,true),
  reports: link('reports',modules.reports,ChartColumnIncreasing,true),
  cms: link('cms',modules.cms,PanelsTopLeft),
  settings: link('settings',modules.settings,Settings,true),
  roles: link('roles','Roles & Permissions',KeyRound),
  approvals: link('approvals','Approval Center',CopyCheck),
  logs: link('activity','Activity Logs',FileText),
  notifications: link('notifications','Notifications',Bell),
}
export const destinations = { ...nav, transactions: link('transactions','Financial Transactions',ArrowLeftRight) }
