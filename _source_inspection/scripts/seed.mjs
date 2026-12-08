// Creates tables and loads schools + options into Neon. Run: npm run db:setup
import { neon } from '@neondatabase/serverless'
import fs from 'node:fs'
const sql = neon(process.env.DATABASE_URL)
for (const stmt of fs.readFileSync('db/schema.sql', 'utf8').split(';').map(s => s.trim()).filter(Boolean)) await sql.query(stmt)

const clean = d => (d || '').replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0] || null
let rows = []
try {
  const r = await fetch('https://universities.hipolabs.com/search?country=Nigeria')
  rows = (await r.json()).map(u => ({ name: u.name.trim(), type: 'university', ownership: null, state: u['state-province'] || null, domain: clean(u.domains?.[0] || u.web_pages?.[0]) }))
} catch (e) { console.warn('Could not fetch the public universities list:', e.message) }
rows.push(...JSON.parse(fs.readFileSync('data/schools-extra.json', 'utf8')))

for (let i = 0; i < rows.length; i += 20)
  await Promise.all(rows.slice(i, i + 20).map(s => sql`
    insert into schools (name, type, ownership, state, domain) values (${s.name}, ${s.type}, ${s.ownership}, ${s.state}, ${s.domain})
    on conflict (name) do update set domain = coalesce(excluded.domain, schools.domain), state = coalesce(excluded.state, schools.state), ownership = coalesce(excluded.ownership, schools.ownership), type = excluded.type`))

const opts = JSON.parse(fs.readFileSync('data/options.json', 'utf8'))
for (const [kind, vals] of Object.entries(opts))
  for (const [i, value] of vals.entries()) await sql`insert into options (kind, value, sort) values (${kind}, ${value}, ${i}) on conflict (kind, value) do update set sort = excluded.sort`
const [{ n }] = await sql`select count(*)::int as n from schools`
console.log(`Done. ${n} schools in the database.`)
