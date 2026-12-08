import fallback from '../data/fallback.json'
const TYPE = { university: 'University', polytechnic: 'Polytechnic', college_of_education: 'College of Education', other: 'Institution' }
const school = s => ({ label: s.name, sub: [TYPE[s.type] || '', s.state].filter(Boolean).join(' · '), domain: s.domain || '', ...s })

export async function fetchList(kind, q, signal) {
  const url = kind === 'schools' ? `/api/schools?q=${encodeURIComponent(q)}` : `/api/options?kind=${kind}`
  const r = await fetch(url, { signal })
  if (!r.ok || !(r.headers.get('content-type') || '').includes('json')) throw new Error('api_unavailable')
  const { items } = await r.json()
  if (kind === 'schools') return { items: items.map(school), offline: false }
  const all = items.map(i => ({ label: i.value }))
  return { items: q ? all.filter(i => i.label.toLowerCase().includes(q.toLowerCase())) : all, offline: false }
}

// Used when the API or database is not reachable yet (for example before Neon is connected)
export function localList(kind, q) {
  const n = q.trim().toLowerCase()
  if (kind === 'schools') return fallback.schools.filter(s => !n || s.name.toLowerCase().includes(n)).map(school)
  return (fallback[kind] || []).filter(x => !n || x.toLowerCase().includes(n)).map(label => ({ label }))
}
