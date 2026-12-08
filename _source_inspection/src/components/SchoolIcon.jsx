import { useState } from 'react'
import { faviconUrl } from '../lib/favicon'
const hue = n => [...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 360
const ini = n => n.split(/\s+/).filter(w => /^[A-Za-z]/.test(w)).map(w => w[0]).slice(0, 2).join('').toUpperCase()

export default function SchoolIcon({ name, domain, size = 36 }) {
  const [bad, setBad] = useState(!domain)
  if (bad) {
    const h = hue(name)
    return <span className="av" style={{ width: size, height: size, fontSize: size * .38, flex: 'none', background: `linear-gradient(135deg,hsl(${h} 75% 62%),hsl(${(h + 45) % 360} 70% 48%))` }}>{ini(name)}</span>
  }
  return <img src={faviconUrl(domain, 64)} width={size} height={size} alt="" loading="lazy" onError={() => setBad(true)} style={{ borderRadius: 9, background: '#fff', objectFit: 'contain', flex: 'none', border: '.5px solid var(--ln)' }} />
}
