# Student Chat

Student Chat is a campus-focused student community app using Neon Auth and PostgreSQL.

## Identity and profiles
- Neon Auth UUIDs remain the immutable internal account identity.
- Every public student profile receives a permanent, human-readable ID in the format `STU-000001`.
- Student IDs are assigned by a PostgreSQL sequence, stored on the profile, and protected by a unique index.
- Existing profiles are backfilled without deleting or recreating accounts.
- Profile reads create a missing profile from the authenticated Neon account, and the directory bootstraps missing profiles for active registered accounts.
- Public student IDs are returned by profile and directory APIs and displayed in chat search and group member details.

## Authentication and privacy
- Neon Managed Auth handles email/password authentication and sessions.
- Profile reads and writes require an authenticated session.
- Directory results include registered, non-banned accounts, including accounts whose email is not yet verified.
- Internal auth UUIDs remain the server-side relationship key; public student IDs are for display and lookup.
- Google sign-in remains unavailable until OAuth credentials are configured.

## Messaging
- Direct conversations and group conversations are persisted in PostgreSQL.
- Group membership is private to members; admins can rename groups and add members.
- Messages are loaded from the database and refreshed by polling.
- Group creation requires at least one other registered student.
- A student who has not registered cannot be found in the directory.

## Features not represented as live services
Campus feeds, Google Drive, advertising, emergency alerts, and other areas must not show success states or pretend to submit data until their production APIs are implemented. Use clear unavailable/coming-soon states for those features.

## Database migrations
Run the SQL migrations in `db/` against the Student Chat Neon database. The student identity migration is additive and preserves existing account and profile rows.
