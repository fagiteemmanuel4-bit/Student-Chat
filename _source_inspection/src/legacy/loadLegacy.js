// The existing screens (public/legacy/*.js) still run as classic scripts, in this order.
// Migrate them into React components one screen at a time, then delete the matching file.
const FILES = ['core', 'screens', 'actions', 'calls', 'chats', 'features', 'campus', 'main']
let started
export function loadLegacy() {
  return (started ??= FILES.reduce((chain, f) => chain.then(() => new Promise((ok, fail) => {
    const s = document.createElement('script')
    s.src = `${import.meta.env.BASE_URL}legacy/${f}.js`
    s.onload = ok
    s.onerror = () => fail(new Error(`Failed to load ${f}.js`))
    document.body.append(s)
  })), Promise.resolve()))
}
