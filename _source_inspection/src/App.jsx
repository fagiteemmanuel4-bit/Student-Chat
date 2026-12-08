import { memo, useEffect } from 'react'
import { loadLegacy } from './legacy/loadLegacy'

// Static shell: React never re-renders it, so the legacy code can safely own these nodes.
const Shell = memo(() => (
  <>
    <div className="app" id="app"><div id="base" /><div id="pgs" /></div>
    <input type="file" id="fi" accept="image/*" hidden />
  </>
))

export default function App() {
  useEffect(() => { loadLegacy() }, [])
  return <Shell />
}
