import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { admit, isFull, kick, knocking, pardon, placePlayer, setHost, setLocked, setPass } from './access.js'
import { toLobby } from './game.js'
import { TEAMS, missingText } from './teams.js'
import { Avatar, avatarOf } from './Avatar.jsx'
import { play, setSoundOn, soundOn } from './sound.js'
import { useShare } from './Share.jsx'

/** نافذة تصعد من أسفل الهاتف. الإغلاق فوق وثابت، بعيدًا عن الأزرار الخطرة، ويرجع التركيز إلى الزر الذي فتحها. */
export function Sheet({ label, icon, className = '', onClose, children }) {
  const ref = useRef(null)
  useLayoutEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} className={`sheet ${className}`} aria-label={label} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div>
        <header>{icon}<h2>{label}</h2><button type="button" className="btn quiet x" aria-label="إغلاق" onClick={onClose}>✕</button></header>
        {children}
      </div>
    </dialog>
  )
}

/** ما يفعله المشرف بلاعب: نقله، أو تسليمه الإشراف، أو إخراجه. */
export function PlayerDialog({ player, room, state, players, onClose }) {
  const run = (change) => { room.dispatch(change); onClose() }
  const teams = Array.from({ length: state.settings.teams }, (_, t) => t)

  return (
    <Sheet label={player.name} icon={<Avatar look={avatarOf(player)} />} onClose={onClose}>
      {state.phase === 'lobby' && teams.map((t) => {
        const here = player.team === t
        const full = !here && isFull(state, players, t)
        return (
          <div key={t} className={`move t-${TEAMS[t].key}`}>
            <b>{TEAMS[t].name}{full && <small> مكتمل</small>}</b>
            {[['lead', 'قائد'], ['guess', 'لاعب']].map(([role, label]) => (
              <button key={role} className="btn small" aria-pressed={here && player.role === role} disabled={full || (here && player.role === role)}
                onClick={() => run((s) => placePlayer(s, player.id, t, role, players))}>{label}</button>
            ))}
          </div>
        )
      })}
      {player.online && player.id !== state.host && <button className="btn" onClick={() => run((s) => setHost(s, player.id))}>سلّمه الإشراف</button>}
      {player.id !== state.host && <button className="btn danger" onClick={() => run((s) => kick(s, player))}>أخرجه من الغرفة</button>}
    </Sheet>
  )
}

/** زر الضبط وقت المباراة: كل ما يوقف اللعبة أو يخرج منها هنا، بعيدًا عن لمسة خاطئة. */
export function MatchMenu({ room, state, everyone, canHost, missing, onLeave, onRestart, onClose }) {
  const [copied, share] = useShare()
  const [sound, setSound] = useState(soundOn)
  const over = state.phase === 'over'
  const ask = (question, act) => { if (over || confirm(question)) { act(); onClose() } }

  return (
    <Sheet label="الضبط" onClose={onClose}>
      <p className="row"><span>ادعُ صديقًا <bdi className="code">{room.code}</bdi></span><button type="button" className="btn" onClick={share}>{copied ? 'نُسخ الرابط' : 'شارك الرابط'}</button></p>
      <fieldset>
        <legend>الصوت على هاتفك</legend>
        <div className="seg">
          {[[true, 'مسموع'], [false, 'مكتوم']].map(([v, label]) => (
            <button key={label} type="button" aria-pressed={sound === v} onClick={() => { setSoundOn(v); setSound(v); play('pick') }}>{label}</button>
          ))}
        </div>
      </fieldset>
      {canHost && <RoomSettings room={room} state={state} everyone={everyone} />}
      {canHost && <button className="btn" disabled={missing.length > 0} onClick={() => ask('تبدأ لعبة جديدة بالفرق نفسها وتنتهي هذه؟', onRestart)}>أعد اللعبة</button>}
      {canHost && missing.length > 0 && <p className="note">للإعادة ينقص {missingText(missing)}.</p>}
      {canHost && <button className="btn" onClick={() => ask('ترجعون إلى اختيار الفرق وتنتهي هذه اللعبة؟', () => room.dispatch(toLobby))}>غيّر الفرق</button>}
      <button className="btn danger apart" onClick={onLeave}>اخرج من الغرفة</button>
    </Sheet>
  )
}

/** القفل وكلمة المرور ومن ينتظر الدخول. everyone يشمل من لم يُسمح له بعد. */
export function RoomSettings({ room, state, everyone }) {
  const [draft, setDraft] = useState(state.pass ?? '')
  useEffect(() => setDraft(state.pass ?? ''), [state.pass])
  const banned = state.banned ?? []
  const saved = draft.trim() === (state.pass ?? '')

  return (
    <div className="roomset">
      <fieldset>
        <legend>دخول لاعبين جدد</legend>
        <div className="seg">
          {[[false, 'مفتوح'], [true, 'مقفل']].map(([v, label]) => (
            <button key={label} type="button" aria-pressed={Boolean(state.locked) === v} onClick={() => room.dispatch((s) => setLocked(s, v, everyone))}>{label}</button>
          ))}
        </div>
      </fieldset>
      {knocking(state, everyone).map((p) => (
        <p key={p.id} className="row"><span>{p.name} ينتظر الدخول</span><button type="button" className="btn small" onClick={() => room.dispatch((s) => admit(s, p.id))}>أدخله</button></p>
      ))}
      <form onSubmit={(e) => { e.preventDefault(); room.dispatch((s) => setPass(s, draft, everyone)) }}>
        <label htmlFor="pass">كلمة المرور</label>
        <div className="join">
          <input id="pass" value={draft} maxLength={20} placeholder="بلا كلمة مرور" autoComplete="off" onChange={(e) => setDraft(e.target.value)} />
          <button className="btn" disabled={saved}>{saved && state.pass ? 'محفوظة' : 'احفظ'}</button>
        </div>
      </form>
      {banned.map((b) => (
        <p key={b.id} className="row"><span>أخرجتَ {b.name}</span><button type="button" className="btn small" onClick={() => room.dispatch((s) => pardon(s, b.id))}>أرجعه</button></p>
      ))}
    </div>
  )
}

/** شاشة من لم يدخل بعد. تختفي وحدها حين يسمح المشرف. */
export function Gate({ why, room, state, onLeave }) {
  const [typed, setTyped] = useState('')
  const [wrong, setWrong] = useState(false)
  return (
    <main className="wait">
      <p className="wait-title">{{ out: 'أخرجك المشرف من الغرفة', locked: 'الغرفة مقفلة', pass: 'الغرفة بكلمة مرور' }[why]}</p>
      {why === 'locked' && <p>اطلب من المشرف أن يدخلك. ستدخل تلقائيًا حين يسمح لك.</p>}
      {why === 'pass' && (
        <form className="gate" onSubmit={(e) => { e.preventDefault(); if (typed.trim() === state.pass) room.updateMe({ pass: state.pass }); else setWrong(true) }}>
          <label htmlFor="gate">كلمة المرور</label>
          <input id="gate" value={typed} autoComplete="off" autoFocus onChange={(e) => { setTyped(e.target.value); setWrong(false) }} />
          <button className="btn main">ادخل</button>
          <p className="error" role="alert">{wrong && 'كلمة المرور غير صحيحة'}</p>
        </form>
      )}
      <button className="btn" onClick={onLeave}>ارجع إلى البداية</button>
    </main>
  )
}
