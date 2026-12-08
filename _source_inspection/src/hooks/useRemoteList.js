import { useEffect, useState } from 'react'
import { fetchList, localList } from '../lib/api'

export function useRemoteList(kind, q) {
  const [s, setS] = useState({ items: [], loading: true, offline: false })
  useEffect(() => {
    const ac = new AbortController()
    setS(p => ({ ...p, loading: true }))
    const t = setTimeout(() => {
      fetchList(kind, q, ac.signal)
        .then(r => setS({ ...r, loading: false }))
        .catch(e => { if (e.name !== 'AbortError') setS({ items: localList(kind, q), loading: false, offline: true }) })
    }, q ? 250 : 0) // debounce typing
    return () => { clearTimeout(t); ac.abort() }
  }, [kind, q])
  return s
}
