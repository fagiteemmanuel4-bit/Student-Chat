# Folio (React + Vite + Neon)

## Run it
1. `npm install`
2. Create a project at neon.tech, copy the connection string into `.env` (see `.env.example`).
3. `npm run db:setup` creates the tables and loads Nigerian schools and the level/department/gender options.
4. `npx vercel dev` runs the app and the `/api` routes together. (`npm run dev` runs the UI alone and uses a short offline list.)

## Deploy
Push to GitHub, import the repo in Vercel, and add `DATABASE_URL` as an environment variable.

## How it is organised
- `src/` React shell, school picker (`components/RemotePicker.jsx`), favicon component (`SchoolIcon.jsx`)
- `api/schools.js`, `api/options.js` Neon-backed endpoints with search
- `db/schema.sql`, `scripts/seed.mjs`, `data/*.json` tables and seed data
- `public/legacy/*.js` the existing screens, still plain JS. Move them into React components one screen at a time.

## Still to build on the backend
Accounts and sign-in, chats and messages, files (Google Drive links), groups, and campus feed. App state is still saved in the browser (localStorage).
Schools: the seed pulls the public Nigerian universities list. Add polytechnics and colleges of education (NBTE and NCCE lists) to `data/schools-extra.json` and re-run `npm run db:setup`.
Group access settings ("Only students from…") still use a short fixed list in `public/legacy/chats.js`.
