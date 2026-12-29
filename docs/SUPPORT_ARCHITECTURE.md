# Client support architecture

Phase 4.1.12A/B extends PortalServices.workspace with typed asynchronous support operations. The client UI uses the service boundary for category-filtered ticket lists, owned details, creation, replies, read markers and notification events. Public FAQ content is reused from src/data/company.ts with stable category mappings in knowledge.ts. Public Help Centre and Contact Us remain available.

## Lifecycle and ownership

Tickets have a stable synthetic reference, client owner, category, optional owned domain reference, message history and status history. Creation and replies use UUID idempotency keys. Clients can reply to open, pending, in-progress, awaiting-client and resolved tickets. A reply to awaiting-client or resolved returns the ticket to pending review. Closed tickets cannot receive replies. This is a provisional demonstration policy.

Related accounts, KYC, transactions, commissions and promotion participation are obtained from their existing services and validated at creation. They are never changed by support actions. Client messages are rendered as text. The client contract cannot assign agents, set administrative outcomes, access internal notes or edit historical messages.

The isolated createSyntheticSupportReviewer boundary is available for authorized synthetic test scenarios. It validates an injected reviewer authorization function and allowed transitions. It is not exposed in client routes or a real administrative permission system. Future Admin and Super Admin implementations should use a shared server-owned ticket service with separate client-visible messages and restricted internal notes, assignment, escalation and audit records. Sales access requires explicit authorization.

## Persistence and notifications

Version 1 workspace records are isolated by demo owner under foxnance.demo-client-workspace.v1. The existing mock storage lock and storage events support same-origin browser synchronization. No existing financial or KYC repository is migrated or reset. Browser storage is editable and is not a security boundary. The fallback without Web Locks cannot guarantee atomic concurrent writes. Separate devices do not synchronize.

Support creation, status changes and synthetic support replies supply stable source event IDs to the existing notification service. Notification read state remains in its existing repository. There is no external delivery or live support connection.

## Production requirements

Replace the mock service with authenticated, tenant-scoped endpoints. Enforce ownership and role authorization server-side, validate input, rate-limit requests, apply CSRF protections where applicable, use idempotent writes and immutable audits, and define retention and privacy policies. Keep administrative notes private. Secure future attachments with authorized object storage, file type and size validation, malware scanning and retention controls. This phase does not accept files or deliver real support messages.
