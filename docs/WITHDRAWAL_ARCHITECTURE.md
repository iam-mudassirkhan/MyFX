# Phase 4.1.6 Withdrawal architecture

## Workflow

Funds → Withdraw, dashboard Quick Actions, active live account menus and Account Details all open `/client/funds/withdraw`. An account ID in the URL only preselects an account owned by the current demo profile. The method list and details layout follow the client reference, with a separate amount summary and a stacked mobile layout.

The client selects a supported account, a method and a predefined destination. Review shows fees, debit, net payout and remaining withdrawable funds before acknowledgement and submission. The detail page shows the reference, timestamp, status history and cancellation where allowed. Sign-in and existing client permissions apply to both page types. The normal preview uses the existing KYC state. Tests inject a synthetic approved profile without adding any client approval controls.

Bank Transfer uses explicitly configured zero fees for the USD simulation only. E-Wallet and Digital Asset Payout display sample destinations and block review until a fee policy is configured. Sample limits run from $1 to $10,000. The fee policy supports adding fees to the account debit or deducting them from the payout. A quote with unknown fees cannot become a reservation. All stored amounts are integer USD minor units. No exchange rate or provider is assumed.

## Eligibility and availability

The simulation requires ownership, an active live account and eligible KYC. It requires an explicit clear position snapshot. Open or unknown positions, nonzero used margin and invalid funds snapshots all block withdrawals. The default Fox Start fixture has no open positions and the Fox Prime fixture has open positions. This is a conservative sample rule, never a statement of the brokerage's policy. With zero used margin, available funds start at the lesser of settled balance and equity. Active reservations are then subtracted, with a minimum of zero. Unrealized gains cannot raise the ceiling. Floating P&L and free margin are separate calculations.

The maximum button applies the selected method's minimum, maximum and fee treatment. The service checks ownership, KYC, available funds, destination, currency, input precision, limits and fees again when it reserves the debit. A pending reservation lowers withdrawable funds. It does not change settled balance, equity or floating P&L.

## Shared repository and lifecycle

`MockFinancialRepository` writes deposits, withdrawals and signed movements together under the same owner key. Older version 1 records without a withdrawal collection are read with an empty collection and retain deposits and credits on the next write. Account, KYC and other storage keys are unchanged. The financial change event refreshes dashboard totals, notifications, recent transactions, trading accounts and account details.

A withdrawal's immutable debit and lifecycle produce one reservation keyed by the withdrawal reference. Pending review, additional information, approved, processing and reconciliation retain the hold. Rejection, eligible client cancellation or definitive payout failure release the hold. A confirmed payout consumes the hold and records one negative movement in the same write. Settlement changes balance and equity by the same amount, preserving floating P&L. A payout reference is tied to one simulated attempt. An uncertain result holds the funds and cannot start a second attempt. Terminal states reject new transitions.

The client service has no approval or payout operation. Separate mock review and payout interfaces require different permissions and disallow the requester as reviewer or executor. The review boundary supports a queue and reasons in history. It has no final approval threshold or role assignment policy. Client cancellation is allowed before approval. Repeat confirmation uses the same request key and validates the original account, method, destination and amount. Repeat terminal events are idempotent. The UI keeps the review key in the current browser session.

Web Locks serialize read, validation and writes for the same owner across supporting tabs. Without Web Locks, the synchronous fallback only serializes the operation in one tab. A storage failure returns an error before any confirmation or change event. A failed request creates no reservation, and a failed cancellation or payout leaves the existing hold in place. Retrying uses the original request or attempt reference. Browser storage is editable and provides no production security or transaction guarantee. Internal transfers reuse the reservation projection and shared signed balance movements. See [Transfer and history architecture](TRANSFER_HISTORY_ARCHITECTURE.md).

## Production integration requirements

A backend must own authentication, account ownership, beneficiary management, available funds, KYC, compliance and transaction authentication. It must coordinate MT5 positions, margin, balance and currency data with durable reservations and a ledger. Provide transactional settlement, server idempotency, scoped review queues, audit history, explicit escalation and separately authorized Admin and Super Admin review. The approval policy remains a client decision.

The payout adapter must persist provider attempts and references, send idempotent requests, verify signed callbacks, deduplicate outcomes, and reconcile unknown results before any funds are released. Only confirmed outcomes may settle or release a reservation. Define currency handling, fees, provider capabilities, MT5 restrictions and correction events before allowing real operations.

The frontend uses FoxMatic Financial Services Limited. Independent legal verification remains a client responsibility.

Client withdrawal notices use the shared [notification architecture](NOTIFICATION_ARCHITECTURE.md). Read-state changes never settle or release a reservation.
