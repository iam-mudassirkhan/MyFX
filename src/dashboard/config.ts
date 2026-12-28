const configuredDemo = import.meta.env.VITE_DASHBOARD_DEMO
export const dashboardDemoEnabled = !configuredDemo
  ? import.meta.env.DEV
  : configuredDemo === 'true'
