# Folio (React + Vite + Neon)

## Setup
1. Install dependencies with npm install.
2. Configure DATABASE_URL, VITE_NEON_AUTH_URL and NEON_AUTH_JWKS_URL using .env.example.
3. Run npm run db:setup to create the school and option tables.
4. Run npx vercel dev to serve the Vite app and API routes together.

## Authentication
- Neon Managed Better Auth handles email/password sign-up, sign-in, sessions and sign-out.
- Student profile details are stored in the profiles table through the authenticated /api/profile route.
- Google sign-in stays disabled until production Google OAuth credentials are configured in Neon Auth.
- Keep database credentials server-side.

## Current scope
The original Folio interface and styling are retained. Seeded sample students, chats, messages, files, campus feed entries, ads and status items are removed. Direct student messaging is backed by Neon. The live directory includes all non-banned registered accounts and labels email verification status. Messages persist in PostgreSQL; the client polls for new messages and shows in-app notifications while signed in. Group messaging, campus posting, Google Drive, advertising and emergency alerts remain unavailable until their production backends are connected.