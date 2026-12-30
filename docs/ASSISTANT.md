# Foxnance Assistant · Phase 4.S.1

## Scope and ownership

App mounts one AssistantLauncher next to the path-keyed marketing Site. This keeps chat state across public navigation while allowing the existing pages to reset their own state. Portal routes, sign-in, course exercises, lessons and unknown routes are excluded. Native dialogs hide the launcher on authentication, navigation drawers and other overlays. The support dialog uses the visual viewport and safe area on small screens. Only the launcher loads initially. The launcher and chat header use a new transparent 256 px WebP Fox with a headset. No existing media or dependencies changed. Greeting.tsx shows a dismissible introduction 650 ms after each full page load in a visible tab, then repeats once after a short pause. Opening the chat or dismissing the greeting stops the sequence for this mount. Early scrolling and previous session flags do not suppress it. A background tab waits until it becomes visible. Reduced motion removes the transitions and second appearance.

The implementation is under src/assistant. AssistantLauncher.tsx and launcher.css own placement and the lazy boundary. Assistant.tsx and assistant.css own the window, expiry and views. Conversation.tsx renders the log, links, suggestions and composer. AgentPanel.tsx owns the local handoff. session.ts names the storage key and clears it on demo authentication transitions. service.ts owns one conversation. contracts.ts describes the event and the future staff interface. There is no financial or ticket repository dependency. Only the existing support category vocabulary and the demo session identity are shared.

## Knowledge maintenance

knowledge.ts has 48 stable question IDs. Use the existing entry helper with a category, question, alternative phrases and keywords separated by vertical bars, a preview-safe answer, page keys and related IDs. The page map uses the public router and Academy quiz path. Use SiteLink for actions. Keep commercial values in tradingAccounts.ts and conditions in tradingConditions.ts. Public help, partnerships, platforms, individual market examples, Academy, tools, account creation, verification and dashboard labels provide the rest of the guidance. Verify changes against the actual page, especially where illustrative homepage snapshots and individual instrument pages differ. Recheck questions and aliases with tests/assistant-service.mjs. Change the storage version for incompatible ID changes.

match.ts normalizes punctuation and case. Direct human requests and safety responses take precedence. Exact questions outrank weighted word matches. One edit or adjacent transposition can match a longer token. Equal scores offer clarification, and no match offers support topics, Help Centre and the agent action. This is an English FAQ matcher. Replies are immediate, with no simulated agent typing or fake unread count. It cannot make individual recommendations or retrieve customer data.

Do not publish estimated fees, spreads, swaps, payment methods, payment timelines, eligibility, regulatory status, agent hours or official contact details. Platform connectivity, downloads, registration, password recovery and enquiry delivery need approved integrations. The public Contact Us form displays a pending message. A registered entity in a footer does not establish a license.

## Visitor workflow and retention

The conversation starts in BOT_ACTIVE with a UUID. Enter sends up to 500 characters, Shift+Enter adds a line. Minimize preserves the current page and draft. Close discards unsent fields and retains history. Start new conversation clears local context after confirmation. A user can browse FAQs while a request is pending. A second request returns the pending request. Cancel removes it and the event, sets CANCELLED and allows another handoff. The next FAQ resumes BOT_ACTIVE. A renewed request has a new request ID. ASSIGNED, ACTIVE, RESOLVED and CLOSED are reserved for the server workflow.

Only the existing demo login configuration enables the simulated request. The guest form validates fictional name and email locally and discards them. A demo client uses the existing synthetic profile name. Category defaults from the last recognized question. The optional description and current exchange are available in memory for the demo. The conversation never leaves the browser. Standard builds show unavailable, Help Centre and Contact Us without a request form.

The conversation entry in sessionStorage, foxnance.assistant.v1, holds a version, demo flag, synthetic owner, conversation UUID, start time, up to 40 turn IDs with timestamps and clarification choices, and optional request UUID, time and category. Raw messages, descriptions, contact fields and session credentials are omitted. Reload restores normalized questions or a generic previous-question label. The implementation validates the structure and rebuilds answers, links and notification audience from code. Missing storage allows in-memory use until reload. Reload deduplication requires available storage. Expiry is 30 minutes from creation, checked while mounted and on restore. Account changes and logout clear the key. There are no localStorage writes, analytics events, URLs containing user content or chat logs.

Browser storage is editable and a tab duplicated by the browser may initially inherit a copy. Neither tab synchronization nor durable security is implied. The browser cannot deliver messages across devices. Never collect credentials, OTPs, banking information, identity files or keys. Render all user text as plain React content.

## Future Sales & Marketing integration

A single WAITING_FOR_AGENT request represents one pending item. The associated event has type support.requested, a stable ID derived from requestId, conversationId, requestId, timestamp, audience SALES_AGENT and proposed permission live-support:accept. No transcript or contact details appear in the event. An eligible inbox would count this once while pending and remove it on cancellation or assignment. There is no current staff delivery, shared counter or enabled permission. The public adapter has no list or arbitrary lookup. Client notifications, Super Admin and other roles receive nothing.

Implement LiveSupportInbox only for explicitly authorized staff. Incoming Requests shows pending work. Unassigned Conversations filters by absence of an owner. Active Conversations and My Conversations filter by state and assignee. Resolved Conversations and Conversation History need retention-aware pagination. Compute unread counts per authorized recipient independently from pending counts.

A future backend must authenticate the visitor or issue an opaque, scoped guest session. Enforce tenant, ownership, role, permission and assignment on every query, message, subscription, count and staff action. Use idempotency keys, server-generated timestamps and revisions. Atomically transition a pending request to one assignee with a conditional write. Reject competing or stale actions, then refresh the inbox. Keep the same conversation ID and deliver a durable outbox event in the transaction. Implement authenticated WebSocket or SSE updates with ordered cursors, reconnect replay, deduplication, revocation, read receipts and an HTTP catch-up path. Enforce validation, rate limits, CSRF protection, encryption, consent, deletion, redaction, retention and audited access on the server.

For an unresolved conversation, first verify the client identity and obtain consent to include a reviewed summary. Reuse the existing workspace ticket creation boundary with a mapped category and an idempotent source reference. Validate related entities for that owner, omit internal notes and keep the two histories separate. Only the resulting authorized ticket may generate a normal client ticket notification. See SUPPORT_ARCHITECTURE.md and NOTIFICATION_ARCHITECTURE.md.

## Reproduction

Run node tests/assistant-service.mjs and the project's lint, typecheck, build and test:home commands. Keep the standard build in dist. Build the demo separately with VITE_DASHBOARD_DEMO=true and vite build --outDir .tools/assistant-demo in a local environment. Serve each directory with Vite preview. With the project's existing .tools browser dependencies installed, run the following for the matching local ports.

    node tests/assistant-greeting.mjs http://127.0.0.1:4262 chrome
    node tests/assistant.mjs http://127.0.0.1:4262 chrome demo
    node tests/assistant.mjs http://127.0.0.1:4261 msedge production

Screenshots are stored under the ignored .tools/qa/assistant directory. Use fictional details only. Deployment and real messaging are outside this phase.
