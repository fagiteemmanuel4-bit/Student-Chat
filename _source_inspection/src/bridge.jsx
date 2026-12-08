import { createRoot } from 'react-dom/client'
import RemotePicker from './components/RemotePicker'

// The legacy screens call Folio.pickRemote({ title, kind, extra, onPick }) through pick() in core.js
export function installBridge() {
  window.Folio = {
    pickRemote(opts) {
      const host = document.createElement('div')
      document.getElementById('app').append(host)
      const root = createRoot(host)
      const onClose = () => { root.unmount(); host.remove() }
      root.render(<RemotePicker {...opts} onClose={onClose} />)
    },
  }
}
