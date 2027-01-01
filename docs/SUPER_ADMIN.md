# Super Admin · 4.2.2A

## Users & Clients

Open `/super-admin/users` for the read-only directory and
`/super-admin/users/:clientId` for client details. The sidebar, Recent Users,
Manage Users and platform search link to these screens. Other management
modules remain previews. Admin Management is documented in Phase 4.2.3 below.

### Data and permissions

- `createClientDirectory(session, services)` exposes abortable `list`, `summary`,
  `get` and `section` reads. List accepts search, verification, country,
  account availability, partner, registration dates, sorting and page size.
  Results include total and page counts. Sections load on selection.
- Internal IDs resolve through the directory before any owner scoped read.
  Public references and display names never authorize access. Unknown IDs
  return unavailable. Only the registered demo owner maps to shared services.
- The registered record uses workspace profile, accounts, verification,
  withdrawals, unified history, partner and support services. Profile updates
  appear in directory, details, recent users and platform search. Revision and
  storage events refresh same-origin tabs in the same browser profile.
  Separate browsers and devices do not synchronize.
- The other 24 records are deterministic simulated directory metadata with
  reserved example email addresses. They have no login or linked financial,
  KYC document, support or partner records. Their detail sections show an
  unavailable state. The shared record has no supported country or registration
  date. Verification counts include simulated metadata. Active live account
  counts cover shared records only.
- `clients:view` requires the Super Admin role and `platform:view`. Route and
  service boundaries check this grant. Browser checks and session storage are
  demonstration controls. A backend must authenticate the principal and enforce
  tenant, resource and ownership grants on every request.
- Account balances stay in their own live or demo environment. Reservations
  and available funds come from the withdrawal eligibility service. History
  uses the existing lifecycle and exact money values without posting or
  changing transactions. Activity is a client timeline, not an audit log.

### Backend handoff

Replace the directory adapter with server side filtering, stable pagination
and aggregates. Resolve IDs and authorize each section on the server. Supply
authoritative registration, assignment and status fields when available.
Phase 4.2.2B administrative changes, exports, approvals and impersonation remain
outside this milestone.

### Local verification

Run the following from the project root. Browser checks use disposable contexts
and the local Playwright tools in `.tools`.

```powershell
npm run lint
npm run typecheck
npm run build
npm run test:home
node tests/super-admin-directory-service.mjs
node tests/super-admin-service.mjs
```

With the development server on port 5232 or the demo build on port 4233:

```powershell
foreach ($engine in 'chrome','msedge','firefox','webkit') {
  node tests/super-admin-directory.mjs http://127.0.0.1:4233 $engine
}
node tests/super-admin-sync.mjs http://127.0.0.1:5232 chrome
```

Screenshots are written locally to `.tools/qa/client-directory/` and remain
outside Git. They cover the directory, filters, details and unavailable states.
The browser checks cover 320 through 1920 pixels, including 820, 821 and 822,
keyboard tabs, scroll restoration, accessibility and same-origin profile updates.
The sync check exercises pending KYC, deposits, withdrawal holds and internal
transfers against the shared records.

### Verification results

- PASS: lint, TypeScript, standard build, 81 asset checks and homepage regression.
- PASS: directory service, role isolation, shared profile, workspace service and
  browser workflow, financial persistence and synchronization checks.
- PASS: directory browser checks in Chrome, Edge, Firefox and WebKit against the
  local demo build. Chrome checked all 16 requested widths and automated WCAG
  accessibility rules. Keyboard tab navigation and scroll restoration passed.
- PASS: Super Admin foundation, overview and cross-dashboard sync in Chrome.
  The standard production preview rejected demo login and a forged demo marker.
- Limits: only one client has shared service data. Simulated entries have no
  account or financial data. Browser storage is local to the origin and profile.
  No backend authorization, public deployment or administrative mutations were
  tested or implemented.

## Earlier overview · 4.2.0 and 4.2.1

The following describes the original overview milestone. Directory counts,
recent users and navigation now use the 4.2.2A contracts above.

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

Phase 4.2.2B is documented below. No deployment or production connection is part of this milestone.

## Phase 4.2.2B — Client administration

The Users & Clients directory and details provide simulated management actions. The focused asynchronous adapter in `clientAdministration.ts` resolves stable IDs through the existing directory. It stores administrative metadata separately from profiles, authentication, KYC, accounts, partner and financial records. The default administrative status is Active when no record exists. This is a local display default.

The centralized permission model grants the following capabilities only to the demo Super Admin. Service entry points also check the session role and known demo identity.

- `clients:view` for directory and administrative state
- `clients:manage-status` for status changes
- `clients:notes:view` and `clients:notes:create` for staff notes
- `clients:assign` for eligible representatives and assignment filtering
- `clients:history:view` for client-specific events
- `clients:export` for the controlled directory CSV

Active may move to Restricted or Suspended. Restricted may move to Active or Suspended. Suspended may move to Active. Every change needs a reason of 3–500 characters and confirmation. No-op and unsupported transitions are rejected. These statuses do not suspend login, restrict trading or payments, or change KYC or partner status.

Each client uses a versioned localStorage record under `foxnance.demo-client-administration.v1.`. A write saves the new state and corresponding history together. Operation IDs prevent duplicate submissions and expected versions detect stale dialogs. Storage failures and malformed records surface errors without resetting existing data. Same-origin events refresh other tabs. Web Locks serialize writes where available. Without Web Locks, simultaneous tabs may race because localStorage has no atomic compare-and-swap. Browser storage is editable and provides no production security or durable audit guarantee.

Notes are append-only plain text with author and timestamp. History records the action without duplicating the note body. Staff-only labels and warnings discourage entering secrets. Browser storage is visible to anyone with access to the browser profile, so it must never contain confidential production data. Notes are excluded from client views, search and CSV.

The deterministic demo representative list includes stable staff references. Assignment, reassignment and removal are confirmed and recorded. Assignment grants no client access. Client history is separate from client activity and records only actual local actions, newest first.

Directory export includes all matching pages and an explicit field allowlist. It excludes contact details, notes, credentials, documents, balances and transactions. CSV values are quoted and spreadsheet formula prefixes are escaped. Export metadata is stored separately without the payload or search terms. Lead export remains approval-required and unavailable until a real approval workflow exists. No production export or external delivery is connected.

Administrative actions do not call financial mutation services. Isolated tests compare account, balance, reservation, transaction, KYC, partner and profile snapshots before and after actions. Future backend work requires server-side authentication and resource authorization, transactional version checks, protected note storage, durable audit and approval enforcement, and independently enforced financial and trading boundaries.

