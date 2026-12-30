import { useState } from 'react'
import { cleanCode } from './room.js'
import { read, write } from './identity.js'
import { AVATARS, AvatarPicker } from './Avatar.jsx'
import { Brand } from './Brand.jsx'

export function Home({ code, onEnter, onForget }) {
  const [name, setName] = useState(() => read(localStorage, 'shifra:name', ''))
  const [avatar, setAvatar] = useState(() => read(localStorage, 'shifra:avatar') ?? AVATARS[Math.floor(Math.random() * AVATARS.length)])
  const [typed, setTyped] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const go = async (target) => {
    if (!name.trim()) return setError('اكتب اسمك أولًا')
    if (target !== undefined && target.length !== 6) return setError('رمز الغرفة ستة أحرف وأرقام')
    setBusy(true)
    write(localStorage, 'shifra:avatar', avatar)
    await onEnter(name.trim(), target)
  }

  return (
    <main className="home">
      <div className="vista" aria-hidden="true"><i className="castle" /><i className="palm" /><i className="palm far" /><i className="dunes" /></div>
      <h1><Brand /></h1>
      <p className="tagline">كلمة واحدة تكشف بطاقات فريقك. لفريقين أو ثلاثة.</p>
      <p className="unofficial">نسخة عربية غير رسمية</p>

      <form className="entry" onSubmit={(e) => { e.preventDefault(); go(code || (typed ? typed : undefined)) }}>
        <label htmlFor="name">اسمك</label>
        <div className="whoami">
          <AvatarPicker value={avatar} onPick={setAvatar} />
          <input id="name" value={name} maxLength={16} autoComplete="nickname" onChange={(e) => { setName(e.target.value); setError('') }} />
        </div>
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
