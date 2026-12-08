import { neon } from '@neondatabase/serverless'
const sql = neon(process.env.DATABASE_URL)
// GET /api/options?kind=levels|departments|genders  ->  { items: [{ value }] }
export default async function handler(req, res) {
  try {
    const items = await sql`select value from options where kind = ${req.query.kind || ''} order by sort, value`
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600')
    res.status(200).json({ items })
  } catch (e) { res.status(500).json({ error: 'db_error' }) }
}