## Phase 4.2.3 — Admin Management

The directory is at `/super-admin/admins` and details at `/super-admin/admins/:id`. The sidebar remains active on detail routes. Directory filters and scroll position are retained within the current authorized session.

### Sources and metrics

The adapter in `administratorManagement.ts` starts with the existing demo Super Admin and Admin identities and eight deterministic fictional records. The Super Admin is protected from all mutations. The Admin demo identity retains its existing login behavior. Other records and new invitations have no authentication accounts. Creation dates for registered identities and last activity for all identities are unavailable. No activity is inferred from a management action.

Total includes all records, including the protected identity and cancelled invitations. Active counts active records. Restricted / Suspended combines those two statuses. Pending Invitations counts pending records. Cards describe the whole directory independently of filters. Search covers names, references and available email. Date filters exclude unavailable creation dates.

### Operations and permissions

Only the Super Admin session receives `admins:view`, `admins:invite`, `admins:edit`, `admins:manage-status`, `admins:assign-role` and `admins:history:view`. Routes and service entry points check grants. The service resolves the actor from the session and rejects unknown demo identities. Existing Admin and Sales login permissions remain unchanged.

Invitations accept a name, reserved example or .test email, approved template and optional reason. Confirmation creates a pending metadata record. Duplicate emails, references and operation IDs are rejected. No password, email delivery or login is created. Resend records an event only. Profile editing changes the display name only.

Pending invitations may be activated as simulated acceptance or cancelled. Active may become Restricted or Suspended. Restricted may become Active or Suspended. Suspended may become Active. Cancelled is terminal. Status and role changes require a reason and confirmation. The Super Admin cannot be modified here.

Operations Admin and Support Admin are read-only simulated template definitions with descriptive scopes and permissions. Assignments record the actor, timestamp and previous and new templates. These templates grant no authentication or client-data access. Super Admin is never an assignable template. Full permission editing and Sales Team management remain deferred.

### Persistence and backend boundary

The versioned `foxnance.demo-administrator-management.v1` record contains only administrator-management metadata and history. A single write stores state and the matching event together. Version checks reject stale dialogs. Operation IDs prevent repeat submissions. Same-origin events refresh other tabs. Web Locks serialize writes where available. Without Web Locks simultaneous writes can race. Invalid records and storage failures surface errors without resetting data.

Browser history is editable and has no production audit guarantee. Production requires server-authenticated identities, tenant and resource authorization, protected invitation delivery, transactional uniqueness and version checks, durable audit records and independently enforced access policies. No client funds, KYC, trading accounts, payments or existing authentication records are modified.

Local checks use `node tests/administrator-management-service.mjs` and `node tests/administrator-management.mjs http://127.0.0.1:4234 chrome`. The browser script also accepts `msedge`, `firefox` and `webkit`. Screenshots remain in the ignored `.tools/qa/administrator-management/` directory.

## Phase 4.2.4 — Sales Team management

### Routes and service contracts

`/super-admin/sales` provides the directory and `/super-admin/sales/:representativeId` provides Overview, Assigned Clients, Performance and Administrative History. The asynchronous `createSalesTeam` service supports directory queries, detail and assignment queries, invitations, profile and status commands, and history. Unknown IDs return an unavailable state. Directory filters and scroll position are retained when returning from details.

### Sources and identity

The registered Sales demo identity retains `demo-sales_agent` and `SALES-DEMO-01`. Existing simulated identities retain `sample-sales-02` and `sample-sales-03` and their original references. New invitations receive stable generated IDs and references and remain simulated. Profile changes affect display metadata only. A sales representative has no automatic partner identity or authentication privileges.

Client assignments remain in the existing client administration records under `foxnance.demo-client-administration.v1.<clientId>`. Both management screens read and write through the same client administration service. No independent assignment store is created. The directory counts distinct client IDs, with one representative per client. It distinguishes service-backed clients from simulated directory entries. Performance counts assigned, approved and pending verification records and known active live accounts. Unknown account coverage is reported separately. No revenue, commission or payout calculation is provided.

### Lifecycle and authorization

New invitations require a reserved example.com, example.org, example.net or .test address and start pending. Duplicate emails, references and operations are rejected. Resend records a local event without delivering email. Pending may become active through simulated acceptance or cancelled. Active may become restricted or suspended. Restricted may become active or suspended. Suspended may become active. Cancelled is terminal. Status changes require a reason and confirmation. Existing assignments remain on restriction or suspension, and new assignments require an active representative. Reassignment and removal require confirmation.

Only authorized Super Admin sessions receive `sales-team:view`, `sales-team:invite`, `sales-team:edit`, `sales-team:manage-status`, `sales-team:assign` and `sales-team:history:view`. Assignment also requires `clients:assign`, and combined assignment history requires `clients:history:view`. Services resolve the actor from the session. Existing Client, Admin and Sales login privileges remain unchanged.

### Persistence and production boundary

The versioned `foxnance.demo-sales-team.v1` store holds representative metadata and management events only. Client assignment events remain with the client record. Writes validate records and operation IDs, check versions and store the event with the changed record. Same-origin notifications and storage events refresh both screens. Web Locks serialize relevant writes where available. Without browser locking, concurrent writes may race. Local storage and history are editable and provide no tamper-proof audit guarantee.

Production requires server-side authentication, permission and tenant/resource checks, transactional assignment and uniqueness enforcement, durable audit records and an approved invitation workflow. A future assigned-client permission must scope every query to the authenticated representative and authorized assignments. Displaying an assignment grants no access to client data. This phase adds no login, email delivery, CRM, partner, payment or commission integration.

Local checks use `node tests/sales-team-service.mjs` and `node tests/sales-team.mjs http://127.0.0.1:4235 chrome`. The browser script also accepts `msedge`, `firefox` and `webkit`. Screenshots remain in the ignored `.tools/qa/sales-team/` directory.

## Phase 4.2.5 — Roles & Permissions

### Routes and contracts

`/super-admin/roles` provides the role directory. `/super-admin/roles/:roleId` provides Overview, Permissions, Assigned Staff and Change History. `createRoleManagement` supplies directory, detail, comparison, effective preview, scoped evaluation, assignment preview and versioned mutation contracts. Unknown IDs are unavailable.

`roleCatalog.ts` defines resource actions, descriptions, scopes, applicable categories, dependencies and restrictions. Financial approval, rejection and settlement actions are locked. Financial history has no delete action. Custom Admin templates cannot configure privileged administrator, role, settings or approval resources. Sales templates permit assigned resource views and own notifications only. A dependent action requires a compatible view scope. Assigned scope checks membership in the resource's assigned staff IDs and never implies platform scope.

