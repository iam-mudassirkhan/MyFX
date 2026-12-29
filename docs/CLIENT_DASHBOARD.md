# Phase 4.1 | Client dashboard

The implemented scope covers the portal foundation, Client Dashboard overview, My Trading Accounts, account details, simulated live and demo account creation, and simulated KYC verification. The public site still opens its existing Sign In and Sign Up dialogs. In demo mode, successful sign-in opens the appropriate portal landing page. The shared sidebar and header stay mounted during inner portal navigation.

## Preview

- Development uses the normal Vite command and defaults to demo access. The review server uses port 5175.
- Standard production builds disable demo sign-in. A local production demo can be built in a separate ignored directory.

    $env:VITE_DASHBOARD_DEMO = 'true'
    node node_modules/vite/bin/vite.js build --outDir .tools/kyc-final-preview
    node node_modules/vite/bin/vite.js preview --outDir .tools/kyc-final-preview --host 127.0.0.1 --port 4185

Use /sign-in on either server. Remove the shell flag before building a standard release. A configured real login endpoint retains priority in the existing login form.

| Role | Demo email | Landing route |
| --- | --- | --- |
| Client | client@foxnance.com | /client/dashboard |
| Super Admin | superadmin@foxnance.com | /super-admin/dashboard |
| Admin | admin@foxnance.com | /admin/dashboard |
| Sales Agent | sales@foxnance.com | /sales/dashboard |

All demo accounts use the fictional password **123456**. The UI keeps a versioned demo role marker in sessionStorage across refreshes in the same tab. Storage restrictions fall back to memory. The role marker is not a server session or authorization credential. Demo sign-in sends no credential request. It is intended for local or explicitly configured demo previews.

For a hosted client review, create a separate **protected Vercel Preview** deployment from a non-production branch.

1. In the Vercel project settings, set `VITE_DASHBOARD_DEMO=true` for **Preview** only. Leave `VITE_LOGIN_PATH` unset in that preview.
2. Enable Deployment Protection and redeploy the preview after changing the environment variables. Share a protected access link with the client.
3. Open `/sign-in` on that preview and use the fictional credentials in the table. The Client role opens the Client Dashboard. Other roles open their own landing routes. Super Admin work is documented separately.

The build checks the Vercel deployment environment. Hosted production rejects demo login even if the demo flag is set. A hosted build with an unknown environment also rejects it. If the preview environment is not detected, check Vercel's system environment variable exposure and redeploy. Local development still enables the demo by default. Local production previews require the explicit demo flag.

The demo flag enables all four fictional roles. Their credentials and browser session markers provide no real authorization. Never use demo mode with real client data. A production dashboard requires server-side authentication, authorization and a backend session.

See [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables) and [shareable links](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/sharable-links).
## Architecture

- App.tsx loads the portal as a separate route chunk and reuses the public LoginDialog and its API adapter. Portal.tsx restores the session and applies the role boundary. routes.ts owns role paths and permissions.ts owns the client overview permission lookup.
- PortalShell.tsx and navigation.ts supply the role-aware shell, responsive native drawer, navigation and header controls. ClientOverview.tsx and PerformancePanel.tsx render the dashboard, reusing GlassPanel, SiteLink, Modal and the Foxnance design tokens. Icons are bundled Lucide vectors and the banner illustration is inline SVG.
- domain.ts defines service contracts and models. usePortalResource.ts owns cancellable reads, pending and error states, and retries. demoServices.ts supplies the current fictional data. Small paged responses reserve a cursor for future modules. Monetary amounts use integer USD minor units. Financial totals include only the sample live accounts. Timestamps are ISO UTC.
- My Accounts and View All Accounts open /client/trading-accounts. Account references and action menus link to /client/trading-accounts/:accountId. Platform information uses the nested /platform route. The previous /client/accounts route remains available. Live and demo summaries are separate, with local search, status filtering and sorting over the returned account list.
- Open Live and Demo Account, KYC, funds, IB, reports, promotions and notifications use shared client service contracts. Funds links carry an accountId query parameter. The header, overview and notification center share persisted mock read state. Support and settings remain planned. The language menu exposes English, the supported language. Other portal roles retain their own route guards.
- Account detail, category summary and illustrative performance reads extend the shared TradingAccountService. The mock service checks ownership on every account read and returns null for unknown or foreign account IDs. Only active live accounts show money actions. Account number copying uses the browser clipboard and reports failure accessibly.

