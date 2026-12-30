import { TEAMS } from './teams.js'
import { remaining } from './game.js'
import { Avatar, avatarOf } from './Avatar.jsx'

export const Name = ({ p, me }) => (
  <li className={`who${p.online ? '' : ' away'}`} title={p.online ? undefined : 'غير متصل'}>
    <Avatar look={avatarOf(p)} />
    <span>{p.name}{p.id === me.id && <small> أنت</small>}</span>
  </li>
)

/** لوحة فريق: القائد واللاعبون وأزرار الانضمام. sawKey: من رأى المفتاح لا يرجع لاعبًا في اللعبة نفسها. */
export function TeamPanel({ team, state, players, me, room, sawKey }) {
  const { key, name } = TEAMS[team]
  const mates = players.filter((p) => p.team === team)
  const leads = mates.filter((p) => p.role === 'lead')
  const guessers = mates.filter((p) => p.role === 'guess')
  const playing = state.phase !== 'lobby'
  const out = state.out.includes(team)
  // وسط اللعبة ينضم المتفرجون فقط، ولا ينتقل لاعب بين الفرق.
  const midGame = state.phase === 'play'
  // والفريق الخارج يبقى كما هو: لا يصير أحد لاعبيه قائدًا ليرى المفتاح.
  const mayLead = !midGame || (!out && (me.team === team || me.team == null))
  const mayGuess = !midGame || (!out && me.team == null && !sawKey)
  const sit = (role) => room.updateMe({ team, role })
  const cls = ['team', `t-${key}`, playing && state.phase === 'play' && state.turn === team && 'now', out && 'out'].filter(Boolean).join(' ')

  return (
    <section className={cls} aria-label={`الفريق ${name}`}>
      <i className="bust" aria-hidden="true" />
      <header>
        <h2>{name}</h2>
        {playing && (out ? <span className="outtag">خرج</span> : <strong className="left">{remaining(state, team)}</strong>)}
      </header>
      <div className="role">
        <h3>القائد</h3>
        <ul>{leads.map((p) => <Name key={p.id} p={p} me={me} />)}</ul>
        {!leads.some((p) => p.online) && mayLead && (
          <button className="btn small" onClick={() => sit('lead')}>كن القائد</button>
        )}
      </div>
      <div className="role">
        <h3>اللاعبون</h3>
        <ul>{guessers.map((p) => <Name key={p.id} p={p} me={me} />)}</ul>
        {!(me.team === team && me.role === 'guess') && mayGuess && (
          <button className="btn small" onClick={() => sit('guess')}>انضم لاعبًا</button>
        )}
      </div>
    </section>
  )
}
