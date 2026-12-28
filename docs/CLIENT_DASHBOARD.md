# Phase 4.1 | Client dashboard

The approved scope covers the portal foundation and Client Dashboard overview. The public site still opens its existing Sign In and Sign Up dialogs. In demo mode, successful sign-in opens the appropriate portal landing page. The shared sidebar and header stay mounted during inner portal navigation.

## Preview

- Development uses the normal Vite command and defaults to demo access. The review server uses port 5175.
- Standard production builds disable demo sign-in. A local production demo can be built in a separate ignored directory.

    $env:VITE_DASHBOARD_DEMO = 'true'
    node node_modules/vite/bin/vite.js build --outDir .tools/dashboard-preview
    node node_modules/vite/bin/vite.js preview --outDir .tools/dashboard-preview --host 127.0.0.1 --port 4175

Use /sign-in on either server. Remove the shell flag before building a standard release. A configured real login endpoint retains priority in the existing login form.

| Role | Demo email | Landing route |
| --- | --- | --- |
| Client | client@foxnance.com | /client/dashboard |
| Super Admin | superadmin@foxnance.com | /super-admin/dashboard |
| Admin | admin@foxnance.com | /admin/dashboard |
| Sales Agent | sales@foxnance.com | /sales/dashboard |

All demo accounts use the fictional password **123456**. The UI keeps a versioned demo role marker in sessionStorage across refreshes in the same tab. Storage restrictions fall back to memory. The role marker is not a server session or authorization credential. Demo sign-in sends no credential request. It is intended for local or explicitly configured demo previews.

## Architecture

- App.tsx loads the portal as a separate route chunk and reuses the public LoginDialog and its API adapter. Portal.tsx restores the session and applies the role boundary. routes.ts owns role paths and permissions.ts owns the client overview permission lookup.
- PortalShell.tsx and navigation.ts supply the role-aware shell, responsive native drawer, navigation and header controls. ClientOverview.tsx and PerformancePanel.tsx render the dashboard, reusing GlassPanel, SiteLink, Modal and the Foxnance design tokens. Icons are bundled Lucide vectors and the banner illustration is inline SVG.
- domain.ts defines service contracts and models. usePortalResource.ts owns cancellable reads, pending and error states, and retries. demoServices.ts supplies the current fictional data. Small paged responses reserve a cursor for future modules. Monetary amounts use integer USD minor units. Financial totals include only the sample live accounts. Timestamps are ISO UTC.
- Trading accounts, funds, IB, KYC, reports, promotions, notifications, support and settings routes open development-status screens. The header has an overview-level notification preview with a tab-local read action. The language menu exposes English, the supported language. Admin, Super Admin and Sales land on development-status screens.

## Moving to a real backend

1. Provide server-side sign-in, session renewal and logout. Replace demo session restore with a server session endpoint, then resolve profile, roles and granted permissions from the server. Enforce every authorization decision on server endpoints.
2. Implement dashboard, account and transaction service contracts with same-origin HTTP adapters. Validate payloads at the adapter boundary and preserve integer amounts, currency codes, identifiers, timestamps and cursor semantics.
3. Connect additional modules to shared, versioned records for accounts, transactions, approvals, KYC, support and notifications. Keep cross-role updates server-owned. Cross-device synchronization requires a real backend.
4. Keep integration credentials server-side and leave demo mode disabled for the real release.

## QA

Run the dashboard suite against a running demo-enabled server, for example:

    node tests/client-dashboard.mjs http://127.0.0.1:4175 chrome msedge firefox webkit

Use the existing Playwright browser directory at .tools/browsers for Firefox and WebKit when available. The Chrome run captures phone, tablet and desktop screenshots under .tools/qa/client-dashboard. Screenshots and build output remain ignored.

The next proposed sub-phase is My Trading Accounts, including an account list and account details using the shared account service.