### Templates and identity boundaries

System templates for Super Admin, Operations Admin, Support Admin and Sales & Marketing are protected. Super Admin cannot be duplicated. Eligible system templates may be duplicated into validated custom Admin or Sales previews. Custom templates support editing, activation and deactivation with a reason and confirmation. Deactivation checks for active assignments. Names and references are unique.

Assigned Staff derives from existing administrator template metadata and Sales Team identities. Counts include pending and inactive records. No separate staff repository is created. Assignment preview validates an active staff identity, category and active non-owner template. Existing staff models cannot store custom template assignments safely, so the preview never writes an assignment. Existing Admin and Sales identities and their login privileges remain unchanged.

The catalog, comparison and effective previews are simulated. Restricted actions are excluded from effective previews. Actual current demo session grants are displayed separately and remain controlled by `demoAuthentication.ts` and `hasPermission`. The overview's illustrative matrix is not an authorization source. No custom role creates a login or grants platform-wide Sales access.

### Authorization, persistence and production

Only authorized Super Admin sessions receive `roles:view`, `roles:create`, `roles:edit`, `roles:assign`, `roles:manage-status` and `roles:history:view`. Service boundaries resolve the actor from the session and enforce action-specific grants. Unknown permissions fail closed.

The versioned `foxnance.demo-role-templates.v1` store contains custom template configuration and its change history. Operations use unique IDs, version checks, validation and Web Locks where available. Same-origin events and storage notifications refresh open views. A single write stores each change and its event. Without Web Locks, concurrent writes can race. Browser storage is editable and history is not tamper-proof.

A production backend must authenticate principals, enforce tenant and resource scopes on every request, validate policies and dependencies, enforce assignment eligibility and transactional uniqueness, and maintain durable audit records. Server-side provisioning and approval execution remain future work. No financial, KYC, partner, account or client records are changed by role configuration.

## Phase 4.2.6 — Approval Center and rules

### Routes and source mapping

`/super-admin/approvals` lists shared requests. `/super-admin/approvals/:requestId` opens a safe source projection. `/super-admin/approvals/rules` and `/super-admin/approvals/history` show policy previews and recorded decisions.

The authorized client directory resolves shared owners only. Withdrawal requests come from the owner-scoped withdrawal service and retain the requested amount and reservation state and amount. KYC submissions come from the verification service with only reference, status and timestamps. Live account creation requests come from the account creation service. Completed demo account creation and simulated directory-only clients are excluded. The older `ApprovalRequest` interface lacks source revision and ownership detail, so the center uses a typed read projection without creating another source repository. No raw KYC drafts or source notes are returned.

### Review and policy boundaries

Pending review counts source-pending requests without a recorded decision. Approved and rejected counts cover all recorded decisions. Awaiting follow-up counts approved reviews whose source is still pending. Source pending includes requests already reviewed. All counts span all dates and the overview labels both pending counts.

A confirmation records an approved-for-follow-up or rejected review in local metadata. Rejection requires a reason. No decision executes a payout, releases a reservation, credits funds, changes KYC or provisions an account. Source status and revision are checked again before saving. The session supplies the reviewer and self-review is denied when the owner matches. There is no independent maker identity for every future workflow, so sensitive execution remains unavailable.

The typed rule catalog protects withdrawal, KYC rejection and manual credit rules. Promotion and lead-export requirements can be changed as previews with a reason and confirmation. The only supported approver is Super Admin. Future workflows have no connected request source. The legacy client export safeguard remains unchanged. Neither rule previews nor custom role templates change actual session grants or source enforcement.

### Permissions and storage

Super Admin demo sessions receive `approvals:view`, `approvals:review`, `approvals:rules:view`, `approvals:rules:configure` and `approvals:history:view`. Other roles and missing grants are denied. Client directory permission is also required to resolve shared owners. Production demo authentication remains disabled in standard builds.

`foxnance.demo-approvals.v1` stores only review and rule metadata with history in one write. Operation IDs, source revisions and rule versions prevent duplicate or stale changes. Same-origin events and storage notifications refresh views. Web Locks serialize cross-tab writes where available and a local queue serializes writes within one tab. Without Web Locks, different tabs can race. Source writes use separate locks, so a source can change immediately after review validation. Browser history is editable and is not a secure audit record.

Production requires server-side authentication, resource scope and maker-checker enforcement, transactional source and decision version checks, durable audit records and separately authorized execution. No live approval, payment, KYC or provisioning integration is included. Trading Accounts Management remains deferred.

## Phase 4.2.7 — Trading Accounts Management

### Routes and shared sources

`/super-admin/trading-accounts` lists shared account records and `/super-admin/trading-accounts/:accountId` provides Overview, Financial Summary, Transaction History, Account Activity, Administrative History and, for eligible live requests, Approval Review. Directory search, filters and pagination are retained in the authorized Super Admin session.

`tradingManagement.ts` resolves owners from shared client directory entries and checks account detail against that owner. Simulated directory-only clients and isolated foreign fixtures are excluded. Ambiguous account IDs and unknown references are unavailable. Public references and internal IDs remain distinct. Account requests are linked through the shared creation request identity. Total counts distinct shared account records including pending requests. Active Live counts active live records, Demo counts demo records, and Pending counts pending creation requests. These counts do not sum money.

Balances and equity come from the shared account service. Live withdrawal reservations and available funds come from the shared withdrawal eligibility service. Demo funds are kept separate and withdrawal availability is unavailable for Demo accounts. Pending live requests are shown as unprovisioned. Unified history is owner-scoped and includes a transfer once for either participating account. The adapter rejects a page containing an out-of-scope transaction and exposes only the account-scoped transaction projection. Account activity shows only the recorded creation timestamp when available. Approval Review links to the existing Approval Center projection. A review outcome never provisions an account.

### Simulated oversight

Flag, clear, note, restriction request and suspension request record administrative metadata only. They never change the account lifecycle, login, ownership, leverage, funds, KYC, withdrawal eligibility or financial requests. Reasons are required and validated. Repeated flags, clears and duplicate restriction or suspension requests are rejected. The service checks the current session, operation ID and expected version before saving.

The versioned `foxnance.demo-trading-oversight.v1` store contains management events only. The event records the account and owner references, session actor, timestamp, reason, previous and next flag and version. A single write persists the event and resulting state. Same-origin events and storage notifications refresh open views. Web Locks serialize writes where supported, with an in-page queue as a fallback. Separate tabs can race without Web Locks. Source services and oversight storage do not share a transaction. Storage is browser-profile and origin specific and can be edited by the user. It provides no tamper-proof audit guarantee.

