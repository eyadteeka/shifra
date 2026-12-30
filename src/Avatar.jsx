import { useState } from 'react'

// شخصيات اللاعبين: كل واحدة تركيبة من لون البشرة والغطاء واللحية والنظارة والثوب.
const SKIN = { a: '#f0c49a', b: '#d9a071', c: '#a86f45', d: '#7a4b2c' }
const LOOKS = {
  shanna: { bg: '#a3211c', skin: 'b', hat: 'shanna', beard: '#2a1a12', cloth: '#f4ead6', vest: '#1f130d' },
  turban: { bg: '#d99a35', skin: 'c', hat: 'turban', beard: '#e8e2d6', cloth: '#8d5b33' },
  shades: { bg: '#2f6b22', skin: 'b', hat: 'curls', glasses: 'dark', cloth: '#46543a' },
  officer: { bg: '#14508f', skin: 'a', hat: 'officer', tache: '#2a1a12', cloth: '#2f4a72' },
  sheikh: { bg: '#5f88b4', skin: 'a', hat: 'ghutra', beard: '#4a3324', cloth: '#fff' },
  tuareg: { bg: '#e2a765', skin: 'd', hat: 'tagelmust', cloth: '#1f3f7a' },
  coach: { bg: '#4c8f35', skin: 'a', hat: 'cap', beard: '#7a4a26', cloth: '#c93a2e' },
  uncle: { bg: '#7b4d2a', skin: 'b', hat: 'bald', tache: '#6f6a64', glasses: 'clear', cloth: '#d9c39a' },
  gamer: { bg: '#6a3f86', skin: 'c', hat: 'short', glasses: 'clear', cloth: '#222', phones: true },
  sailor: { bg: '#2a8c9a', skin: 'a', hat: 'beanie', beard: '#b5562a', cloth: '#f4ead6' },
  agent: { bg: '#3a3434', skin: 'b', hat: 'fedora', glasses: 'dark', cloth: '#1c1717' },
  kid: { bg: '#e0762e', skin: 'c', hat: 'curls', cloth: '#f3bd45' },
}
export const AVATARS = Object.keys(LOOKS)

/** من لم يختر صورة يأخذ واحدة ثابتة من رقمه. */
export const avatarOf = (p) =>
  LOOKS[p.avatar] ? p.avatar : AVATARS[[...(p.id ?? '')].reduce((n, c) => n + c.charCodeAt(0), 0) % AVATARS.length]

const HATS = {
  shanna: <><path fill="#b3261e" d="M19 23c0-11 5-14 13-14s13 3 13 14c-8-3-18-3-26 0" /><path fill="#7d1712" d="M19 23c0-2 0-3 .500-5 8-3 17-3 25 0 .500 2 .500 3 .500 5-8-3-18-3-26 0" /><path stroke="#1f130d" strokeWidth="2" d="M32 9c5-3 9 0 9 6" fill="none" /></>,
  turban: <><path fill="#fbf3e2" d="M16 24c-1-11 7-17 16-17s17 6 16 17c-9-5-23-5-32 0" /><path fill="none" stroke="#d5c4a0" strokeWidth="1.800" d="M17 21c8-8 19-9 28-8M20 13c9-1 20 2 27 9M30 7c-3 4-9 9-13 11" /></>,
  curls: <g fill="#22150e"><circle cx="19" cy="25" r="5" /><circle cx="19" cy="18" r="5.500" /><circle cx="25" cy="13" r="6" /><circle cx="33" cy="11" r="6" /><circle cx="41" cy="14" r="5.500" /><circle cx="45" cy="20" r="5" /><circle cx="45" cy="26" r="4" /><path d="M20 14h24v8H20z" /></g>,
  officer: <><path fill="#1d3557" d="M15 15c4-9 30-9 34 0l-4 6H19z" /><path fill="#0f1f38" d="M19 20h26v4c-8-2-18-2-26 0z" /><path fill="#0a1220" d="M20 23c8-2 16-2 24 0-3 4-21 4-24 0" /><circle cx="32" cy="15" r="2.800" fill="#e9b860" /></>,
  ghutra: <><path fill="#fff" d="M13 48c1-10 1-16 3-24C18 12 24 8 32 8s14 4 16 16c2 8 2 14 3 24l-8-5c2-8 2-14 0-20-7-3-15-3-22 0-2 6-2 12 0 20z" /><path fill="none" stroke="#1f130d" strokeWidth="2.600" d="M19 18c8-4 18-4 26 0M19 21.500c8-4 18-4 26 0" /></>,
  tagelmust: <><path fill="#27519c" d="M15 26c-2-13 7-19 17-19s19 6 17 19c-9-5-25-5-34 0" /><path fill="none" stroke="#16336b" strokeWidth="1.800" d="M17 20c9-7 21-7 30-3M22 11c8 0 19 4 25 11" /><path fill="#27519c" d="M17 33c9 4 21 4 30 0 1 10-1 18-15 20-14-2-16-10-15-20" /><path fill="none" stroke="#16336b" strokeWidth="1.500" d="M19 39c8 4 18 4 26 0M21 45c7 3 15 3 22 0" /></>,
  cap: <><path fill="#c93a2e" d="M18 22c0-10 6-14 14-14s14 4 14 14z" /><path fill="#8f1f17" d="M16 21h32c5 1 6 4 4 5-9-3-24-3-36-1z" /><circle cx="32" cy="8.500" r="1.600" fill="#8f1f17" /></>,
  bald: <path fill="#8b857d" d="M18 32c-2-4-1-8 1-10l2 3v6zM46 32c2-4 1-8-1-10l-2 3v6z" />,
  short: <path fill="#1b120d" d="M18 27c-2-13 5-18 14-18s16 5 14 18l-3-7c-7-2-15-2-22 0z" />,
  beanie: <><path fill="#1f5f86" d="M18 21c0-9 5-14 14-14s14 5 14 14z" /><rect x="16" y="18" width="32" height="6.500" rx="3" fill="#2f86b8" /></>,
  fedora: <><path fill="#241c1a" d="M20 19c1-9 4-12 8-10 3 1.500 5 1.500 8 0 4-2 7 1 8 10z" /><path fill="#a3211c" d="M20 16.500h24V20H20z" /><path fill="#241c1a" d="M11 20c12-2 30-2 42 0 2 4-7 5-21 5s-23-1-21-5" /></>,
}

