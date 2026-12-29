import {
  ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Bell, ChartNoAxesCombined, CirclePlus,
  FileChartColumn, Gift, Megaphone, Handshake, Headset, House, Link2, Settings, ShieldCheck, Users, Wallet,
  type LucideIcon,
} from 'lucide-react'
import { roleLanding } from './routes'

function destination(segment: string, label: string, icon: LucideIcon) {
  return { path: '/client/' + segment, label, icon }
}
export type Destination = ReturnType<typeof destination>

export const destinations = {
  overview: { path: roleLanding.CLIENT, label: 'Dashboard', icon: House },
  accounts: destination('trading-accounts', 'My Accounts', ChartNoAxesCombined),
  live: destination('trading-accounts/open-live', 'Open Live Account', CirclePlus),
  demo: destination('trading-accounts/open-demo', 'Open Demo Account', CirclePlus),
  deposit: destination('funds/deposit', 'Deposit', ArrowDownToLine),
  withdraw: destination('funds/withdraw', 'Withdraw', ArrowUpFromLine),
  transfer: destination('funds/transfer', 'Internal Transfer', ArrowLeftRight),
  transactions: destination('funds/transactions', 'Transactions', FileChartColumn),
  partner: destination('partner/dashboard', 'IB Dashboard', Handshake),
  referrals: destination('partner/referral-links', 'Referral Links', Link2),
  clients: destination('partner/referred-clients', 'Referred Clients', Users),
  commissions: destination('partner/commission-history', 'Commission History', FileChartColumn),
  affiliates: destination('partner/sub-affiliates', 'Sub-Affiliates', Users),
  kyc: destination('kyc-verification', 'KYC Verification', ShieldCheck),
  reports: destination('reports', 'Reports', FileChartColumn),
  promotions: destination('promotions', 'Promotions', Gift),
  notifications: destination('notifications', 'Notifications', Bell),
  announcements: destination('announcements', 'Announcements', Megaphone),
  support: destination('support', 'Support', Headset),
  settings: destination('settings', 'Settings', Settings),
}

export const groups = [
  { label: 'Trading Accounts', icon: ChartNoAxesCombined, items: [destinations.accounts, destinations.live, destinations.demo] },
  { label: 'Funds', icon: Wallet, items: [destinations.deposit, destinations.withdraw, destinations.transfer, destinations.transactions] },
  { label: 'IB / Partner', icon: Users, items: [destinations.partner, destinations.referrals, destinations.clients, destinations.commissions, destinations.affiliates] },
]
export const standalone = [
  destinations.kyc, destinations.reports, destinations.promotions, destinations.notifications, destinations.announcements, destinations.support, destinations.settings,
]
export const quickActions = [
  destinations.deposit, destinations.withdraw, destinations.transfer, { ...destinations.live, label: 'Open Account' },
  destinations.partner, destinations.kyc, destinations.support, destinations.settings,
]