## Phase 4.1.3 account creation

The sidebar, dashboard Open Account action, sidebar promotion and account list link to /client/trading-accounts/open-live and /client/trading-accounts/open-demo. The previous /client/accounts/open-live and /client/accounts/open-demo paths remain supported. Choose a type and configuration, review the request, then confirm. Back and Forward move between configuration and review. Reloading a review starts a fresh configuration. Successful requests link to the account list and details.

The lazy-loaded creation page uses the existing glass panels, tilt behavior and shared public account artwork and definitions. Native radio controls provide keyboard selection. The service contract separates configuration options, eligibility, validation, submission, request status and trading accounts. Submission uses an idempotency key and a UI lock. The mock repository serializes writes with Web Locks when available and checks repeated keys against the original configuration.

The local demo defaults to verification required until the simulated verification status changes. Eligible, verification required, verification pending and restricted states are supported by the mock contract. Restricted live requests are blocked. Other live requests remain pending with zero balance and equity. No deposit is credited and no MT5 account is provisioned. Demo accounts use virtual funds only. The provisional USD balances of 1,000, 10,000 and 50,000 and leverage preferences of 1:100, 1:200 and 1:500 require client review. MT5 is a requested platform for simulation only. WebTrader remains planned.

Synthetic requests are stored per mock client under the versioned foxnance.demo-accounts.v1. prefix in localStorage. A request is confirmed after storage accepts the write. If storage fails, the form retains the request key and selections for retry. Same-origin storage events refresh account views in other tabs. No passwords, credentials or real financial information are stored. Storage, mock roles and frontend guards provide demonstration behavior only. Production requires server-side authorization, validated eligibility and account configuration, durable idempotency, asynchronous approval and MT5 provisioning, status polling and audited financial records. Real funding and KYC remain future phases.

Run the focused checks with:

    node tests/account-creation-service.mjs
    node tests/account-creation.mjs http://127.0.0.1:4180 chrome msedge firefox webkit

The service test requires a Node version supporting TypeScript stripping and module hooks. Browser captures are written to the ignored .tools/qa/account-creation directory. Standard production builds keep demo authentication disabled.

## Phase 4.1.4 verification

The client sidebar, dashboard quick action, account eligibility guidance and verification notifications lead to /client/kyc-verification. The /client/kyc alias remains supported. The overview shows status, progress, requirements and submission history. The four steps cover fictional personal information, identity samples, address samples and review. Users can save, resume, correct and resubmit. No file input or real personal information is accepted.

The typed VerificationService separates requirements, current records, draft saving, submission and account eligibility. VerificationReviewService and SecureVerificationUploadService are future server boundaries only. No client review or upload endpoint is implemented. A submitted request receives a UUID-based demo identifier and UTC timestamp and remains pending review. The mock transition model permits pending review to approved, rejected or additional information. Rejected and additional-information requests can return to progress and be resubmitted. Restricted is a terminal demo scenario. Approval requires a separate authorized reviewer boundary and never activates or funds an account.

The versioned foxnance.demo-kyc.v1. storage prefix is isolated by mock client identity and leaves the existing account repository intact. Only predefined profile IDs, sample categories, sample IDs and request metadata are written. Storage events and local notifications refresh relevant views. Web Locks serialize writes where available. Draft saves and submissions return a retryable error if storage is unavailable. The sample profile, document categories, required sides and status rules are provisional UI assumptions for client review. Storage and history are neither a security boundary nor a tamper-proof audit log.

