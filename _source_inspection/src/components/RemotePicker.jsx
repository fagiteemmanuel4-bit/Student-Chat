import { useState } from 'react'
import { useRemoteList } from '../hooks/useRemoteList'
import SchoolIcon from './SchoolIcon'

export default function RemotePicker({ title, kind, extra = [], onPick, onClose }) {
  const [q, setQ] = useState('')
  const { items, loading, offline } = useRemoteList(kind, q)
  const searchable = kind === 'schools' || kind === 'departments'
  const rows = [...(q ? [] : extra.map(label => ({ label }))), ...items]
  return (
    <div className="ov" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="sh"><div className="bx">
        <h3>{title}</h3>
        {searchable && <div className="sb" style={{ margin: '6px 12px' }}><input autoFocus placeholder={kind === 'schools' ? 'Search any school in Nigeria' : 'Search'} value={q} onChange={e => setQ(e.target.value)} /></div>}
        <div style={{ maxHeight: '52vh', overflowY: 'auto' }}>
          {rows.map(r => (
            <button key={r.label + (r.sub || '')} className="ao" style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left' }} onClick={() => { onPick(r.label, r); onClose() }}>
              {kind === 'schools' && <SchoolIcon name={r.label} domain={r.domain} />}
              <span style={{ flex: 1, minWidth: 0 }}>{r.label}{r.sub && <small className="mut" style={{ display: 'block' }}>{r.sub}</small>}</span>
            </button>
          ))}
          {loading && !rows.length && <p className="mut" style={{ padding: '14px 20px' }}>Loading…</p>}
          {!loading && !rows.length && <p className="mut" style={{ padding: '14px 20px' }}>No match</p>}
          {offline && <p className="mut" style={{ padding: '10px 20px', fontSize: 12 }}>Showing a short offline list. Connect the API to see every school.</p>}
        </div>
      </div></div>
    </div>
  )
}
