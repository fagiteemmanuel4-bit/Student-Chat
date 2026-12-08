import { neon } from '@neondatabase/serverless'
import { createRemoteJWKSet, jwtVerify } from 'jose'

const sql = neon(process.env.DATABASE_URL)
const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL))
async function user(req) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) throw Error('unauthorized')
  const { payload } = await jwtVerify(token, jwks)
  if (!payload.sub) throw Error('unauthorized')
  const [account] = await sql`select id, banned from neon_auth."user" where id=${String(payload.sub)} limit 1`
  if (!account || account.banned) throw Error('unauthorized')
  return account
}
const fail = (res, status, error) => res.status(status).json({ error })
const validId = value => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ''))
const bodyOf = req => typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {})
async function requireMember(conversationId, uid) {
  const [member] = await sql`select user_id,is_admin from public.student_conversation_members where conversation_id=${conversationId}::uuid and user_id=${uid} limit 1`
  return member || null
}
async function requireGroup(conversationId, uid) {
  const member = await requireMember(conversationId, uid)
  if (!member) return null
  const [group] = await sql`select conversation_id,name,description,created_by,created_at from public.student_groups where conversation_id=${conversationId}::uuid limit 1`
  return group ? { ...group, member } : null
}
async function activeTargets(ids) {
  const found = []
  for (const id of ids) {
    if (!validId(id)) return null
    const [account] = await sql`select id from neon_auth."user" where id=${id} and coalesce(banned,false)=false limit 1`
    if (!account) return null
    found.push(String(account.id))
  }
  return found
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store, max-age=0')
  try {
    const me = await user(req), uid = String(me.id)
    if (req.method === 'GET') {
      const conversationId = String(req.query?.conversationId || '')
      const groupId = String(req.query?.groupId || '')
      if (conversationId || groupId) {
        const id = conversationId || groupId
        if (!validId(id)) return fail(res, 400, 'Invalid conversation.')
        const member = await requireMember(id, uid)
        if (!member) return fail(res, 404, 'Conversation not found.')
        if (groupId) {
          const group = await requireGroup(id, uid)
          if (!group) return fail(res, 404, 'Group not found.')
          const members = await sql`select m.user_id,m.is_admin,p.student_id,u."createdAt" as joined_at,m.joined_at as member_since,coalesce(p.full_name,u.name,split_part(u.email,'@',1)) as full_name,u.email,u."emailVerified" as email_verified,coalesce(p.school,'') as school,coalesce(p.department,'') as department,coalesce(p.level,'') as level,coalesce(p.avatar_url,u.image,'') as avatar_url from public.student_conversation_members m join neon_auth."user" u on u.id::text=m.user_id left join public.profiles p on p.user_id=m.user_id where m.conversation_id=${id}::uuid order by m.joined_at asc`
          return res.status(200).json({ group, members })
        }
        const messages = await sql`select m.id,m.sender_id,m.body,m.created_at,coalesce(p.full_name,u.name,split_part(u.email,'@',1)) as sender_name from public.student_messages m join neon_auth."user" u on u.id::text=m.sender_id left join public.profiles p on p.user_id=u.id::text where m.conversation_id=${id}::uuid order by m.created_at desc limit 100`
        return res.status(200).json({ messages: messages.reverse() })
      }

      const direct = await sql`select c.id,c.updated_at,o.user_id as other_user_id,p.student_id as other_student_id,u."createdAt" as other_joined_at,coalesce(p.full_name,u.name,split_part(u.email,'@',1)) as other_name,u.email as other_email,u."emailVerified" as other_email_verified,coalesce(p.school,'') as other_school,coalesce(p.level,'') as other_level,coalesce(p.avatar_url,u.image,'') as other_avatar,l.body as last_message,l.created_at as last_message_at,l.sender_id as last_sender_id,(select count(*)::int from public.student_messages x where x.conversation_id=c.id and x.sender_id<>${uid} and x.created_at>coalesce(mine.last_read_at,'epoch'::timestamptz)) as unread_count from public.student_conversations c join public.student_conversation_members mine on mine.conversation_id=c.id and mine.user_id=${uid} join public.student_conversation_members o on o.conversation_id=c.id and o.user_id<>${uid} join neon_auth."user" u on u.id::text=o.user_id left join public.profiles p on p.user_id=u.id::text left join lateral(select body,created_at,sender_id from public.student_messages where conversation_id=c.id order by created_at desc limit 1) l on true where not exists(select 1 from public.student_groups g where g.conversation_id=c.id) order by coalesce(l.created_at,c.updated_at) desc limit 100`
      const groups = await sql`select c.id,c.updated_at,g.name as group_name,g.description as group_description,(select count(*)::int from public.student_conversation_members x where x.conversation_id=c.id) as member_count,l.body as last_message,l.created_at as last_message_at,l.sender_id as last_sender_id,(select count(*)::int from public.student_messages x where x.conversation_id=c.id and x.sender_id<>${uid} and x.created_at>coalesce(mine.last_read_at,'epoch'::timestamptz)) as unread_count from public.student_conversations c join public.student_groups g on g.conversation_id=c.id join public.student_conversation_members mine on mine.conversation_id=c.id and mine.user_id=${uid} left join lateral(select body,created_at,sender_id from public.student_messages where conversation_id=c.id order by created_at desc limit 1) l on true order by coalesce(l.created_at,c.updated_at) desc limit 100`
      const conversations = [...direct.map(row => ({ ...row, type: 'dm' })), ...groups.map(row => ({ ...row, type: 'group', other_name: row.group_name, other_user_id: null }))]
        .sort((a,b) => new Date(b.last_message_at || b.updated_at) - new Date(a.last_message_at || a.updated_at)).slice(0,100)
      return res.status(200).json({ conversations })
    }

    if (req.method === 'POST') {
      const body = bodyOf(req)
      if (body.action === 'start') {
        const target = String(body.userId || '')
        if (!validId(target) || target === uid) return fail(res, 400, 'Choose another student.')
        const [account] = await sql`select id from neon_auth."user" where id=${target}::uuid and coalesce(banned,false)=false limit 1`
        if (!account) return fail(res, 404, 'Student account not found.')
        const ids = [uid, target].sort(), key = ids.join(':')
        const [conversation] = await sql`insert into public.student_conversations(direct_key) values(${key}) on conflict(direct_key) do update set direct_key=excluded.direct_key returning id`
        await sql`insert into public.student_conversation_members(conversation_id,user_id) values(${conversation.id}::uuid,${ids[0]}),(${conversation.id}::uuid,${ids[1]}) on conflict do nothing`
        return res.status(200).json({ conversationId: conversation.id })
      }
      if (body.action === 'createGroup') {
        const name = String(body.name || '').trim().slice(0, 60)
        const description = String(body.description || '').trim().slice(0, 240)
        const submitted = Array.isArray(body.memberIds) ? body.memberIds.map(String) : []
        const ids = [...new Set([uid, ...submitted])]
        if (name.length < 2) return fail(res, 400, 'Group name must contain at least 2 characters.')
        if (ids.length < 2) return fail(res, 400, 'Add at least one other student to create a group.')
        if (ids.length > 100) return fail(res, 400, 'A group can have up to 100 members.')
        const targets = await activeTargets(ids)
        if (!targets || targets.length !== ids.length) return fail(res, 400, 'One or more selected student accounts are unavailable.')
        const [conversation] = await sql`insert into public.student_conversations(direct_key) values('group:' || gen_random_uuid()::text) returning id`
        await sql`insert into public.student_groups(conversation_id,name,description,created_by) values(${conversation.id}::uuid,${name},${description},${uid})`
        for (const id of targets) await sql`insert into public.student_conversation_members(conversation_id,user_id,is_admin) values(${conversation.id}::uuid,${id},${id === uid}) on conflict do nothing`
        return res.status(201).json({ conversationId: conversation.id })
      }
      if (body.action === 'send') {
        const id = String(body.conversationId || ''), message = String(body.message || '').trim()
        if (!validId(id) || !message || message.length > 5000) return fail(res, 400, 'Write a message of up to 5,000 characters.')
        const member = await requireMember(id, uid)
        if (!member) return fail(res, 404, 'Conversation not found.')
        const [saved] = await sql`insert into public.student_messages(conversation_id,sender_id,body) values(${id}::uuid,${uid},${message}) returning id,sender_id,body,created_at`
        await sql`update public.student_conversations set updated_at=now() where id=${id}::uuid`
        return res.status(201).json({ message: saved })
      }
      if (body.action === 'addGroupMembers') {
        const id = String(body.conversationId || ''), submitted = Array.isArray(body.memberIds) ? [...new Set(body.memberIds.map(String))] : []
        if (!validId(id) || !submitted.length) return fail(res, 400, 'Choose at least one student.')
        const group = await requireGroup(id, uid)
        if (!group) return fail(res, 404, 'Group not found.')
        if (!group.member.is_admin) return fail(res, 403, 'Only group admins can add members.')
        const current = await sql`select count(*)::int as count from public.student_conversation_members where conversation_id=${id}::uuid`
        if (Number(current[0]?.count || 0) + submitted.length > 100) return fail(res, 400, 'A group can have up to 100 members.')
        const targets = await activeTargets(submitted)
        if (!targets) return fail(res, 400, 'One or more selected student accounts are unavailable.')
        for (const target of targets) await sql`insert into public.student_conversation_members(conversation_id,user_id,is_admin) values(${id}::uuid,${target},false) on conflict do nothing`
        return res.status(200).json({ ok: true })
      }
      if (body.action === 'renameGroup') {
        const id = String(body.conversationId || ''), name = String(body.name || '').trim().slice(0, 60)
        if (!validId(id) || name.length < 2) return fail(res, 400, 'Enter a group name of at least 2 characters.')
        const group = await requireGroup(id, uid)
        if (!group) return fail(res, 404, 'Group not found.')
        if (!group.member.is_admin) return fail(res, 403, 'Only group admins can rename this group.')
        await sql`update public.student_groups set name=${name} where conversation_id=${id}::uuid`
        await sql`update public.student_conversations set updated_at=now() where id=${id}::uuid`
        return res.status(200).json({ ok: true })
      }
      if (body.action === 'leaveGroup') {
        const id = String(body.conversationId || '')
        if (!validId(id)) return fail(res, 400, 'Group is required.')
        const group = await requireGroup(id, uid)
        if (!group) return fail(res, 404, 'Group not found.')
        const admins = await sql`select count(*)::int as count from public.student_conversation_members where conversation_id=${id}::uuid and is_admin=true`
        if (group.member.is_admin && Number(admins[0]?.count || 0) <= 1) {
          const [nextAdmin] = await sql`select user_id from public.student_conversation_members where conversation_id=${id}::uuid and user_id<>${uid} order by joined_at asc limit 1`
          if (nextAdmin) await sql`update public.student_conversation_members set is_admin=true where conversation_id=${id}::uuid and user_id=${nextAdmin.user_id}`
        }
        await sql`delete from public.student_conversation_members where conversation_id=${id}::uuid and user_id=${uid}`
        const left = await sql`select count(*)::int as count from public.student_conversation_members where conversation_id=${id}::uuid`
        if (Number(left[0]?.count || 0) === 0) await sql`delete from public.student_conversations where id=${id}::uuid`
        return res.status(200).json({ ok: true })
      }
      return fail(res, 400, 'Unknown chat action.')
    }

    if (req.method === 'PATCH') {
      const body = bodyOf(req), id = String(body.conversationId || '')
      if (!validId(id)) return fail(res, 400, 'Conversation is required.')
      const [member] = await sql`update public.student_conversation_members set last_read_at=now() where conversation_id=${id}::uuid and user_id=${uid} returning conversation_id`
      if (!member) return fail(res, 404, 'Conversation not found.')
      return res.status(200).json({ ok: true })
    }
    res.setHeader('Allow', 'GET, POST, PATCH')
    return fail(res, 405, 'method_not_allowed')
  } catch (error) {
    const unauthorized = error.message === 'unauthorized' || String(error.code || '').startsWith('ERR_JWT')
    if (!unauthorized) console.error('[chat]', error?.code || error?.name)
    return fail(res, unauthorized ? 401 : 500, unauthorized ? 'Please sign in again.' : 'Messaging is temporarily unavailable.')
  }
}
