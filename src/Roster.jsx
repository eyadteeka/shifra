import { TEAMS } from './teams.js'
import { remaining } from './game.js'
import { isFull } from './access.js'
import { Avatar, avatarOf } from './Avatar.jsx'

/** manage: يفتح خيارات اللاعب للمشرف. */
export function Name({ p, me, host, manage }) {
  const tag = [p.id === me.id && 'أنت', p.id === host && 'المشرف'].filter(Boolean).join('، ')
  const face = (
    <>
      <Avatar look={avatarOf(p)} />
      <span>{p.name}{tag && <small>{tag}</small>}</span>
    </>
  )
  return (
    <li className={`who${p.online ? '' : ' away'}`} title={p.online ? undefined : 'غير متصل'}>
      {manage && p.id !== me.id ? <button type="button" className="who pick" aria-label={`خيارات ${p.name}`} onClick={() => manage(p.id)}>{face}</button> : face}
    </li>
  )
}

/** لوحة فريق: القائد واللاعبون وأزرار الانضمام. sawKey: من رأى المفتاح لا يرجع لاعبًا في اللعبة نفسها. */
export function TeamPanel({ team, state, players, me, room, sawKey, canHost, manage }) {
  const { key, name } = TEAMS[team]
  const mates = players.filter((p) => p.team === team)
  const leads = mates.filter((p) => p.role === 'lead')
  const guessers = mates.filter((p) => p.role === 'guess')
  const playing = state.phase !== 'lobby'
  const out = state.out.includes(team)
  // وسط اللعبة ينضم المتفرجون فقط، ولا ينتقل لاعب بين الفرق.
  const midGame = state.phase === 'play'
  // والفريق الخارج يبقى كما هو: لا يصير أحد لاعبيه قائدًا ليرى المفتاح.
  // المشرف قد يمنع اللاعبين من اختيار فرقهم، وحد العدد يمنع دخول فريق مكتمل.
  const mayMove = (state.settings.free ?? true) || canHost
  const full = me.team !== team && isFull(state, players, team)
  const mayLead = !full && (mayMove || (midGame && me.team === team)) && (!midGame || (!out && (me.team === team || me.team == null)))
  const mayGuess = !full && mayMove && (!midGame || (!out && me.team == null && !sawKey))
  const sit = (role) => room.updateMe({ team, role })
  const cls = ['team', `t-${key}`, playing && state.phase === 'play' && state.turn === team && 'now', out && 'out'].filter(Boolean).join(' ')

  return (
    <section className={cls} aria-label={`الفريق ${name}`}>
      <header>
        <i className="bust" aria-hidden="true" />
        {playing && !out && <Count state={state} team={team} />}
        <h2>{name}</h2>
        {out && <span className="tag">خرج</span>}
      </header>
      <div className="role lead">
        <h3>القائد</h3>
        <ul>
          {leads.map((p) => <Name key={p.id} p={p} me={me} host={state.host} manage={manage} />)}
          {!leads.some((p) => p.online) && (mayLead ? <Seat onClick={() => sit('lead')}>كن القائد</Seat> : !leads.length && <li className="none">لا أحد بعد</li>)}
        </ul>
      </div>
      <div className="role">
        <h3>اللاعبون</h3>
        <ul>
          {guessers.map((p) => <Name key={p.id} p={p} me={me} host={state.host} manage={manage} />)}
          {!(me.team === team && me.role === 'guess') && mayGuess ? <Seat onClick={() => sit('guess')}>انضم لاعبًا</Seat> : !guessers.length && <li className="none">لا أحد بعد</li>}
        </ul>
        {full && !midGame && <p className="full">اكتمل الفريق</p>}
      </div>
    </section>
  )
}

/** مقعد فارغ: على هيئة اسم لاعب، ولمسه يجلسك فيه. */
const Seat = ({ onClick, children }) => <li><button type="button" className="seat" onClick={onClick}><i aria-hidden="true">+</i>{children}</button></li>

/** ما بقي للفريق، على ورقة بلون بطاقاته: تربط الفريق الأحمر ببطاقاته البرتقالية. */
const Count = ({ state, team }) => <span className={`count tile-${TEAMS[team].key}`}><b>{remaining(state, team)}</b><small>باقي</small></span>

export const cardText = (state, team, me) =>
  [`الفريق ${TEAMS[team].name}`, state.out.includes(team) ? 'خرج' : `باقي ${remaining(state, team)}`, state.phase === 'play' && state.turn === team && 'الدور له', me.team === team && (me.role === 'lead' ? 'أنت قائده' : 'أنت لاعب فيه')].filter(Boolean).join(' ')

/** الفريق مصغرًا على الهاتف: الباقي له، ودوري فيه، وقائده ولاعبوه. */
export function TeamCard({ team, state, players, me }) {
  const { key, name } = TEAMS[team]
  const out = state.out.includes(team)
  const mine = me.team === team
  const mates = players.filter((p) => p.team === team)
  const lead = mates.find((p) => p.role === 'lead')
  const crew = mates.filter((p) => p.role === 'guess')
  const shown = crew.length > 4 ? crew.slice(0, 3) : crew
  const cls = ['card', `t-${key}`, state.phase === 'play' && state.turn === team && 'now', mine && 'mine', out && 'out'].filter(Boolean).join(' ')
  return (
    <span className={cls}>
      <i className="bust" />
      <span className="title">
        {!out && <Count state={state} team={team} />}
        <span>{name}{(out || mine) && <small className="tag">{out ? 'خرج' : me.role === 'lead' ? 'أنت القائد' : 'أنت لاعب'}</small>}</span>
      </span>
      <span className="crew lead">{lead ? <Mate p={lead} /> : 'بلا قائد'}</span>
      <span className="crew">{shown.map((p) => <Mate key={p.id} p={p} />)}{crew.length > shown.length && <em>+{crew.length - shown.length}</em>}</span>
    </span>
  )
}

const Mate = ({ p }) => <span className={`mate${p.online ? '' : ' away'}`}><Avatar look={avatarOf(p)} /><span>{p.name}</span></span>
