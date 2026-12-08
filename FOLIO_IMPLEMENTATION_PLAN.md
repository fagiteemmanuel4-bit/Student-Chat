# Folio implementation plan

## Working rules
- Preserve the supplied Folio HTML, CSS, JavaScript, PWA, and Capacitor structure.
- Do not redesign screens or migrate to React as part of the foundation work.
- Keep the current default branch untouched until the Folio import is complete and verified.
- Remove demo behaviour only when the corresponding real feature is implemented and tested; never replace it with another fake success state.
- Do not commit credentials, private keys, production secrets, or real student data.

## Architecture direction

### Device-first message storage
- Web/PWA: IndexedDB, accessed through a small repository/data-access layer.
- Capacitor native builds: SQLite through a maintained Capacitor SQLite plugin, with migrations and transactional writes.
- The UI writes outgoing messages locally first and renders them immediately (optimistic local-first UX).
- A durable outbox tracks queued, sending, sent, delivered, read, and failed states.
- Sync is idempotent: every message has a client-generated stable ID; retries must not create duplicates.
- Local message history is retained on-device and synchronized between the sender and recipient only as required for delivery.

### Relay and encryption
- The relay stores only opaque encrypted envelopes and delivery metadata/temporary queue state, not plaintext conversation content.
- Use an established, independently reviewed end-to-end encryption protocol/library. Do not invent a cryptographic protocol or treat transport TLS as end-to-end encryption.
- Key registration, identity-key changes, device linking, safety-number verification, and recovery behaviour must be designed before enabling production messaging.
- Offline delivery requires a server-side queue of encrypted envelopes; this queue is not a substitute for local message storage.
- Define message expiry, retry limits, acknowledgement semantics, and attachment handling explicitly.

### Accounts and non-message data
- Keep identity, student profile, membership, and authorization records separate from conversation content.
- Existing Neon data, if retained, is limited to account/profile and other explicitly approved non-message records.
- Never infer student verification from a client-side flag. Verification and group permissions must be enforced server-side.

### Media and attachments
- Encrypt media on the sender's device before upload.
- Store encrypted blobs in object storage; send only encrypted attachment metadata and keys through the E2EE message envelope.
- Validate file type/size, handle upload cancellation/retry, and clean up orphaned uploads.

## Implementation milestones

1. **Import and baseline**
   - Import the exact supplied archive without changing its visual design.
   - Record file inventory and baseline behaviour.
   - Add lint/syntax checks and document current demo-only flows.
2. **Local persistence**
   - Introduce a storage adapter and versioned migrations.
   - Persist profile preferences and local chat state safely.
   - Add IndexedDB for PWA and SQLite adapter for Capacitor.
3. **Identity and sessions**
   - Connect real authentication and device/session registration.
   - Remove generated student identities and seeded contacts from production paths.
4. **Encrypted messaging**
   - Integrate a reviewed E2EE implementation.
   - Add local-first send, durable outbox, relay delivery, acknowledgements, and offline retry.
5. **Groups and receipts**
   - Implement server-authoritative membership/roles and group key management.
   - Add real delivered/read receipts and multi-device semantics.
6. **Encrypted media**
   - Add encrypted upload/download and local media caching.
7. **Hardening**
   - Test two or more independent accounts/devices, offline/online transitions, retries, duplicate delivery, key changes, revoked sessions, and app restarts.
   - Add security/privacy documentation and production deployment checks.

## Current archive findings (initial static inspection)
- The supplied archive is a small vanilla JavaScript application with PWA assets and Capacitor configuration.
- Chat actions currently append messages to in-memory application state and invoke a simulated reply path (A.sim); this is not network delivery.
- File/library actions create local metadata and toast success without a real remote storage lifecycle.
- The app generates fallback student IDs and demo email values in the frontend.
- Voice recording uses browser media APIs, but the resulting media is not yet part of a real encrypted delivery pipeline.
- The current code includes local UI lock/passcode behaviour; this must not be represented as account authentication or end-to-end encryption.

## Acceptance criteria for the messaging foundation
- A sent message appears immediately and survives app restart on the sender's device.
- A recipient on another account/device receives the same message through the relay.
- A recipient offline at send time receives it after reconnecting.
- Retries and reconnects do not create duplicate messages.
- Message bodies and attachment contents are never stored in plaintext by the relay.
- Delivery/read states reflect actual acknowledgements, not local toast messages.
- No demo contacts, generated identities, simulated replies, or fake send-success actions remain in production paths.