### Authorization and backend boundary

Only the authorized Super Admin demo session receives `trading-accounts:view`, `trading-accounts:history:view`, `trading-accounts:review` and `trading-accounts:notes:create`. Route and service checks use the centralized permission function. Notes additionally require review access. Actor identity comes from the session. Preview role templates do not grant access. Standard production authentication remains disconnected.

A production implementation needs server-side authentication, permission and owner/tenant checks on every read and mutation, protected financial projections, transactional version and idempotency checks, durable audit storage and separately approved execution controls. MT5 provisioning, trading execution and financial settlement remain unavailable. KYC management is deferred to Phase 4.2.8.

Focused checks use `node tests/super-admin-trading-accounts-service.mjs` and `node tests/super-admin-trading-accounts.mjs <demo-url> <chrome|msedge|firefox|webkit>`. Browser screenshots remain under the ignored `.tools/qa/trading-accounts/` directory.

## Phase 4.2.8 — KYC & Verification Management

### Shared requests and privacy

`/super-admin/kyc` lists submitted shared verification requests and `/super-admin/kyc/:requestId` shows overview, requirements, fictional document summaries and history. The authorized client directory resolves shared owners. The adapter checks both the record and request owner, excludes ambiguous references and never falls back to another owner. Drafts and simulated directory-only clients do not enter the queue. Cards count requests by source status, not distinct clients or review outcomes.

The shared VerificationService provides source status, timestamps and fictional sample references. The projection exposes category, side, sample ID and step only. Profile details, raw drafts, identity numbers, addresses and images are withheld. Previews are labeled fictional and contain no uploaded documents. The client service has no reviewer mutation. The pure `applyVerificationDecision` helper remains an isolated future boundary and is never called by this module.

### Review and permissions

The Approval Center is the single review store. Approve for follow-up, reject review and request additional information record a review outcome with an operation ID, session actor, timestamp, reason when required and an affected step for information requests. The new information outcome is limited to KYC. A decision is final for that source request in this demo. It does not notify the client or change the shared verification status. A new source submission would require a separately supported source lifecycle. The protected KYC rejection rule remains enabled.

Only the authorized Super Admin demo session receives `kyc:view`, `kyc:review` and `kyc:history:view`. Review also requires `approvals:review` and the shared approval service checks the actor, source revision, version, duplicate operation and self-review. KYC decisions from Approval Center require KYC review permission as well. Review history requires the corresponding history grants. Preview role templates grant no actual access.

### Persistence and production boundary

Review metadata is stored only in the existing versioned Approval Center store. Its validation supports older decisions and the new KYC information-request step. Web Locks and an in-page queue serialize writes where available. Same-origin storage events and revision notifications refresh both screens. Without Web Locks, separate tabs may race. Browser storage is editable, profile and origin specific, and cannot synchronize across devices or provide tamper-proof auditing.

Review-only actions leave KYC source status, account eligibility, account ownership and status, balances, reservations and financial history unchanged. No MT5 provisioning, payment execution or real verification is connected. Production requires server-authenticated reviewer identity, tenant and resource authorization, maker-checker and eligibility checks, transactional idempotency and audit, protected document access, encrypted private storage, content validation and malware scanning, retention and deletion policies and separately authorized source transitions.

Focused checks use `node tests/super-admin-kyc-service.mjs` and `node tests/super-admin-kyc.mjs <demo-url> <chrome|msedge|firefox|webkit>`. Screenshots remain in the ignored `.tools/qa/kyc-management/` directory. Deposit and Withdrawal Management remain deferred.

## Phase 4.2.9 — Super Admin Deposit Management

### Shared data and ownership

`/super-admin/deposits` and `/super-admin/deposits/:depositId` read the shared DepositService. The adapter resolves shared directory owners and their trading accounts, then requests deposits for each account. It validates both owner and account references, excludes ambiguous IDs and never substitutes another client's data. Only safe amount, method, account and status fields are projected. Legacy transaction fixtures and internal transfers are not deposit requests.

The directory's counts use the current filters across all dates unless a date range is selected. Total counts source requests, Pending includes pending and processing, and Completed counts completed source requests. Completed Deposit Amount sums recorded credited amounts for completed requests using safe integer minor units, grouped by currency. If a completed amount is unavailable, the total is unavailable. An empty completed set displays zero USD under the current USD-only domain contract.

### Amounts and review

Requested, provider fee, brokerage fee, payable and credited values come from the source quote. Null values remain not configured. A quoted credit on a pending request does not establish a payment or ledger movement. The shared repository validates movements for completed requests. Method availability and limits come from demo configuration. No payment credentials, gateway calls or payment confirmation are supported.

The Approval Center projects pending deposits under a stable deposit reference. Processing and terminal source requests cannot receive a new review. Approve for follow-up and reject record a local review decision only, with a required reason for rejection. The protected deposit-review rule cannot be disabled. Approval Center and Deposit Management share the same decision store and source revision checks. A review never changes the source status, amounts, balances, reservations, KYC, ownership, eligibility or movements.

### Authorization and persistence

Only the Super Admin demo session receives `deposits:view`, `deposits:review` and `deposits:history:view`. Review also requires `approvals:review`; history requires the corresponding Approval Center history grant to read decisions. Route and service checks fail closed. Actor identity comes from the session. The existing versioned approval store validates records, operation IDs and versions and uses Web Locks where available. Same-origin revision events and storage events refresh the views. Browser storage is editable and profile specific. Without Web Locks, separate tabs can race. Source and review stores do not share an atomic transaction.

Production requires server-authenticated, tenant-scoped authorization, transactional source revisions and idempotency, durable audit, protected payment data and independently verified payment-provider events. Settlement and ledger credit require separately authorized, reconciled server workflows. No live gateway or financial execution is connected. Withdrawal Management remains deferred.

Focused checks use `node tests/super-admin-deposit-service.mjs` and `node tests/super-admin-deposits.mjs <demo-url> <chrome|msedge|firefox|webkit>`. Screenshots remain in the ignored `.tools/qa/super-admin-deposits/` directory.

## Phase 4.2.10 — Super Admin Withdrawal Management

### Shared sources and ownership

`/super-admin/withdrawals` and `/super-admin/withdrawals/:withdrawalId` project the shared WithdrawalService. The adapter resolves shared directory owners, validates account and request ownership, excludes ambiguous references and returns unavailable for unknown IDs. Simulated directory-only clients and foreign-owner records are excluded. No withdrawal, reservation, balance or ledger copy is stored.

