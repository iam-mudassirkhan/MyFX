import { isDashboardDemoEnabled } from './demoPolicy'

export const dashboardDemoEnabled = isDashboardDemoEnabled({
  deployment: import.meta.env.FOXNANCE_DEPLOYMENT_ENV,
  development: import.meta.env.DEV,
  configured: import.meta.env.VITE_DASHBOARD_DEMO,
})
