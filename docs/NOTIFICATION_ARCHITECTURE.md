# Notification architecture · Phase 4.1.11

## Scope and routes

The guarded Client Dashboard provides /client/notifications, /client/notifications/:id, /client/announcements and /client/announcements/:id. The header bell, dashboard preview and center share one client notification context and unread count. The bell displays up to five recent items and caps its visual badge at 99+. The accessible description retains the full count. The center uses server-shaped filtering and pagination.

## Source events and contracts

The typed asynchronous NotificationService in src/dashboard/notifications/model.ts extends the existing dashboard notification feed. The adapter preserves legacy IDs and reads the same account, KYC, financial, partner and promotion sources. Stored request histories provide stable event IDs and timestamps. Account requests are derived from persisted creation requests. The existing partner feed retains its existing scope. No domain operation runs when a notification is viewed or marked.

The service deduplicates by notification and source-event ID, filters and sorts deterministically in UTC, and validates ownership before read changes or destination resolution. Destination references are typed and mapped to a fixed internal route allowlist. The referenced domain service must confirm access. Messages are rendered as plain React text. A deleted or unavailable target has no action.

Read overrides are stored under foxnance.demo-notice-state.v1.<encoded owner>. Existing legacy read defaults and IDs are preserved. The old header held its changes in component memory only, so there was no persisted header state to migrate. No financial or domain repository is reset. Mark all applies to every currently visible notification for the client across all pages and filters. Announcements use the same notification ID and read override, so they count once. Archive is omitted to preserve a straightforward history and avoid hiding important records.

## Announcements

The shared synthetic catalog is separate from client read metadata. Visibility requires the client audience, public visibility, an eligible published or scheduled state, and publication and validity timestamps within the current UTC window. Draft, withdrawn, expired and other-audience entries remain inaccessible. The client UI has no publishing controls. The sample guides make no claims about actual operations, outages or maintenance.

## Persistence and synchronization

Mock writes use the existing Web Locks helper where supported. Same-tab events and browser storage events refresh the shared context across tabs. Existing source repositories remain authoritative. Browser storage is local to the origin and profile, may be unavailable or cleared, and is not a production security or concurrency boundary. Separate devices do not synchronize. The fallback without Web Locks cannot guarantee atomic concurrent writes.

## Financial and privacy boundaries

Read changes write notification metadata only. They cannot approve KYC, alter account balances, equity, margin, reservations, financial transactions, referrals, commissions or promotional benefits. Notifications contain minimal synthetic descriptions and stable references. Browser guards and storage are demonstration mechanisms. No passwords, identity documents, payment credentials or delivery tokens belong in notification content.

## Future delivery and roles

Replace the adapter with authenticated, tenant-scoped HTTP contracts. The backend must enforce recipient selection and authorization, immutable source-event IDs, idempotent writes, pagination, read state, retention and audit logs. Use a transactional outbox or equivalent for durable event delivery. Add real-time transport only when authorized and operationally supported.

Super Admin can later govern audiences, scheduling, publication approval and delivery monitoring. Admin can emit authorized review and support outcomes from authoritative domain transitions. Sales and Marketing require approved segmentation and consent, with transactional and security messages protected from marketing opt-outs. All roles should use shared contracts and audited server-side permissions. No privileged pages or publishing APIs are implemented here.

Email, SMS and push are unavailable. Future preferences must distinguish in-app transactional messages from optional marketing, record consent and channel delivery status, and support retries without repeating business operations. No external delivery or tracking is enabled in this phase.

## Phase 4.1.12 integration

The client workspace supplies support creation, status and reply events with stable source IDs. Promotional opt-out periods filter optional in-app events without deleting read history. Important financial and security notices remain enabled. See SUPPORT_ARCHITECTURE.md and CLIENT_PROFILE_SECURITY_ARCHITECTURE.md.

If workspace data cannot be read, financial and other authoritative notices stay visible. Notification Center indicates that workspace updates are temporarily unavailable. Promotional notices are omitted if consent preferences cannot be verified, and saved read markers are preserved.
