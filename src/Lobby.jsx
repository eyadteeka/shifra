import { useState } from 'react'
import { CAPS, LAYOUTS, TEAM_CHOICES, TIMERS, randomSeats, startGame } from './game.js'
import { assignSeats, knocking, missingRoles } from './access.js'
import { RoomSettings, Sheet } from './Host.jsx'
import { useWide } from './screen.js'
import { TEAMS, missingText } from './teams.js'
import { read, write } from './identity.js'
import { TeamPanel, Name } from './Roster.jsx'
import { Qr, useShare } from './Share.jsx'
import { Brand } from './Brand.jsx'
import { AvatarPicker, avatarOf } from './Avatar.jsx'

const COUNT = { 2: 'فريقان', 3: '3 فرق', 4: '4 فرق' }
const BLACKS = { 1: 'واحدة سوداء', 2: 'بطاقتان سوداوان', 3: '3 بطاقات سوداء' }

/** لعبة جديدة بكلمات لم تظهر مؤخرًا على جهاز من بدأها. */
export function begin(room) {
  room.dispatch((s) => {
    const used = read(localStorage, 'shifra:used', [])
    const next = startGame(s, { avoid: used })
    write(localStorage, 'shifra:used', [...used, ...next.cards.map((c) => c.w)].slice(-270))
    return next
  })
}

export function Lobby({ room, state, players, everyone, me, canHost, ready, manage, onLeave }) {
  const [copied, share] = useShare()
  const [qr, setQr] = useState(false)
  const wide = useWide()
  const { teams, timer, start = null, cap = 0, free = true } = state.settings
  const layout = LAYOUTS[teams]
  const list = Array.from({ length: teams }, (_, i) => i)
  const online = players.filter((p) => p.online)
  const waiting = online.filter((p) => p.team == null)
  const missing = missingRoles(players, teams)
  const set = (patch) => room.dispatch((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
  const mix = () =>
    room.dispatch((s) => assignSeats(s, randomSeats(online.map((p) => p.id), teams, cap)))

  const rules = [COUNT[teams], timer ? `${timer} ثانية للدور` : 'بلا وقت للدور', start != null && `يبدأ ${TEAMS[start].name}`, cap > 0 && `${cap} في الفريق كحد أقصى`].filter(Boolean).join('، ')

  return (
    <main className="lobby">
      <header className="top">
        <AvatarPicker value={avatarOf(me)} onPick={(avatar) => { write(localStorage, 'shifra:avatar', avatar); room.updateMe({ avatar }) }} />
        <Brand />
        <button className="btn quiet" onClick={onLeave}>اخرج</button>
      </header>

      <section className="invite">
        {wide && <Qr />}
        <p>رمز الغرفة<bdi className="code big">{room.code}</bdi></p>
        {!wide && <button className="btn" onClick={() => setQr(true)}>QR</button>}
        <button className="btn" onClick={share}>{copied ? 'نُسخ الرابط' : 'شارك الرابط'}</button>
      </section>

      <div className={`teams n${teams}`}>
        {list.map((t) => <TeamPanel key={t} team={t} state={state} players={players} me={me} room={room} canHost={canHost} manage={manage} />)}
        {waiting.length > 0 && (
          <section className="watchers">
            <h3>لم يختاروا فريقًا</h3>
            <ul>{waiting.map((p) => <Name key={p.id} p={p} me={me} host={state.host} manage={manage} />)}</ul>
          </section>
        )}
      </div>

      {/* من لا يملك تغيير الإعدادات يقرؤها سطرًا، ولا يرى أزرارًا لا تعمل. */}
      {canHost ? (
        <details className="more" onToggle={(e) => e.currentTarget.open && e.currentTarget.scrollIntoView({ behavior: 'smooth' })}>
          <summary><span>الإعدادات<small>{rules}</small></span>{knocking(state, everyone).length > 0 && <span className="badge">{knocking(state, everyone).length} ينتظر الدخول</span>}</summary>
          <fieldset>
            <legend>عدد الفرق</legend>
            <div className="seg">
              {TEAM_CHOICES.map((n) => (
                <button key={n} type="button" aria-pressed={teams === n} onClick={() => set({ teams: n, start: start < n ? start : null })}>{COUNT[n]}</button>
              ))}
            </div>
            <p className="deck">{layout.cards} بطاقة، منها {BLACKS[layout.black]}</p>
          </fieldset>

          <fieldset>
            <legend>وقت كل دور</legend>
            <div className="seg">
              {TIMERS.map((t) => (
                <button key={t} type="button" aria-pressed={timer === t} onClick={() => set({ timer: t })}>{t ? `${t} ث` : 'مفتوح'}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>من يبدأ</legend>
            <div className="seg">
              {[null, ...list].map((t) => (
                <button key={t ?? 'any'} type="button" aria-pressed={start === t} onClick={() => set({ start: t })}>{t == null ? 'عشوائي' : TEAMS[t].name}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>أقصى عدد للفريق مع قائده</legend>
            <div className="seg">
              {CAPS.map((n) => (
                <button key={n} type="button" aria-pressed={cap === n} onClick={() => set({ cap: n })}>{n || 'بلا حد'}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>من يختار الفرق</legend>
            <div className="seg">
              {[[true, 'كل لاعب لنفسه'], [false, 'المشرف فقط']].map(([v, label]) => (
                <button key={label} type="button" aria-pressed={free === v} onClick={() => set({ free: v })}>{label}</button>
              ))}
            </div>
          </fieldset>
          <RoomSettings room={room} state={state} everyone={everyone} />
          <p className="note">المس اسم أي لاعب لتنقله أو تخرجه.</p>
        </details>
      ) : <p className="rules">{rules}. {layout.cards} بطاقة، منها {BLACKS[layout.black]}.</p>}

      <footer className="start">
        {canHost ? (
          <>
            {missing.length > 0 && <p className="note">ينقص {missingText(missing)}.</p>}
            <button className="btn main" disabled={!ready || missing.length > 0} onClick={() => begin(room)}>ابدأ اللعبة</button>
            <button className="btn" onClick={mix}>وزّع عشوائيًا</button>
          </>
        ) : (
          <p className="note">{me.team != null ? 'أنت جاهز. المشرف يبدأ اللعبة.' : free ? 'اختر فريقك، والمشرف يبدأ اللعبة.' : 'المشرف يوزّع الفرق ويبدأ اللعبة.'}</p>
        )}
      </footer>

      {qr && <Sheet label="رمز QR" className="scan" onClose={() => setQr(false)}><Qr /><bdi className="code big">{room.code}</bdi></Sheet>}
    </main>
  )
}
