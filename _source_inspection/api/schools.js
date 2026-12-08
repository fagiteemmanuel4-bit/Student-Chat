import { neon } from '@neondatabase/serverless'
const sql = neon(process.env.DATABASE_URL)
// GET /api/schools?q=lagos&type=polytechnic&state=Lagos  ->  { items: [...] } (max 50)
export default async function handler(req, res) {
  try {
    const { q = '', type = '', state = '' } = req.query
    const like = `%${q.trim()}%`
    const items = await sql`
      select id, name, short_name, type, ownership, state, domain from schools
      where (${q} = '' or name ilike ${like} or short_name ilike ${like} or state ilike ${like})
        and (${type} = '' or type = ${type}) and (${state} = '' or state = ${state})
      order by (lower(name) = lower(${q})) desc, name limit 50`
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=3600')
    res.status(200).json({ items })
  } catch (e) { res.status(500).json({ error: 'db_error' }) }
}
