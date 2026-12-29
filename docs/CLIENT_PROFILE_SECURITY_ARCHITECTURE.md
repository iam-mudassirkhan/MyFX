# Client profile, security and preferences

Phase 4.1.12C–E uses PortalServices.workspace for profile, security and preferences. The existing demo client identity remains the source of the client reference and login address. Display name is the only editable profile field. KYC status is read from the existing verification service and partner status from the partner service. Display changes propagate to the dashboard header and overview, without changing verified identity, financial history or eligibility.

## Security demonstrations

Password simulation validates a current demo value and a matching strong sample. No password, hash, OTP, token, recovery code or contact value is stored or logged. A successful simulation does not change the shared demo login. Contact requests retain only their type, timestamp and pending status. No verification message is sent.

The two-factor setting is a demonstration preference only. It does not enroll a device, generate secrets or enforce MFA. The session view describes the current browser using coarse browser and device information. It provides no IP, location or remote revocation. Security activity contains only event types, IDs and timestamps. Sign out retains the existing demo behavior.

## Preferences

English is the only supported interface language. Timezone, date and number choices affect the workspace display and previews. They do not modify financial timestamps, reporting boundaries, amounts or currencies. The existing black and red appearance remains fixed. Optional in-app promotional events generated during an opt-out period are suppressed. Historical notifications and read state are retained. Financial, security and other important messages remain enabled. Email, SMS and push are unavailable.

## Persistence and integration

The versioned client workspace store contains synthetic profile fields, preferences, contact request metadata and security activity. It uses the shared mock storage and cross-tab revision mechanism. No existing KYC, financial, promotion, partner or report data is changed. Browser storage and route guards are demonstration mechanisms only.

Future backend services must own identity, verified contact changes, authorization and session state. Require reauthentication for sensitive changes, secure server-side password hashing, protected cookies or approved token handling, CSRF protection, rate limits, recovery and session invalidation. MFA enrollment, verification, recovery and removal need secure server-side secret management and audited workflows. Admin review and security incidents require restricted permissions and audit records. Sales and Marketing must not receive private security or support data by default.

The type-only FutureClientSecurityService in securityContracts.ts outlines reauthentication, password change, contact verification, MFA enrollment and recovery, sessions, alerts and account recovery. It has no demo implementation. A future backend must define and secure challenge lifetimes and transport.
