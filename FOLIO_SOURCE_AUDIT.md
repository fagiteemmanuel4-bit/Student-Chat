# Folio source audit

Archive reviewed: supplied folio-app.zip (39 ZIP entries, 34 files, approximately 243 KB uncompressed).

## Baseline checks
- All 11 JavaScript files pass Node's syntax parser (node --check).
- The project is a vanilla HTML/CSS/JavaScript PWA with Capacitor 9 configuration.
- package.json contains Capacitor dependencies but no database, authentication, realtime, encryption, or storage SDK.
- The supplied README describes static HTTPS hosting and Capacitor packaging; it does not describe a live backend.

## Confirmed simulated or local-only behaviour
- Email/password form only validates input locally and changes local application state; it does not authenticate an account.
- Chat send appends to in-memory chat state and invokes A.sim, which fabricates a reply after a timeout.
- Contacts are resolved against the local PP object, not a server-side student directory.
- Fallback student IDs and email addresses are generated in frontend code.
- Group creation, membership, polls, reactions, status replies, timetable updates, and many campus interactions mutate local state.
- File/library actions create metadata or object URLs locally; there is no persistent remote file lifecycle.
- Voice notes use MediaRecorder/browser media APIs, but are not encrypted and delivered to another account.
- A scheduled client-side routine fabricates a live meeting event for a seeded group.
- Several UI notifications claim actions were sent, submitted, or saved even though no server acknowledgement exists.

## Important implementation implications
- Do not treat the existing local passcode lock as account authentication or E2EE.
- Do not preserve generated demo identities as production identities.
- The app currently has no durable local database adapter. Its in-memory state model must be separated from rendering and migrated to IndexedDB for PWA use, with a SQLite adapter for Capacitor builds.
- The current code should not be deployed as a real student messaging service until authentication, authorization, persistence, relay delivery, and media handling are implemented.
- The initial import must preserve the source faithfully. Backend integration should then proceed behind explicit service interfaces so the current UI can be connected incrementally.

## Next engineering task
Import the exact archive into this repository branch and establish the project baseline. Then implement a versioned local persistence layer before wiring real message transport. Keep the default branch untouched until import verification and feature tests pass.
