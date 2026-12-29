# Client partner workspace · Phase 4.1.8

The Client role opens the lazy partner view through IB Dashboard in Quick Actions or IB / Partner in the sidebar. All routes below are relative to `/client/partner/`.

| Route | Scope |
| --- | --- |
| dashboard | Partner identity, earned amounts, approval trend, referral funnel and recent activity |
| referral-links | Copy the referral code, copy or share example URLs and create campaign links |
| referred-clients | Masked direct referrals and their campaign and activity indicators |
| commission-history and commission-history/:id | Current status buckets and individual event timelines |
| sub-affiliates and sub-affiliates/:id | Direct network counts and ownership-scoped partner details |

## Service and storage

`PortalServices.partner` implements `PartnerService` from `src/dashboard/partner/model.ts`. The interface exposes abortable read(owner, signal), apply(owner) and campaign(owner, name). Read returns a detached snapshot. The client cannot approve enrollment, alter attribution, approve earnings or initiate payouts. Unauthorized references resolve against the owned snapshot only. Keep the same boundaries when replacing the demo adapter with HTTP. Derive ownership and permissions from a server session and paginate and filter large datasets on the server.

The active demo profile has 18 masked referrals, 42 commissions and eight direct partners. Non-enrolled users can submit a simulated application once and move to Pending. Pending, restricted, rejected and suspended profiles receive no directories. The status scenarios are test fixtures. There is no user-controlled privilege switch.

The v1 key is `foxnance.demo-partner.v1.<owner>.<partner>`. Deterministic fixtures regenerate on read. Only application time and new campaigns plus owner and partner identifiers persist. No existing ledger, account, KYC or user key needs a migration. Browser storage read and write failures surface a retry state. An explicitly absent storage port can be used for isolated in-memory tests. Invalid records surface a retry state. The shared mock lock serializes supported browser writes. Partner change and storage events refresh the portal. The latest two partner activity items feed the existing notification list. This is browser simulation without server delivery or durable access controls.

## Measurement rules

Direct referrals link a masked client reference to a partner, campaign and registration time. Verified, funded and active are sample flags. Conversion uses funded registrations divided by all direct registrations. Direct affiliates have one parent and separate network counts. The fixture rejects self-parenting and foreign parents. No deeper tiers, affiliate fees, invitation dispatch or network commission allocation are assumed.

Commission records use unique IDs and source events, UTC timestamps and positive safe integer USD cents. Pending can become Approved or Rejected. Approved can become Paid. Rejected and Paid are terminal in this scenario. Reversals are unsupported and rejected. Earned equals approved unpaid plus paid. Pending and rejected entries are excluded. The chart counts each approval once by UTC approval date through 28 December 2026. Payment never creates a second earning. A zero day means no sample approvals. The shared chart uses a zero baseline here and retains its equity scale elsewhere.

The 365-day sample reconciles to $1,793.25 earned ($697.50 approved unpaid and $1,095.75 paid), with $321.25 pending and $358.00 rejected. The partner service has no ledger dependency. Payment status is historical sample data. No amount is available for withdrawal, transfer or trading.

## Backend handoff

- Referral URLs use example.invalid and cannot register clients. Public signup is unchanged. Validate codes, campaign validity, consent, attribution windows, duplicate conversions, self-referrals, reassignment and fraud server-side. Record the responsible actor, source and time. Keep campaign names free of personal information.
- MT5 ingestion needs authenticated source events, deduplication, approved rate versions, currency and rounding rules, reconciliation and audited compensating entries for corrections. Preserve the independent commission ledger and use a separately authorized settlement process. No production rate, hierarchy, payout schedule or eligibility policy is configured.
- Super Admin should reuse the IDs, stages and event history for policy configuration, scoped access, approval controls and audit. Admin needs assigned enrollment and attribution review with recorded decisions. Sales and Marketing should consume permission-filtered campaign aggregates without financial controls, KYC files or unmasked identities. No privileged pages changed.
- Validate future invitation expiry, parent ownership, cycles and depth in a server transaction before accepting a relationship. Require an explicit approval decision. Browser storage, demo roles and frontend route checks provide no production authorization.

Run `node tests/partner-service.mjs` and `node tests/partner-workflow.mjs http://127.0.0.1:4258 chrome` against a local demo build. The workflow also accepts msedge, firefox and webkit. Chrome writes review screenshots under .tools/qa/partner.

The client notification feed uses the existing partner activity and validated destinations. See [notification architecture](NOTIFICATION_ARCHITECTURE.md) for future role and delivery boundaries.