Verification status determines the simulated live account eligibility guidance. Pending requests stay pending and unfunded even after simulated KYC approval. Demo accounts retain separate virtual balances. The client cannot approve its own request. Future reviewer queues and decisions require independently authenticated and authorized compliance reviewers, restricted document access, durable audit records and notifications. Real uploads require private storage, encryption in transit and at rest, file type and content validation, malware scanning, and agreed retention and deletion policies. Jurisdiction-specific requirements and eligibility rules need client and legal approval. The legal entity-name assertion remained outstanding at this stage.

Run the focused checks with the existing local demo preview.

    node tests/kyc-service.mjs
    node tests/kyc-workflow.mjs http://127.0.0.1:4185 chrome msedge firefox webkit

Browser screenshots remain in the ignored .tools/qa/kyc directory. Standard production builds disable demo authentication.

## Phase 4.1.5 deposits

The Funds menu, dashboard quick action, account menus and account details open /client/funds/deposit. An account identifier is a preselection hint and is checked against the current client's accounts. The flow selects an eligible account and simulated payment category, validates a USD amount, reviews the separate financial values and submits a pending request. The detail page provides a reference, timestamp, status, copy action and navigation. Browser Back and Forward move between the form and review.

The provisional policy in mockDeposits.ts requires an active live account and approved KYC. Pending provisioning, restricted, unverified and demo accounts cannot receive deposits. The normal demo starts with KYC required. The focused tests use an isolated synthetic approved-KYC fixture; there is no client approval control. Bank transfer, card, e-wallet and digital asset are demonstration categories only. Limits and quick amounts in depositConfig.ts are provisional. Fees, total payable and expected credit are unconfigured in the default scenario. No exchange rates, provider credentials or processing times are assumed.

financialDomain.ts defines the typed deposit service, request, payment method, review, attempt, status history and balance movement models. The mock service validates ownership, eligibility, currency and amount before submitting. Decimal inputs are parsed into integer USD minor units with overflow checks. The isolated fee test configures explicit synthetic fees to verify the requested amount, payable amount and credited amount independently.

Requests start pending. The shared lifecycle permits processing or terminal outcomes and rejects changes to terminal states. Only the separate simulated reviewer boundary can complete a request, and only when the credit amount is known. No reviewer controls are exposed in the client UI. A completed request and its single balance movement are written together. Account reads derive balance and equity from movements, preserving used margin and floating P&L. Pending and unsuccessful requests do not change balances. Dashboard transactions, account details, summaries and notifications read the shared records.

Synthetic financial records use the separate versioned foxnance.demo-financial.v1. key per mock client. Existing account and KYC keys are preserved without migration or reset. A per-request idempotency key survives review refreshes in sessionStorage, and repeated submissions and completion events reuse the original record. Web Locks serialize writes where available. The repository persists the complete financial record before acknowledging the mutation or publishing a change event. An unavailable read or failed write returns a retryable error. The open deposit receipt reacts to committed changes in the same tab and other same-origin tabs. Browsers without Web Locks cannot guarantee cross-tab serialization. Browser storage and client-side roles are editable and provide no production security or financial guarantees.

Withdrawal uses the same financial repository and movement model. Future transfer and transaction history modules can reuse these concepts. Production requires server-owned accounts and eligibility, authenticated review permissions, durable idempotency, an authoritative ledger and reconciliation. A payment integration needs server-created checkout sessions, signed and replay-protected webhooks, provider references, confirmed fees and currencies, failure and timeout handling, audited review and MT5 synchronization. No provider SDK, real payment credentials or live funding is connected. The legal entity-name assertion remained outstanding at this stage.