Total and Pending Review count matching source requests. Pending Review includes only `pending_review`. Completed counts only `completed` source records. These counts follow the selected filters and date range. Held Withdrawal Funds is a current platform-wide sum of distinct held withdrawal debits across all dates, independent of filters. It excludes transfer holds and uses safe integer minor units grouped by currency. The current money domain supports USD.

### Amounts, lifecycle and reservation visibility

Requested amount, fees, total debit and quoted payout come from the recorded WithdrawalAmounts. Current method configuration supplies availability, safe sample destination labels and fee treatment. An unconfigured fee remains unavailable. On-top fees increase debit; from-payout fees reduce the quote. The UI never recalculates historical amounts or treats a quote as proof of payment.

`reservationFor` derives held, released or consumed from the shared source lifecycle. Pending review, information required, approved, processing and reconciliation required retain the hold. Completed consumes it. Rejected, cancelled and failed release it under the shared domain rules. A confirmed unpaid failure is required at the payout boundary. Account-level availability comes from WithdrawalService accounts and includes both withdrawal and transfer holds. The selected withdrawal's reservation is shown separately.

The lifecycle timeline uses recorded source status and timestamps only. Review history is a separate Approval Center projection. A pending source request can receive an approve-for-follow-up or rejected review with confirmation. Both are simulated metadata only. A rejection leaves the source and its hold unchanged. No payout attempt, movement, release, consumption or client notification is created by the review. Client cancellation continues through the existing client service.

### Access, persistence and production

Only the authorized Super Admin demo session receives `withdrawals:view`, `withdrawals:review` and `withdrawals:history:view`. Review also requires `approvals:review`; history requires `approvals:history:view` to read review events. Approval Center enforces the withdrawal-specific grants as well. The actor is resolved from the session. Protected withdrawal approval rules remain unchanged.

The existing versioned Approval Center store holds review events. Source revisions, expected versions, operation IDs and Web Locks where available guard writes. Same-origin events and storage notifications refresh both dashboards. Without Web Locks, separate tabs can race. Source and review stores are not atomic together. Browser data is editable, origin and profile specific, and cannot provide tamper-proof audit or cross-device synchronization.

Production needs server-side authentication, tenant and financial authorization, maker-checker separation, durable audit and transactional source/version checks. Payout execution requires separately authorized provider integration, idempotent attempts, verified outcomes, reconciliation and atomic ledger/reservation updates. No banking API, payout execution or balance editing is exposed. Financial Oversight remains deferred to Phase 4.2.11.

Standard production continues to disable demo authentication. The separate demo build enables fictional sessions for local review.

Focused checks use `node tests/super-admin-withdrawal-service.mjs` and `node tests/super-admin-withdrawals.mjs <demo-url> <chrome|msedge|firefox|webkit>`. Screenshots remain in the ignored `.tools/qa/super-admin-withdrawals/` directory.

## Phase 4.2.11 — Financial Oversight

### Sources and metrics

`/super-admin/financial-oversight` and its `/:transactionId` detail use the shared owner-scoped history, account, deposit, withdrawal and transfer services. The read-only financial evidence contract exposes signed movements from the same repository. The client directory resolves shared owners and account membership. Foreign accounts and ambiguous references are excluded or rejected. No financial data is copied to another store.

Funding KPIs cover live accounts and source-completed requests with recorded completion timestamps. Deposits use credited amounts and withdrawals use payout amounts. Net external funding subtracts payouts from credits. Fees are excluded from these amounts, and internal transfers are excluded entirely. Transfer count and amount count each completed transfer once. Legacy samples lack reliable completion and movement coverage and are excluded from funding totals. They remain visible in the directory with a coverage warning. The overview uses the same funding definitions.

Periods use inclusive UTC dates and an exclusive midnight boundary after the end date, up to 366 days. Completed records use their recorded completion time. Other records and legacy samples use their recorded creation time in the activity directory. Daily charts use completion dates. Current withdrawal holds and reconciliation-required counts span all dates. The activity filters affect the directory and export, while the date range controls funding charts and totals.

### Reservations and reconciliation

Withdrawal and transfer reservations use their existing projection functions. Held withdrawal totals exclude transfer holds and released or consumed reservations. Account availability comes from the withdrawal eligibility service and includes both kinds of holds. Live and demo records remain labeled separately. Demo accounts do not contribute to funding KPIs.

The simulated consistency panel compares recorded source status, completion events and linked signed movements where coverage exists. It identifies reconciliation-required source states and reports missing or mismatched movement evidence. Legacy samples have unavailable coverage. The repository validates its own records before returning them, so corrupt storage can cause the whole read to fail with a retry state. No provider confirmation, automated repair or financial execution is connected.

### Authorization, export and backend boundary

The Super Admin demo requires `financial-oversight:view` plus client, deposit, withdrawal and trading-account visibility. Details require `financial-oversight:history:view` and CSV export requires `financial-oversight:export`. The service checks the session identity and permissions. Preview roles confer no grants.

CSV export includes all matching authorized rows, UTC period, filters and a simulated-data notice. It contains references and financial metadata only, without payout destinations, personal names or review notes. Cells are quoted and spreadsheet formulas escaped. Browser downloads are local. No export audit is claimed.

Same-origin financial and approval revision events refresh the views. Browser storage is editable and specific to a browser profile and origin. Production requires server-side tenant and resource authorization, bounded server queries, durable export auditing, signed provider evidence, transactional ledger reconciliation and separate maker-checker execution controls. No payments, balance edits or repairs are available here. IB & Partners Management remains deferred.

Focused checks use `node tests/financial-oversight-service.mjs` and `node tests/financial-oversight.mjs <demo-url> <chrome|msedge|firefox|webkit>`. Screenshots are kept in the ignored `.tools/qa/financial-oversight/` directory.

## Phase 4.2.12 — IB & Partners Management

### Shared sources and identity

`/super-admin/partners` and `/super-admin/partners/:partnerId` use the existing owner-scoped `PartnerService.read` and the shared partner domain. The current adapter exposes one registered demo client owner and its IB profile. The client ID, IB ID, referral code, direct referral IDs, affiliate IDs, campaign IDs and commission IDs remain distinct. The client link is resolved through the registered owner. Masked referrals are sample-only and have no authoritative mapping to Client Details. Sales representatives are not IB partners.

The directory counts the one shared profile, active source profiles and distinct direct referral IDs. Direct affiliate counts come from the source network. Validation rejects foreign parents, duplicate references, invalid campaign links and duplicate commission events. The source provides one network level only. Affiliate referral counts are source-reported. The adapter does not create additional partners or copy books.

