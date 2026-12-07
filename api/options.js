import { neon } from '@neondatabase/serverless'
const sql = neon(process.env.DATABASE_URL)

// GET /api/options?kind=levels|departments|genders -> { items: [{ value }] }
export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'method_not_allowed' })
  }
  try {
    const items = await sql`select value from options where kind = ${req.query.kind || ''} order by sort, value`
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600')
    return res.status(200).json({ items })
  } catch (error) {
    return res.status(500).json({ error: 'db_error' })
  }
}
