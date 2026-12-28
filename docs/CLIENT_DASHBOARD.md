# Phase 4.1 | Client dashboard

The implemented scope covers the portal foundation, Client Dashboard overview, My Trading Accounts, account details, and simulated live and demo account creation. The public site still opens its existing Sign In and Sign Up dialogs. In demo mode, successful sign-in opens the appropriate portal landing page. The shared sidebar and header stay mounted during inner portal navigation.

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
- My Accounts and View All Accounts open /client/trading-accounts. Account references and action menus link to /client/trading-accounts/:accountId. Platform information uses the nested /platform route. The previous /client/accounts route remains available. Live and demo summaries are separate, with local search, status filtering and sorting over the returned account list.
- Open Live and Demo Account use the account creation workflow below. Funds, IB, KYC, reports, promotions, notifications, support and settings routes open development-status screens. Funds links carry an accountId query parameter for planned integration. The header has an overview-level notification preview with a tab-local read action. The language menu exposes English, the supported language. Admin, Super Admin and Sales land on development-status screens.
- Account detail, category summary and illustrative performance reads extend the shared TradingAccountService. The mock service checks ownership on every account read and returns null for unknown or foreign account IDs. Only active live accounts show money actions. Account number copying uses the browser clipboard and reports failure accessibly.

## Phase 4.1.3 account creation

The sidebar, dashboard Open Account action, sidebar promotion and account list link to /client/trading-accounts/open-live and /client/trading-accounts/open-demo. The previous /client/accounts/open-live and /client/accounts/open-demo paths remain supported. Choose a type and configuration, review the request, then confirm. Back and Forward move between configuration and review. Reloading a review starts a fresh configuration. Successful requests link to the account list and details.

The lazy-loaded creation page uses the existing glass panels, tilt behavior and shared public account artwork and definitions. Native radio controls provide keyboard selection. The service contract separates configuration options, eligibility, validation, submission, request status and trading accounts. Submission uses an idempotency key and a UI lock. The mock repository serializes writes with Web Locks when available and checks repeated keys against the original configuration.

The local demo defaults to verification required. Eligible, verification required, verification pending and restricted states are supported by the mock contract. Restricted live requests are blocked. Other live requests remain pending with zero balance and equity. No deposit is credited and no MT5 account is provisioned. Demo accounts use virtual funds only. The provisional USD balances of 1,000, 10,000 and 50,000 and leverage preferences of 1:100, 1:200 and 1:500 require client review. MT5 is a requested platform for simulation only. WebTrader remains planned.

Synthetic requests are stored per mock client under the versioned foxnance.demo-accounts.v1. prefix in localStorage. A storage failure falls back to memory for the current page session. Same-origin storage events refresh account views in other tabs. No passwords, credentials or real financial information are stored. Storage, mock roles and frontend guards provide demonstration behavior only. Production requires server-side authorization, validated eligibility and account configuration, durable idempotency, asynchronous approval and MT5 provisioning, status polling and audited financial records. Real funding and KYC remain future phases.

Run the focused checks with:

    node tests/account-creation-service.mjs
    node tests/account-creation.mjs http://127.0.0.1:4180 chrome msedge firefox webkit

The service test requires a Node version supporting TypeScript stripping and module hooks. Browser captures are written to the ignored .tools/qa/account-creation directory. Standard production builds keep demo authentication disabled.

## Moving to a real backend

1. Provide server-side sign-in, session renewal and logout. Replace demo session restore with a server session endpoint, then resolve profile, roles and granted permissions from the server. Enforce every authorization decision on server endpoints.
2. Implement dashboard, account and transaction service contracts with same-origin HTTP adapters. Provide authenticated account lists, ownership-checked detail, category-separated summaries and account-specific performance ranges. Validate payloads at the adapter boundary and preserve integer amounts, currency codes, identifiers, timestamps and cursor semantics. Endpoint names and server-side pagination, filtering and sorting remain subject to client agreement.
3. Connect additional modules to shared, versioned records for accounts, transactions, approvals, KYC, support and notifications. Keep cross-role updates server-owned. Cross-device synchronization requires a real backend.
4. Keep integration credentials server-side and leave demo mode disabled for the real release.

## QA

Run the dashboard suite against a running demo-enabled server, for example:

    node tests/client-dashboard.mjs http://127.0.0.1:4175 chrome msedge firefox webkit

Use the existing Playwright browser directory at .tools/browsers for Firefox and WebKit when available. The Chrome run captures phone, tablet and desktop screenshots under .tools/qa/client-dashboard. Screenshots and build output remain ignored.

Run the focused account suite against the same preview:

    node tests/trading-accounts.mjs http://127.0.0.1:4179 chrome msedge firefox webkit

The development run also checks service isolation and a failed detail request with retry. Screenshots are written to .tools/qa/trading-accounts and remain ignored.

## Client Dashboard sequence

- 4.1.0 — Dashboard architecture, mock authentication and routing — Completed.
- 4.1.1 — Client Dashboard overview — Completed.
- 4.1.2 — My Trading Accounts and Account Details — Completed for local review.
- 4.1.3 — Open Live and Demo Trading Accounts — Completed for local review.
- 4.1.4 — KYC Verification — Pending.
- 4.1.5 — Deposit Funds — Pending.
- 4.1.6 — Withdraw Funds — Pending.
- 4.1.7 — Internal Transfer and Transaction History — Pending.
- 4.1.8 — IB / Partner Dashboard — Pending.
- 4.1.9 — Reports and Statements — Pending.
- 4.1.10 — Promotions and Bonuses — Pending.
- 4.1.11 — Notifications and Announcements — Pending.
- 4.1.12 — Support, Profile and Security Settings — Pending.
- 4.1.13 — Complete Client Dashboard audit and approval — Pending.