### Commissions and review

Commission totals use the existing validated integer USD minor units and lifecycle. Approved means currently Approved and unpaid. Paid is a separate historical source status. Pending and Rejected are excluded from approved totals. No rates or commissions are calculated from funding. The client source indicators are simulated and do not verify settlement.

Partner applications and campaigns remain in the existing client service. The current default profile is Active, so application submission is available only for a Not enrolled fixture. Campaign creation refreshes the admin view through the existing partner revision event. The Approval Center has no partner or commission decision contract. This module records private administrative review requests and notes without changing the source status, granting access, paying commissions or creating balance movements.

### Access and persistence

Only the authorized Super Admin demo session receives `partners:view`, `partners:review`, `partners:notes:create` and `partners:history:view`. Route and service checks require the view permission and the relevant action permission. The actor comes from the session. Client access remains owner-scoped.

The versioned `foxnance.demo-partner-management.v1` key stores only administrative state and private events. Events contain operation ID, partner ID, actor, timestamp, previous/new state and reason. Writes validate records, reject duplicate operations and stale versions or source revisions, and use Web Locks where available. Same-origin events and storage notifications refresh views. Without browser locking, tabs may race. Source and administrative storage are separate and cannot be updated atomically. Local storage is editable and limited to one browser profile and origin.

Production requires server-side identity and resource authorization, secure private audit storage, transactional version checks, validated attribution and cycle prevention, and independently verified commission events. Real settlement, payout and approval execution remain unavailable. Promotions Management and Reports & Analytics remain deferred.

Focused checks use `node tests/partner-management-service.mjs` and `node tests/partner-management.mjs <demo-url> <chrome|msedge|firefox|webkit>`. Screenshots stay outside Git in `.tools/qa/partner-management/`.
## Phase 4.2.13 — Promotions & Campaign Management

### Shared catalog and lifecycle

`/super-admin/promotions` and `/super-admin/promotions/:campaignId` use the same resolved campaign catalog as the Client Dashboard. The immutable seed in `promotions/config.ts` is combined with validated, versioned local overrides in `foxnance.demo-promotion-catalog.v1`. Existing campaign references and participation and benefit storage keys remain unchanged. Only the registered demo client's shared participation book is available for oversight. Hidden drafts never appear in the client campaign library.

Effective availability uses the existing UTC start/end rules. A scheduled campaign becomes active when its start is reached. Public active and scheduled counts use effective availability and visibility; participation metrics count source records for the registered demo client. Date filters select campaign start dates inclusively.

Create and duplicate produce drafts. Drafts and paused campaigns can be edited. Pause stops new participation, and cancellation removes the campaign from the public library. Existing participation and non-financial benefit records remain intact. Resume requires a valid current period and a new simulated review. Expired campaigns cannot be activated by a status toggle. Editing a campaign clears its pending or approved review.

### Review, terms and eligibility

The Approval Center's promotions rule is a preview-only configuration with no campaign request source. This module therefore records an explicitly local publication review in the campaign catalog. Request, simulated approval and publish/resume are separate actions. Approval requires `approvals:review`; an approval alone cannot publish. The shared preview rule cannot disable this workflow. The single demo Super Admin can perform these simulated steps, so this is not production maker-checker enforcement.

Eligibility uses the existing KYC, live-account, partner and USD context and the shared eligibility engine. The requirements-only preview ignores schedule and visibility. Actual client submissions recheck availability, ownership, requirements and duplicate participation. Changing conditions creates an immutable terms version; prior participation records retain their terms ID and version. Published campaigns must be paused before editing. Benefits remain recognition or access only, with no financial execution.

### Access, persistence and safety

Management permissions are `promotions:view`, `promotions:create`, `promotions:edit`, `promotions:manage-status`, `promotions:participations:view` and `promotions:history:view`. They are granted to the Super Admin demo session only and checked at route and service boundaries. Actor identity comes from that session. Existing client access remains owner-scoped.

Catalog writes store configuration, review metadata and administrative events together, with operation IDs and version checks. Same-origin revision events and storage notifications refresh both dashboards. Web Locks coordinate catalog and participation writes where available. Without browser locks, separate tabs can race. Browser storage is editable and limited to a browser profile and origin. It provides no durable or tamper-proof audit.

Production requires server-side authorization and resource scope, transactional version checks, immutable terms and acceptance records, secure auditing, separate reviewers and bounded queries. No real bonus, trading credit, cash reward, legal terms, payment or commission is issued. Reports & Analytics and CMS remain deferred.

Focused checks use `node tests/promotion-management-service.mjs` and `node tests/promotion-management.mjs <demo-url> <chrome|msedge|firefox|webkit>`. Screenshots remain in ignored `.tools/qa/promotion-management/`.
## Phase 4.2.14 — Reports & Analytics

The platform workspace lives at `/super-admin/reports`, with configuration at
`/super-admin/reports/generate/:type`, session previews at
`/super-admin/reports/preview/:reference`, and local metadata at
`/super-admin/reports/history`. Client Reports & Statements remains owner-scoped.
The platform adapter uses the existing directory, trading account, KYC, partner,
promotion, approval and financial oversight services. No financial or identity
repository is copied. The directory includes explicitly marked simulated entries;
only shared identities contribute to registered-client and account KPIs.

The library supports deposits, withdrawals, unified transactions, transfers,
account activity statements, reservations, reconciliation observations, clients,
verification, trading accounts, commissions, referrals, affiliates, promotion
participation, campaign counts and approval reviews. Account statements contain
recorded activity, not a verified opening/closing balance. A staff activity
report and trading performance are unavailable here. Campaign counts do not
represent conversion, revenue or trading volume.

Current-state counts and reservation records are independent of the selected
period. Dated reports use UTC calendar days with an inclusive start and an
exclusive midnight after the end date, limited to 366 days. Completed financial
records use the recorded completion time and are excluded from dated results
when that time is unavailable. Other financial rows use submission time.
The funding chart and KPIs use the shared financial oversight calculation.
Completed live deposits use credited amounts and completed live withdrawals use
payout amounts excluding fees. Pending and review-only decisions do not settle
funds. Transfers are separate source records and never external funding. USD is
the supported currency, with exact integer minor-unit arithmetic. Legacy
coverage gaps are shown on the dashboard. No currency conversion is performed.

Generation validates report types, UTC dates, supported filters and referenced
owners/accounts. Platform access requires the authorized Super Admin session,
`reports:view` and the relevant domain permissions; generation, export and
history have separate permissions. Financial exports also require financial
oversight export permission, and client directory exports require client export
permission. Preview role policies grant no actual access.

