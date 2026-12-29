# Reports and Statements

Phase 4.1.9 adds a read-only client reporting workspace at `/client/reports`. The report type routes cover account statements, transactions, deposits, withdrawals, transfers, illustrative performance, IB commissions, referrals and direct sub-affiliates. Account Details and partner and transaction pages link to the relevant reports.

## Contracts and sources

`PortalServices.reports` implements the asynchronous `ReportService.generate(owner, query, signal)` contract in `src/dashboard/reports/model.ts`. The adapter in `service.ts` retrieves owned accounts, paginated unified transaction history, withdrawal eligibility snapshots, account performance and the shared partner snapshot. It never writes financial records. No separate report database exists. The report result includes scope, UTC period, generation time, completeness notice, summary, columns and all filtered rows. Preview pagination affects display only. PDF and CSV consume that same in-memory result. Editing filters disables downloads until a new preview is generated.

The client chooses a live account or all live accounts. Individual demo accounts are available for statements and illustrative performance. Partner reports require an active owned partner profile. The demo uses USD integer cents and does not convert currencies. Dates are inclusive UTC calendar days with an exclusive midnight boundary on the following day. Last 3 Months includes the current calendar month. The initial custom range covers the existing 2025–2026 sample data and can be changed.

## Financial completeness

Only completed activity contributes to deposits, withdrawals and transfer volume. Net external funding uses requested principal, excluding on-top fees, and shows known fees separately. Financial activity is filtered by request creation date and displays the current status. A transfer is counted once across the client and is an incoming or outgoing movement for an individual account. Pending requests and current reserved funds are shown separately. Historical fees and destinations can be missing. The current balance is never used to infer historical opening or closing balances. The reconciliation helper requires an explicitly complete ledger and an opening balance. The current data does not meet those conditions, so statements show unavailable balances and partial activity.

Performance uses the existing illustrative equity series. MT5 trade history, realized profit, volume and historical margin are unavailable. Commission reports select records by recorded date and display current status. Earned is approved plus paid, counted once. Paid status does not establish a payout in the selected period. Referral data is masked. Network counts are current snapshots for partners enrolled in the period.

## Exports

The export module is lazy-loaded on demand. CSV uses UTF-8 BOM, quoted fields, escaped quotes, stable columns, signed decimal amounts and formula protection. Metadata and the full summary accompany each row. Empty reports retain metadata. PDF uses the existing Foxnance logo, selectable Helvetica text, light pages, red rules, repeated field headers and page numbers. Both identify the data as simulated. The local PDF writer uses ASCII text and replaces unsupported characters. Current export limits and browser memory constrain large reports. No new package is required.

The client reference shows a Reports entry in the dashboard overview. It does not specify a dedicated report configuration screen. The report workspace extends the existing Foxnance portal glass panels and typography.

## Production handoff

Server authorization must enforce role, client and partner ownership, allowed report scopes, field visibility and export permissions. Keep credentials, identity documents, full payment details and private positions out of exports. Implement a complete audited ledger with historical balance snapshots, MT5 trades, adjustments, fees, swaps, equity and margin before issuing reconciled statements. Define authoritative currency, reporting timezone, commission settlement and correction policies with the client.

For large reports use server-side filters, pagination and asynchronous jobs with secure downloads, retention and audit logs. Super Admin, Admin and Sales can reuse the query and snapshot concepts with separately authorized scopes and redacted fields. No privileged report routes or production APIs are provided here. Frontend role checks and local storage are demonstration controls only.

## Local verification

Run `node tests/reports-service.mjs` for financial, ownership and export unit checks. With a local demo-enabled preview running, run `node tests/reports-workflow.mjs http://127.0.0.1:4265 chrome` and repeat with `msedge`, `firefox` or `webkit`. Browser tests use the local `.tools` Playwright installation. They save screenshots and sample exports under `.tools/qa/reports`, which is excluded from Git.
