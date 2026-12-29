# Super Admin overview · 4.2.0 and 4.2.1

## Review locally

Open `/sign-in` on the demo-enabled origin and use the Super Admin account in [Client Dashboard preview](CLIENT_DASHBOARD.md#preview). The landing route is `/super-admin/dashboard`. The public site and all portals share the existing login dialog, session marker, logout and role guard. The standard build keeps demo login off. Use only fictional data.

The supplied desktop image depicts one overview, with 17 navigation items including Dashboard. The other 16 entries and the separate Recent Transactions destination open one reusable upcoming-module state. Management, policy editing, decisions, payouts and user administration are deferred. Search opens the corresponding upcoming module. It has no support ticket source. The preview includes one supported language, English.

## Implementation

- `Portal.tsx` checks the route role and the centralized `platform:view` permission before loading `super-admin/SuperAdmin.tsx`. `domain.ts`, `permissions.ts`, `demoAuthentication.ts` and the new `demoProfile.ts` define the demo boundary. The existing Client, Admin and Sales role grants remain unchanged.
- `PortalShell.tsx` accepts optional header, navigation and profile content. It retains shared focus, drawer, profile menu, language and logout behavior. The Client Dashboard components, repositories and test suite remain unchanged.
- Under `src/dashboard/super-admin/`, `navigation.ts`, `icons.ts`, `Search.tsx` and `shell.css` supply role-specific navigation and presentation. `Overview.tsx`, `Panel.tsx`, `Monitoring.tsx`, `Controls.tsx` and `overview.css` render the overview with the existing logo, brand tokens, GlassPanel, Modal, SiteLink and useCardTilt. KPI and selected navigation glyphs are hand-drawn SVG paths. Other outlines use Lucide. The reference JPEG is not shipped.
- `domain.ts` defines the asynchronous PlatformService. `service.ts` implements overview, debounced search reads and notifications over the existing PortalServices. `analytics.ts` groups time windows and calculates trends. `policy.ts` supplies the illustrative access rows, rules and matrix. The service returns a combined overview to avoid per-panel fetching. Reads are abortable. The UI uses usePortalResource for loading, retry and error handling.
- The adapter reads only the registered demo client's records. It excludes the foreign isolation fixture. Account, KYC and financial version 1 localStorage keys stay unchanged. useAccountRevision refreshes on domain and same-origin storage events. Client and Super Admin must use the same browser profile and origin for shared records. Tabs keep independent sessionStorage roles. Memory fallback does not guarantee persistence, locking or synchronization.

## Data map

| Surface | Source and interpretation |
| --- | --- |
| Total Clients | Current demo directory client count, one registered client |
| Active Accounts | Current active live accounts in the shared withdrawal eligibility projection, including accounts temporarily blocked from withdrawals |
| Total Deposits | Completed credits from unified history, including historical samples, by last status timestamp |
| Total Withdrawals | Absolute completed debits from the same history, excluding holds |
| Trading Volume | Independent deterministic synthetic USD series, no connection to transaction amounts or MT5 |
| Pending Approvals | Current pending live account requests, KYC pending review and withdrawals pending review. Pending deposits remain visible in activity |
| Platform Overview | Simulated session counts, hourly for a single day and at most 42 samples for longer ranges |
| Recent Users | Four demo profiles, with sample join dates and staff references. Client reference comes from the shared profile |
| Recent Transactions | Latest five logical transactions across all dates by creation time. Status reflects the current lifecycle. Reserved funds use the existing combined withdrawal and transfer holds |
| System Health | Simulated service statuses and illustrative 30-day uptime. No external monitoring |
| Role Management | Read-only role summary. Support and Compliance are planned roles without authentication |
| Admin and Sales controls, Permission Matrix | One sample role model with scoped resource actions. Matrix shows full, limited or no access. Assigned access never implies global access |
| Approval Rules and Restricted Actions | Same read-only example rules. No enforcement or editable policy |
| Quick Controls | Links to the same destinations as the sidebar |
| Notifications and search | Shared client activity except welcome samples, plus pending accounts. Search includes role profiles, owned accounts, transactions and pending KYC. No identity samples, credentials or payout destinations are returned |

The date selector and chart buttons set a single period. The default is 30 UTC calendar days including today. Other presets cover 1, 7, 90, 180 and 365 days or year to date. Custom ranges allow 1–366 inclusive UTC dates. Trend comparison uses the preceding equal period and omits a percentage if the prior total is zero. With no recent settlements, both funding cards can show zero while historical transactions remain visible. Select January 1–31, 2025 to see the sample settlements. Calculations use checked USD minor units. Internal transfers appear once in history and do not enter external funding. This adapter never posts movements, releases holds or writes domain data.

## Verification

From the project root on Windows, run the standard checks and serve the standard build in one terminal.

```powershell
.\npm.cmd run lint
.\npm.cmd run typecheck
.\npm.cmd run build
.\npm.cmd run test:home
node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4232 --strictPort
```

In a separate local shell create the demo build in an ignored directory. The preview server uses a distinct port and output.

```powershell
$env:VITE_DASHBOARD_DEMO='true'
node node_modules/vite/bin/vite.js build --outDir .tools/sa-preview
Remove-Item Env:VITE_DASHBOARD_DEMO
node node_modules/vite/bin/vite.js preview --outDir .tools/sa-preview --host 127.0.0.1 --port 4233 --strictPort --bypass-lock
```

Run browser checks against the matching build. The development alternative is `node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5232 --strictPort`.

```powershell
node tests/super-admin-service.mjs
node tests/super-admin-production.mjs http://127.0.0.1:4232
node tests/super-admin-foundation.mjs http://127.0.0.1:4233
node tests/super-admin-sync.mjs http://127.0.0.1:4233
foreach ($engine in 'chrome','msedge','firefox','webkit') {
  node tests/super-admin.mjs http://127.0.0.1:4233 $engine
}
```

Screenshots remain local in `.tools/qa/super-admin/`. The sync test uses disposable browser storage, submits sample KYC and then injects an isolated approved KYC fixture for the financial scenario. It never changes the user's browser profile.

## Backend handoff

Replace the service adapter with authenticated, tenant-scoped API reads and server-side aggregation, cursor pagination and search. Replace browser session restoration with server authentication. Verify every resource grant, assignment and reviewer action independently on the server. Require durable audit records, authoritative settlement and reconciliation. Keep reviewer and payout authority separate. Agree metric definitions and policy with the client before replacing simulations. See [withdrawals](WITHDRAWAL_ARCHITECTURE.md) and [transfers](TRANSFER_HISTORY_ARCHITECTURE.md).

The next proposed milestone is 4.2.2 Users & Clients. Confirm directory fields, assignment boundaries and which details each role may see before starting. No deployment or production connection is part of this phase.