Preview and PDF/CSV exports share a copied snapshot in memory. PDF uses the
existing branded, paginated renderer with a text fallback if the logo fails.
CSV uses UTF-8 BOM, quoted cells and spreadsheet formula protection. Exports
contain the full snapshot, excluding credentials, contact details, document
payloads and private notes. Reports are simulated and unofficial.

Local storage contains at most 100 generation metadata entries, including
actor, period, filter names and count. It contains no report rows or reference
filter values. After refresh, history can configure a fresh report; it cannot
reproduce the old snapshot. Up to ten snapshots are retained in the current
workspace instance. Cross-tab revisions refresh local views on the same origin
and browser profile. Web Locks serialize writes where available. Without them,
separate tabs can race. Local storage and demo permissions are not a security or
tamper-proof audit boundary. Production requires server-side authorization,
resource scoping, validated reporting queries, durable audit and protected
export delivery.
## Phase 4.2.15 — CMS & Website Content

`/super-admin/cms` contains the content library and current counts.
`/super-admin/cms/:pageId` provides sections, editing, preview, version
comparison, publication review and activity history. The read-only media
library is at `/super-admin/cms/media`. Authenticated preview frames use
`/super-admin/cms/preview/:pageId`.

The shared catalog in `src/content/cmsCatalog.ts` identifies four pages.
Homepage uses the hero supporting text from `src/data/homepage.ts`.
About Us uses the hero description and introduction from
`src/data/company.ts` and `AboutUsPage`. Help Centre uses the hero
description from `src/data/company.ts`. Academy uses the hero description
from `src/data/academy.ts`. The catalog holds stable routes and approved
bundled artwork references. Only the listed plain-text fields are editable.
Other sections remain code-managed, including FAQ answers, account and market
specifications, contact details, navigation, links, artwork and legal content.
No arbitrary routes, HTML, assets or code can be entered.

The shared public hook resolves only the latest published version when the
existing demo configuration is enabled. Standard production always renders
the static baseline. Drafts are visible in authenticated preview frames using
the actual page components, with desktop, tablet, mobile and section views.
Save changes before previewing. The preview excludes the global site shell.
Bundled media is read-only and uploads are unavailable.

Draft creation copies the current published version. Saving creates a new
draft version and invalidates earlier review or scheduling. Submission,
approval or rejection, and publication are separate operations. Rejection
requires a reason. Restoring a published version creates a new draft and
leaves published content unchanged. Published versions are immutable in the
application workflow. A scheduled approved version is evaluated on app open
and every 30 seconds on an active managed public page. No server job runs.

CMS uses its own simulated review metadata because the existing Approval
Center has no CMS source contract. The same demo Super Admin can review and
publish. Route and service checks use `cms:view`, `cms:edit`, `cms:review`,
`cms:publish` and `cms:history:view`. Preview role templates do not grant
session permissions.

Versioned browser storage contains supported text, published versions, the
current draft and event metadata. Revision checks and operation IDs reject
stale or repeated writes. Web Locks serialize writes where available. Without
them, tabs can race. Same-origin tabs share updates within one browser profile.
Browser-local publication does not change source files, other devices or
Vercel. Storage and local history are not a security or durable audit boundary.
Production needs server authorization, independent review, validated immutable
versions, durable audit, scheduled jobs and a controlled publication service.

## Phase 4.2.16 — System Settings

Open `/super-admin/settings` for the category overview, category editors at
`/super-admin/settings/:category`, and local change history at
`/super-admin/settings/history`. The typed catalog lives in
`settingsCatalog.ts`. General controls the initial client directory page size
(10, 25 or 50). Regional preferences control administrative date display and
timezone; number format is a presentation preview. Operational preferences
set the initial platform report period. Existing directory and report
selections remain intact. Notification preferences are preview-only and
do not change delivery or client preferences.

Security, financial configuration and integration inventory are read-only.
Financial limits and methods come from the existing demo configuration.
Credentials, permissions, financial rules, CMS content and client preferences
are outside the settings store. Integration labels describe local simulation
or missing backends and do not represent live health checks.

The service checks `system-settings:view`, `system-settings:edit` and
`system-settings:history:view` against the Super Admin demo session. A
confirmed save or category reset requires a reason. Reset changes only the
editable values in that category. Each operation records safe previous/new
values, actor, UTC time and configuration version together. Revision checks
reject stale writes and operation IDs reject repeat submissions.

The versioned local record synchronizes across same-origin tabs in the same
browser profile. Web Locks serialize writes where available. Without locks,
tabs can race. Invalid storage is preserved and reported; display consumers
fall back to code defaults. Browser history and authorization are not
production security controls. A backend must enforce authentication,
authorization, validation, concurrency and durable audit. No infrastructure
administration or notification delivery is connected.

## Phase 4.2.17 — Activity Logs

The read-only viewer lives at `/super-admin/activity` and
`/super-admin/activity/:eventId`. It projects existing validated administrative
histories for clients, administrators, sales, roles, approval decisions and
rules, trading account oversight, partners, promotions, reports, CMS and system
settings. Sales assignment events remain in client history. KYC, deposit and
withdrawal review decisions appear through Approval Center. Source business
lifecycle records and financial oversight observations do not constitute
administrative audit events and are excluded. No history is inferred from
current state. A source that fails validation or cannot be read is reported
as unavailable, and export is disabled until coverage is restored.

Identifiers combine module, target and source event ID. Equal timestamps sort
by identifier. Known demo identities provide actor and role labels; unknown
identities remain unavailable. Source history permissions are checked alongside
`activity:view`, with separate `activity:details:view` and `activity:export`
checks. Reasons, notes, raw documents, contact information and payloads are
excluded. The settings detail summary contains validated setting values only.
CSV exports all matching authorized rows using the shared formula-safe CSV
writer. Date filters use inclusive UTC calendar dates, while displayed times
follow administrative display preferences. Navigation history retains
non-sensitive filters for the current demo identity.

The viewer performs read-only source operations and never settles financial
transactions, changes KYC, publishes content or executes approvals. It adds
no audit repository. Same-origin changes refresh through the existing revision
subscription. Browser-local records and permissions can be altered by the
browser owner. Production requires server authentication and resource-level
authorization, durable append-only storage, retention controls, integrity
verification and a paginated audit API.

## Phase 4.2.18 — Notifications Management & Operational Inbox

The Super Admin inbox is available at `/super-admin/notifications` and
`/super-admin/notifications/:notificationId`. The header bell and sidebar badge
use the same authorized snapshot and recipient read state as the inbox.
Opening a notification does not mark it read or change its source request.
Mark read, mark unread and mark all are explicit actions. Mark all covers the
current recipient's authorized notifications across every filter and page.

