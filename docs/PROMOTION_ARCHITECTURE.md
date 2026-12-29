# Promotion architecture · Phase 4.1.10

## Scope and presentation

The Client Dashboard offers a campaign overview, campaign details, a confirmation dialog, My Bonuses and ownership-checked participation details. All campaigns, dates, conditions and benefits are illustrative. They require client and legal approval before use in a real brokerage. There are no monetary promotional benefits, cash credits, payout controls or MT5 calls.

Routes are /client/promotions, /client/promotions/:campaignId, /client/promotions/my-bonuses and /client/promotions/participation/:id. They reuse the guarded portal shell. The campaign library distinguishes campaign availability from client eligibility and participation status.

## Contracts and sources

- src/dashboard/promotions/model.ts defines typed asynchronous client operations, campaign and versioned terms, participation, benefit and history records.
- config.ts contains the synthetic catalog. Draft and hidden campaigns are excluded. Availability combines explicit state and UTC timestamps. Scheduled campaigns can become active within their configured window. Paused and expired campaigns cannot be joined.
- adapter.ts lazily connects the existing account, KYC and partner service contracts to the mock eligibility context. The current demo uses USD. Eligibility is rechecked at submission, and a request is never an award.
- service.ts validates ownership, terms versions, request identifiers, state transitions and record relationships. A repeated request identifier returns the existing result. A second request for the same campaign is rejected. The separate transition helpers model authorized future workflows and are not exposed through client controls.
- Notifications are derived from stable participation history identifiers and link to the owned detail route. No email, SMS or push is sent. Existing notification presentation remains in the portal shell.

## Lifecycle and storage

A confirmed request starts as requested and moves to pending review. The model supports accepted, active, completed, rejected, cancelled and expired with explicit transition rules. Benefit records start pending and have separate approved, awarded, expired and revoked states. A synthetic award is non-monetary and requires an authorized future adapter. No client action approves or awards a benefit.

The isolated version 1 key is foxnance.demo-promotions.v1.<encoded owner>. The initial archive is a synthetic read-only seed. Records are validated on read and written only after a confirmed action. Other versioned repositories are untouched and need no migration. Web Locks are used where supported. Browser fallback locking, localStorage and frontend guards are demonstration conveniences and provide no production security or financial guarantees. Different origins and browser profiles do not share records.

## Financial isolation

Promotion operations never call account balance mutations, financial movement posting, reservation, deposit, withdrawal, transfer or partner commission operations. Recognition is a separate non-cash record. No bonus wallet or withdrawable amount exists. Existing reporting and financial ledgers remain authoritative within their own demo services.

## Future backend and roles

Replace the adapter with authenticated, tenant-scoped HTTP operations. Enforce server-side role and ownership checks, publication visibility, approved terms and eligibility. Use transactional idempotency keys, uniqueness constraints, concurrency control, immutable acceptance and audit records. Validate all timestamps and currency on the server. Monitor fraud, privacy, jurisdiction restrictions and budget limits.

Super Admin can later manage authorized policy, publication, budgets and audit oversight through shared contracts. Admin may review requests, record reasons and resolve disputes within assigned permissions. Sales and Marketing may draft and schedule campaigns, manage approved artwork and inspect permitted aggregate analytics. Keep promotion attribution separate from the existing IB referral campaigns. No privileged UI or permissions are implemented here.

Real benefits require separately approved accounting, cash versus credit definitions, margin and withdrawal treatment, expiration and revocation rules, settlement and reconciliation, and authorized MT5 integration. No production policies or regulatory claims are inferred. Client and compliance approval remain necessary.

## Local verification

Run node tests/promotions-service.mjs. With a demo-enabled local production preview, run node tests/promotions-workflow.mjs http://127.0.0.1:4270 chrome and repeat with msedge, firefox and webkit. The standard build disables demo authentication. Screenshots are kept under the ignored .tools/qa/promotions directory. See CLIENT_DASHBOARD.md and PROGRESS.md for the milestone status and verification limitations.

Participation notices share the client [notification architecture](NOTIFICATION_ARCHITECTURE.md). Reading a notice cannot grant or change a promotional benefit.