Run the local demo preview with:

    $env:VITE_DASHBOARD_DEMO = 'true'
    node node_modules/vite/bin/vite.js build --outDir .tools/deposit-preview
    node node_modules/vite/bin/vite.js preview --outDir .tools/deposit-preview --host 127.0.0.1 --port 4186 --bypass-lock

Focused checks use node tests/deposit-service.mjs and node tests/deposit-workflow.mjs http://127.0.0.1:4186 chrome msedge firefox webkit. Browser captures are ignored under .tools/qa/deposits. Standard production builds disable demo authentication.

## Phase 4.1.6 withdrawals

The authenticated withdrawal flow follows the approved client methods and details layout. It uses shared Foxnance glass surfaces, red accents and the financial summary component. The sidebar, dashboard actions and trading account entry points all reach the same workflow. The demo validates eligible accounts, displays withdrawable and held funds separately, and stores the request for review. Account pages, dashboard transactions and notifications link back to the request.

Read [Withdrawal architecture](WITHDRAWAL_ARCHITECTURE.md) for the sample eligibility policy, status transitions, signed balance movements, persistence compatibility, testing boundaries and production integration requirements.

Local verification uses the development server at http://127.0.0.1:5176/client/funds/withdraw or a demo-enabled build served at http://127.0.0.1:4188/client/funds/withdraw. Build the demo with `VITE_DASHBOARD_DEMO=true` and serve the separate output directory. See the Preview section above for hosted review access. The standard production build disables demo sign-in.

Run `node tests/withdrawal-service.mjs` for the financial checks and `node tests/withdrawal-workflow.mjs http://127.0.0.1:4188 chrome msedge firefox webkit` for browser coverage.

## Phase 4.1.7 internal transfer and transaction history

See [Internal transfer and transaction history](TRANSFER_HISTORY_ARCHITECTURE.md) for settlement, eligibility, queries and persistence. See [Partner architecture](PARTNER_ARCHITECTURE.md) for the independent partner records and the handoff to administrative teams.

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
- 4.1.4 — KYC Verification — Completed for local review.
- 4.1.5 — Deposit Funds — Completed for local review.
- 4.1.6 — Withdraw Funds and fund reservations — Completed for local review.
- 4.1.7 — Internal Transfer and Transaction History — Completed for local review.
- 4.1.8A — IB Dashboard Overview — Completed for local review.
- 4.1.8B — Referral Links and Referred Clients — Completed for local review.
- 4.1.8C — Commission History — Completed for local review.
- 4.1.8D — Sub-Affiliates — Completed for local review.
- 4.1.9A — Reports Overview — Completed for local review.
- 4.1.9B — Account and Financial Statements — Completed for local review.
- 4.1.9C — Trading and IB Reports — Completed for local review.
- 4.1.9D — PDF and CSV Export — Completed for local review.
- 4.1.10A — Promotions Overview — Completed for local review.
- 4.1.10B — Promotion Details and Participation — Completed for local review.
- 4.1.10C — My Bonuses and Promotional History — Completed for local review.
- 4.1.10D — Shared Promotion Architecture — Completed for local review. See [promotion architecture](PROMOTION_ARCHITECTURE.md).
- 4.1.11A — Notification Center — Completed for local review.
- 4.1.11B — Header Notification Panel — Completed for local review.
- 4.1.11C — Announcements — Completed for local review.
- 4.1.11D — Shared Notification Architecture — Completed for local review. See [notification architecture](NOTIFICATION_ARCHITECTURE.md).
- 4.1.12A–E — Support Center, Support Tickets, My Profile, Security Settings and Preferences — Completed for local review. See [support architecture](SUPPORT_ARCHITECTURE.md) and [profile and security architecture](CLIENT_PROFILE_SECURITY_ARCHITECTURE.md).
- 4.1.13A–G — Client Dashboard audit, remediation and final frontend verification — Complete for the clean local synthetic candidate. Client acceptance and hosted verification remain pending. See [client delivery](CLIENT_DELIVERY.md).
