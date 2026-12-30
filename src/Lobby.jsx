import { LAYOUTS, TEAM_CHOICES, TIMERS, randomSeats, startGame } from './game.js'
import { TEAMS } from './teams.js'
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

export function Lobby({ room, state, players, me, canHost, onLeave }) {
  const [copied, share] = useShare()
  const { teams, timer } = state.settings
  const layout = LAYOUTS[teams]
  const list = Array.from({ length: teams }, (_, i) => i)
  const online = players.filter((p) => p.online)
  const waiting = online.filter((p) => p.team == null)
  const missing = list.filter((t) => !['lead', 'guess'].every((r) => online.some((p) => p.team === t && p.role === r)))
  const set = (patch) => room.dispatch((s) => ({ ...s, settings: { ...s.settings, ...patch } }))
  const mix = () =>
    room.dispatch((s) => ({ ...s, assign: { id: Math.random().toString(36).slice(2), seats: randomSeats(online.map((p) => p.id), teams) } }))

  return (
    <main className="lobby">
      <header className="top">
        <Brand />
        <button className="btn quiet" onClick={onLeave}>اخرج</button>
      </header>

      <div className="lobby-grid">
        <section className="setup">
          <div className="invite">
            <Qr />
            <div>
              <p>رمز الغرفة</p>
              <bdi className="code big">{room.code}</bdi>
              <button className="btn" onClick={share}>{copied ? 'نُسخ الرابط' : 'شارك الرابط'}</button>
            </div>
          </div>

          <div className="whoami">
            <AvatarPicker value={avatarOf(me)} onPick={(avatar) => { write(localStorage, 'shifra:avatar', avatar); room.updateMe({ avatar }) }} />
            <p><b>{me.name}</b><br />المس صورتك لتغييرها</p>
          </div>

          <fieldset disabled={!canHost}>
            <legend>عدد الفرق</legend>
            <div className="seg">
              {TEAM_CHOICES.map((n) => (
                <button key={n} type="button" aria-pressed={teams === n} onClick={() => set({ teams: n })}>{COUNT[n]}</button>
              ))}
            </div>
            <p className="deck">{layout.cards} بطاقة، منها {BLACKS[layout.black]}</p>
          </fieldset>

          <fieldset disabled={!canHost}>
            <legend>وقت كل دور</legend>
            <div className="seg">
              {TIMERS.map((t) => (
                <button key={t} type="button" aria-pressed={timer === t} onClick={() => set({ timer: t })}>{t ? `${t} ث` : 'مفتوح'}</button>
              ))}
            </div>
          </fieldset>

          {canHost ? (
            <>
              <button className="btn main" onClick={() => begin(room)}>ابدأ اللعبة</button>
              <button className="btn" onClick={mix}>وزّع اللاعبين عشوائيًا</button>
              {missing.length > 0 && (
                <p className="note">ينقص {missing.map((t) => `الفريق ${TEAMS[t].name}`).join(' و')} قائد أو لاعب.</p>
              )}
            </>
          ) : (
            <p className="note">اختر فريقك، وصاحب الغرفة يبدأ اللعبة.</p>
          )}
        </section>

        <div className={`teams n${teams}`}>
          {list.map((t) => <TeamPanel key={t} team={t} state={state} players={players} me={me} room={room} />)}
          {waiting.length > 0 && (
            <section className="watchers">
              <h3>لم يختاروا فريقًا</h3>
              <ul>{waiting.map((p) => <Name key={p.id} p={p} me={me} />)}</ul>
            </section>
          )}
        </div>
      </div>
    </main>
  )
}
