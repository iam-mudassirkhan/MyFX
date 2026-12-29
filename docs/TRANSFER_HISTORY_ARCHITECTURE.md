# Internal transfer and transaction history

## Workflow

Open Funds > Internal Transfer or use the dashboard and account actions. Select an eligible live source and a different owned live destination, enter an amount, review the debit and credit, and acknowledge the simulation before confirming. The detail page links to both accounts and the unified history. A request key survives review refresh through browser history state. Repeated confirmation returns the same request.

The demo uses USD, a provisional $1–$10,000 range and an explicitly configured zero fee. These are sample settings in transferConfig.ts. No conversion, third-party transfers or demo-account transfers are supported. Source eligibility requires approved KYC, active live status, a clear position snapshot, zero used margin and available funds. An active owned destination may receive a credit even with open positions. Unknown source positions block transfers. The default synthetic Fox Start has a clear snapshot; Fox Prime has open positions. New accounts without a snapshot cannot send funds. KYC is never auto-approved. Browser tests use an isolated approved-KYC fixture.

## Funds and settlement

The shared withdrawal calculation uses the lesser of settled balance and equity, less held withdrawal and transfer reservations, with a zero floor. Unrealized gains do not increase the ceiling. Used margin, free margin and floating P&L remain separate. A pending, processing or uncertain transfer holds its source debit; a definitive failure, rejection or cancellation releases the hold. The default simulated processor completes immediately. No real funds move.

The shared version 1 financial record stores the transfer and its two linked signed movements in one write. A configured fee is recorded as a separate linked movement to a synthetic fee account. Source debit equals destination credit plus the fee. A completed transfer is one logical transaction. The service revalidates ownership, eligibility and funds inside the same owner lock. Replays and repeated settlement do not add movements. The separate authorized simulation boundary supports pending, processing and reconciliation; it is not exposed to the client UI.

Older records without transfers are read with an empty collection. Existing deposits, withdrawals, reservations and movements remain intact. Historical fixture transactions are displayed as recorded and are never replayed. The legacy transfer lacks a destination, which is shown as unrecorded. Web Locks coordinate supported browser tabs. Without them, cross-tab serialization is not guaranteed. Storage faults abort the ledger change and retain the request reference for retry. Browser data and client permissions are editable demonstration mechanisms.

## Unified history

The asynchronous history contract supports owner-scoped detail, search, type, status, account and UTC date filters, sorting and cursor-based pages. The demo uses offsets as cursors; a server should provide opaque cursors. Summaries cover the selected account and date range in USD and include only completed amounts. Pending counts include unresolved states. Internal transfers are counted once and are excluded from external funding. Account-specific views show the same logical reference.

Deposit and withdrawal details retain their existing actions, including eligible withdrawal cancellation. Account details, recent activity and notifications use shared records. The Reports module can reuse the query contract in a later phase. No export or statement engine is implemented.

## Production requirements

A server must authenticate users and authorize every account and transaction access. It must validate KYC, ownership, currency, fees and limits against authoritative policy and fresh MT5 balances, positions and margin. Use a durable double-entry ledger, transactional reservations, idempotency keys, concurrency controls, audited state changes and server-side pagination. MT5 debit and credit operations may fail independently. Use durable processing records, reconciliation and authorized compensating operations before declaring success or releasing holds. Define confirmed fee accounting, retry policies and reporting interfaces with the client. No real MT5 or payment integration is connected.

The FoxMatic/MaziMatic legal entity mismatch remains pending client confirmation.
