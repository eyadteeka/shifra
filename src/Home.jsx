import { useState } from 'react'
import { cleanCode } from './room.js'
import { read } from './identity.js'

const ROWS = [
  [['C', 'red'], ['O', 'glaze'], ['D', 'blue'], ['E', 'yellow']],
  [['N', 'green'], ['A', 'black'], ['M', 'yellow'], ['E', 'red'], ['S', 'blue']],
]

export function Home({ code, onEnter, onForget }) {
  const [name, setName] = useState(() => read(localStorage, 'shifra:name', ''))
  const [typed, setTyped] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const go = async (target) => {
    if (!name.trim()) return setError('اكتب اسمك أولًا')
    if (target !== undefined && target.length !== 6) return setError('رمز الغرفة ستة أحرف وأرقام')
    setBusy(true)
    await onEnter(name.trim(), target)
  }

  return (
    <main className="home">
      <h1 className="wordmark" aria-label="Codenames">
        {ROWS.map((row, r) => (
          <span key={r} className="wordrow" aria-hidden="true">
            {row.map(([l, c], i) => (
              <span key={i} className={`letter tile-${c}`} style={{ '--i': r * 4 + i }}><b>{l}</b></span>
            ))}
          </span>
        ))}
      </h1>
      <p className="tagline">كلمة واحدة تكشف بطاقات فريقك. من فريقين إلى أربعة.</p>
      <p className="unofficial">نسخة عربية غير رسمية</p>

      <form className="entry" onSubmit={(e) => { e.preventDefault(); go(code || (typed ? typed : undefined)) }}>
        <label htmlFor="name">اسمك</label>
        <input id="name" value={name} maxLength={16} autoComplete="nickname" onChange={(e) => { setName(e.target.value); setError('') }} />
        {code ? (
          <>
            <button className="btn main" disabled={busy}>ادخل الغرفة <bdi className="code">{code}</bdi></button>
            <button type="button" className="btn quiet" onClick={onForget}>أنشئ غرفة أخرى</button>
          </>
        ) : (
          <>
            <button type="button" className="btn main" disabled={busy} onClick={() => go()}>أنشئ غرفة</button>
            <label htmlFor="code">أو ادخل برمز غرفة</label>
            <div className="join">
              <input id="code" className="code" dir="ltr" value={typed} autoCapitalize="characters" autoComplete="off" spellCheck="false"
                onChange={(e) => { setTyped(cleanCode(e.target.value)); setError('') }} />
              <button type="button" className="btn" disabled={busy} onClick={() => go(typed)}>ادخل</button>
            </div>
          </>
        )}
        <p className="error" role="alert">{error}</p>
      </form>
    </main>
  )
}