export function Avatar({ look, label }) {
  const { bg, skin, hat, beard, tache, glasses, cloth, vest, phones } = LOOKS[look]
  const s = SKIN[skin]
  return (
    <svg className="avatar" viewBox="0 0 64 64" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <circle cx="32" cy="32" r="32" fill={bg} />
      <path fill={cloth} d="M8 53c3-7 12-9 24-9s21 2 24 9a32 32 0 0 1-48 0" />
      {vest && <path fill={vest} d="M8 53c2-5 8-7 14-8l4 18a32 32 0 0 1-18-10M56 53c-2-5-8-7-14-8l-4 18a32 32 0 0 0 18-10" />}
      <path fill={s} d="M26 38h12v8c-3 4-9 4-12 0z" />
      <path fill="#000" opacity=".14" d="M26 42c4 3 8 3 12 0v3c-4 3-8 3-12 0z" />
      <g fill={s}><circle cx="18.500" cy="30" r="3.500" /><circle cx="45.500" cy="30" r="3.500" /><path d="M19 25c0-9 5-13 13-13s13 4 13 13c0 11-4 19-13 19S19 36 19 25" /></g>
      {beard && <path fill={beard} d="M19 28c2 5 5 6 8 6 3-1.500 7-1.500 10 0 3 0 6-1 8-6 0 11-4 19-13 19S19 39 19 28" />}
      {beard ? <path fill="#c4705c" d="M28 37.500c2-1 6-1 8 0-2 2.500-6 2.500-8 0" /> : <path fill="none" stroke="#5a2a1c" strokeWidth="1.800" strokeLinecap="round" d="M28 38c2 2 6 2 8 0" />}
      {tache && <path fill={tache} d="M32 34c-3-1.500-7 0-8 3 3 .500 6 0 8-1.500 2 1.500 5 2 8 1.500-1-3-5-4.500-8-3" />}
      <g fill="#1f130d"><circle cx="26.500" cy="28" r="1.900" /><circle cx="37.500" cy="28" r="1.900" /></g>
      <path stroke={beard ?? tache ?? '#22150e'} strokeWidth="1.800" strokeLinecap="round" d="M23.500 24.500c2-1.300 4-1.300 5.500-.500M35 24c1.500-.800 3.500-.800 5.500.500" fill="none" />
      <path fill="#000" opacity=".16" d="M32 28l2.500 5h-4z" />
      {HATS[hat]}
      {glasses && <g fill={glasses === 'dark' ? '#0d0b0b' : 'rgb(255 255 255 / 0.35)'} stroke="#0d0b0b" strokeWidth="1.600"><rect x="21.500" y="24.500" width="9.500" height="7.500" rx="3" /><rect x="33" y="24.500" width="9.500" height="7.500" rx="3" /><path d="M31 27h2" /></g>}
      {phones && <><path fill="none" stroke="#e9b860" strokeWidth="3" d="M17 28c-1-26 31-26 30 0" /><rect x="13.500" y="26" width="6" height="10" rx="3" fill="#e9b860" /><rect x="44.500" y="26" width="6" height="10" rx="3" fill="#e9b860" /></>}
    </svg>
  )
}

const NAMES = { shanna: 'بالشنّة', turban: 'بالعمامة', shades: 'بنظارة سوداء', officer: 'بقبعة ضابط', sheikh: 'بالغترة', tuareg: 'باللثام', coach: 'بقبعة رياضية', uncle: 'بشارب ونظارة', gamer: 'بسماعات', sailor: 'بقبعة صوف', agent: 'بقبعة تحرٍّ', kid: 'بشعر مجعد' }

/** زر بصورتي الحالية يفتح بقية الصور. */
export function AvatarPicker({ value, onPick }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="picker">
      <button type="button" className="mine" aria-expanded={open} aria-label="غيّر صورتك" onClick={() => setOpen(!open)}><Avatar look={value} /></button>
      {open && (
        <div className="looks" role="group" aria-label="اختر صورتك">
          {AVATARS.map((look) => (
            <button key={look} type="button" aria-pressed={look === value} aria-label={NAMES[look]} onClick={() => { onPick(look); setOpen(false) }}><Avatar look={look} /></button>
          ))}
        </div>
      )}
    </div>
  )
}