The service projects pending Approval Center requests for KYC, deposits,
withdrawals and live accounts, plus recorded Activity Logs events from
supported administrative histories. Pending requests are actionable links;
history events are informational. A request can have a separate review-decision
event. Stable source-qualified IDs distinguish events and remove duplicate
projections. Source timestamps are retained. High priority means a pending
review, and does not represent a security incident. Date filters use inclusive
UTC calendar dates. Display timestamps follow administrative date and timezone
preferences. Unavailable sources are disclosed, and bulk marking is disabled
until coverage is restored. No events are inferred from current business state
or client-owned notifications.

The `notifications:view`, `notifications:details:view` and
`notifications:manage-read-state` permissions are granted only to the Super
Admin demo role. Source permissions and internal route allowlists constrain
visibility and links. Display text is controlled, and private reasons, notes,
documents, credentials and raw source payloads are excluded. The client inbox
and its read state remain separate. System Settings notification preferences
remain preview-only.

Only recipient read IDs and operation/version metadata are persisted in a
separate versioned browser record. Writes validate versions and operation IDs,
use Web Locks where available and notify same-origin tabs. Without Web Locks,
concurrent tabs can race. Invalid storage is preserved and reported. Browser
profiles and devices do not share this state. This is demonstration storage,
not a production security boundary or durable delivery system. Production
needs server-side recipient and resource authorization, durable event delivery,
retention, preference enforcement and audit controls. No external messages,
broadcasts or delivery providers are connected.

## Phase 4.2.19 — Super Admin integration and demo handover

The baseline was `dashboard-review` at `ce3b22a`, with a clean working tree.
The Super Admin shell uses the existing demo session, centralized permissions
and shared asynchronous service contracts. The following routes are under
`/super-admin/`. All administrative writes described here are browser-local
simulations. The public website and Client Dashboard retain their own access
boundaries.

| Destination | Route | Demo behavior |
| --- | --- | --- |
| Dashboard | dashboard | Shared counts and funding, with explicitly simulated analytics and health |
| Users & Clients | users, users/:id | Directory, details and simulated administrative actions |
| Admin Management | admins, admins/:id | Simulated invitations, profiles and status |
| Sales Team | sales, sales/:id | Simulated representatives and shared client assignments |
| Roles & Permissions | roles, roles/:id | Template configuration and permission previews; no session grant changes |
| Approval Center | approvals, approvals/:id, approvals/rules, approvals/history | Review-only decisions and rule previews |
| Trading Accounts | trading-accounts, trading-accounts/:id | Shared ownership and financial visibility; administrative review metadata |
| KYC / Verification | kyc, kyc/:id | Fictional document summaries and shared review decisions |
| Deposits | deposits, deposits/:id | Source status and review-only decisions |
| Withdrawals | withdrawals, withdrawals/:id | Source status, reservations and review-only decisions |
| Financial Oversight | financial-oversight, financial-oversight/:id | Read-only financial projections and consistency observations |
| IB & Partners | partners, partners/:id | Shared partner records, referrals and commissions; simulated management |
| Promotions | promotions, promotions/:id | Simulated drafts, review and publication lifecycle |
| Reports & Analytics | reports, reports/generate/:type, reports/preview/:id, reports/history | Authorized projections, local snapshots and CSV/PDF exports |
| CMS | cms, cms/:id | Structured drafts, preview, review and explicit browser-local publication |
| System Settings | settings, settings/:category, settings/history | Typed demo preferences and change history |
| Activity Logs | activity, activity/:id | Read-only source-qualified audit projection |
| Notifications | notifications, notifications/:id | Recipient-scoped read state; header and sidebar share the inbox |

### Architecture and boundaries

Client-owned services validate ownership. Platform projections resolve shared
identities and apply Super Admin and resource permissions. Search links resolve
to the corresponding detail route and respect the same resource permissions.
The overview hides unavailable counts instead of querying restricted sources.
Custom role templates are previews and cannot grant authentication privileges.
Approval decisions do not settle money, release holds, approve source KYC or
provision accounts. Live and demo amounts remain separate. Completed external
funding uses source completion evidence and integer minor units. Legacy
records without reliable completion evidence are excluded from settled totals.
Internal transfers are separate from external funding.

Mock repositories use browser storage, version checks and Web Locks where
available. Revision events and storage events refresh same-origin tabs.
Browser profiles and devices are independent. Without Web Locks, concurrent
writes can race. Browser storage and audit history are editable by the browser
owner and do not provide a production security boundary. Notification read
state is separate from client notifications and source business records.
CMS publication affects only supported demo overrides in the same browser.
System notification preferences remain preview-only.

Production integration requires server authentication and session management,
resource-level authorization, durable transactional persistence, maker-checker
enforcement, append-only audit retention and integrity verification, secure KYC
document access, payment reconciliation, MT5 integration and durable
recipient-scoped notification delivery. None is connected in this demo.

### Client demonstration

Run the project with its explicit dashboard demo configuration and open
`/super-admin/dashboard`. Sign in with the documented Super Admin demo
identity. Use the sidebar to inspect a client, review a pending request,
open Financial Oversight, generate a report and inspect Activity Logs.
Use a separate browser context for destructive demo exercises. Standard
production builds reject demo authentication and retain static public content.
Do not use real client data or treat a simulated outcome as settlement.

### Verification and operating notes

Run `npm run lint`, `npm run typecheck`, `npm run build` and
`npm run test:home` before handover. The build validates bundled media.
For a local demo build set `VITE_DASHBOARD_DEMO=true` before running Vite.
The focused integrated browser check is
`node tests/super-admin-integration.mjs <base-url> <chrome|msedge|firefox|webkit>`.
It uses isolated browser contexts and the Playwright tools installed under
`.tools`. Set `CAPTURE_SCREENSHOTS=1` to capture local screenshots.
The WebKit accessibility scan encountered a browser closure and is excluded
from the final integrated scan. Chrome, Edge and Firefox scans completed.

The local route timing check measured roughly 0.96–1.06 seconds from
navigation to heading visibility on Chrome at 1440px against the local demo
preview, with reduced motion and external HTTPS requests blocked. This
includes test overhead and is not a production latency measurement. The
Super Admin build chunk is about 479 kB before compression and 114 kB gzipped.
The shell is lazy loaded. Browser-local audit and notification projections can
still read multiple histories on refresh; a production API should provide
indexed, authorized pagination and incremental updates.
