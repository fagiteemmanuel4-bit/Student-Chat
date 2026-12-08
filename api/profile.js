import { neon } from '@neondatabase/serverless'
import { createRemoteJWKSet, jwtVerify } from 'jose'

const sql = neon(process.env.DATABASE_URL)
const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL))

async function authenticatedUser(req) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) throw new Error('unauthorized')
  const { payload } = await jwtVerify(token, jwks)
  if (!payload.sub) throw new Error('unauthorized')
  const [authUser] = await sql`
    select email, name, "emailVerified" as email_verified, "createdAt" as auth_created_at, banned
    from neon_auth."user" where id = ${String(payload.sub)} limit 1
  `
  if (!authUser?.email || authUser.banned) throw new Error('unauthorized')
  return { id: String(payload.sub), email: authUser.email, name: authUser.name || 'Student',
    email_verified: !!authUser.email_verified, auth_created_at: authUser.auth_created_at }
}

const profileFields = `user_id, student_id, full_name, username, email, school, level, department, gender, bio, avatar_url, created_at`

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0')
  if (!['GET', 'POST'].includes(req.method)) {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'method_not_allowed' })
  }
  try {
    const user = await authenticatedUser(req)
    if (req.method === 'GET') {
      const [profile] = await sql`
        insert into public.profiles (user_id, full_name, email, updated_at)
        values (${user.id}, ${user.name}, ${user.email}, now())
        on conflict (user_id) do update set email = excluded.email, updated_at = now()
        returning user_id, student_id, full_name, username, email, school, level, department, gender, bio, avatar_url, created_at
      `
      return res.status(200).json({ profile: { ...profile, email_verified: user.email_verified,
        created_at: profile?.created_at || user.auth_created_at, joined_at: user.auth_created_at || profile?.created_at } })
    }
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {})
    const fullName = String(body.full_name || '').trim().slice(0, 120)
    if (!fullName) return res.status(400).json({ error: 'Full name is required.' })
    const username = String(body.username || '').trim().slice(0, 40)
    const school = String(body.school || '').trim().slice(0, 180)
    const level = String(body.level || '').trim().slice(0, 40)
    const department = String(body.department || '').trim().slice(0, 120)
    const gender = String(body.gender || '').trim().slice(0, 40)
    const bio = String(body.bio || '').trim().slice(0, 280)
    const avatar = String(body.avatar_url || '').trim().slice(0, 1000)
    const [saved] = await sql`
      insert into public.profiles (user_id, full_name, username, email, school, level, department, gender, bio, avatar_url, updated_at)
      values (${user.id}, ${fullName}, ${username || null}, ${user.email}, ${school || null}, ${level || null},
        ${department || null}, ${gender || null}, ${bio || null}, ${avatar || null}, now())
      on conflict (user_id) do update set
        full_name = excluded.full_name, username = excluded.username, email = excluded.email,
        school = excluded.school, level = excluded.level, department = excluded.department,
        gender = excluded.gender, bio = excluded.bio, avatar_url = excluded.avatar_url, updated_at = now()
      returning user_id, student_id, full_name, username, email, school, level, department, gender, bio, avatar_url, created_at
    `
    return res.status(200).json({ profile: { ...saved, email_verified: user.email_verified,
      created_at: saved?.created_at || user.auth_created_at, joined_at: user.auth_created_at || saved?.created_at } })
  } catch (error) {
    const unauthorized = error.message === 'unauthorized' || String(error.code || '').startsWith('ERR_JWT')
    if (!unauthorized) console.error('[api/profile]', error?.code || error?.name || 'error')
    return res.status(unauthorized ? 401 : 500).json({ error: unauthorized ? 'Please sign in again.' : 'Profile service is temporarily unavailable.' })
  }
}
