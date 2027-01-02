import { useEffect, useRef, useState } from 'react'
import { BLACK, UNLIMITED, clueProblem, endTurn, giveClue, mayAct, reveal, toLobby, visibleCards } from './game.js'
import { TEAMS, kindClass, kindName, missingText, triesText, wordSpan } from './teams.js'
import { knocking, missingRoles } from './access.js'
import { readSeat, saveSeat } from './identity.js'
import { Log, countText } from './Log.jsx'
import { Name, TeamCard, TeamPanel, cardText } from './Roster.jsx'
import { MatchMenu, Sheet } from './Host.jsx'
import { useKeyboardInset, useWide } from './screen.js'
import { useShare } from './Share.jsx'
import { Brand } from './Brand.jsx'
import { Avatar, avatarOf } from './Avatar.jsx'
import { begin } from './Lobby.jsx'
import { cuesFor, play } from './sound.js'
import { Laugh } from './Laugh.jsx'

/** عنوان وجملة لهذا اللاعب في هذه اللحظة: لمن الدور، وماذا يفعل الآن. */
function hintFor(state, me, canHost) {
  const team = TEAMS[over(state) ? state.winner : state.turn].name
  if (over(state)) return [`فاز الفريق ${team}`, canHost ? 'ابدأ لعبة جديدة متى شئتم' : 'المشرف يبدأ اللعبة التالية']
  const clue = state.step === 'clue'
  if (me.team !== state.turn) {
    const title = me.team != null && state.out.includes(me.team) ? 'خرج فريقك' : me.team == null ? 'أنت تتفرج' : `دور الفريق ${team}`
    return [title, clue ? `قائد ${team} يفكر في تلميح` : `الفريق ${team} يخمّن`]
  }
  if (me.role === 'lead') return clue ? ['دورك يا قائد', 'المس بطاقاتك ثم اكتب التلميح'] : ['دور فريقك', 'فريقك يخمّن الآن']
  return clue ? ['دور فريقك', 'انتظر تلميح قائدك'] : ['دورك', 'اختر كلمة ثم اكشفها']
}
const over = (state) => state.phase === 'over'

/** عدّاد الدور. يبدأ من لحظة وصول الدور إلى هذا الجهاز، فلا يتأثر باختلاف الساعات. */
function useCountdown(state, room, mayEnforce) {
  const { timer } = state.settings
  const step = state.phase === 'play' && timer ? `${state.gameId}:${state.turnNo}:${state.step}` : null
  const seen = useRef({ step: undefined, at: 0, live: false })
  const [left, setLeft] = useState(null)

  useEffect(() => {
    if (!step) return setLeft(null)
    const now = Date.now()
    const live = seen.current.step !== undefined || Math.abs(now - state.stepAt) < 3000
    seen.current = { step, live, at: live ? now : Math.min(now, Math.max(state.stepAt, now - timer * 1000)) }
    const tick = () => {
      const rest = Math.ceil((seen.current.at + timer * 1000 - Date.now()) / 1000)
      setLeft(Math.max(0, rest))
      if (rest <= 0 && seen.current.live && mayEnforce) {
        room.dispatch((s) => (`${s.gameId}:${s.turnNo}:${s.step}` === step ? endTurn(s, { reason: 'time' }) : null))
      }
    }
    tick()
    const t = setInterval(tick, 500)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, timer, mayEnforce, room])
  return left
}

/** يُسمع كل جهاز ما استجد في السجل. من دخل متأخرًا لا يسمع ما فاته. */
function useSounds(state, myTeam) {
  const seen = useRef(null)
  const { gameId, phase, winner, log } = state
  useEffect(() => {
    const before = seen.current
    seen.current = { gameId, phase, count: log.length }
    if (before?.gameId !== gameId) return log.length === 0 ? play('deal') : undefined
    if (log.length <= before.count) return
    const ended = phase === 'over' && before.phase !== 'over'
    for (const [name, delay] of cuesFor(log.slice(before.count), { ended, winner, myTeam })) play(name, delay)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, phase, log.length])
}

export function Table({ room, state, players, everyone, me, canHost, ready, manage, onLeave }) {
  // ما هو مفتوح فوق اللوح: الضبط أو الفرق والسجل.
  const [open, setOpen] = useState(null)
  const wide = useWide()
  const [copied, share] = useShare()
  const typing = useKeyboardInset()
  const { teams } = state.settings
  const ended = over(state)
  const list = Array.from({ length: teams }, (_, i) => i)

  // من رأى مفتاح الألوان في هذه اللعبة يبقى قائدًا أو متفرجًا حتى نهايتها.
  const isLead = me.role === 'lead'
  useEffect(() => {
    if (isLead && state.phase === 'play') saveSeat(room.code, room.id, { key: state.gameId })
  }, [isLead, state.phase, state.gameId, room])
  const sawKey = isLead || readSeat(room.code, room.id).key === state.gameId

  const turnKey = `${state.gameId}:${state.turnNo}`
  const myTurn = !ended && me.team === state.turn
  const canGuess = state.step === 'guess' && mayAct(state, me)
  const canClue = state.step === 'clue' && mayAct(state, me)
  // الدور يتخطاه لاعبو فريقه وحدهم. إن لم يكن أحد منهم متصلًا فالمشرف يحركه حتى لا تتوقف اللعبة.
  const stuck = !players.some((p) => p.online && p.team === state.turn && p.role === (state.step === 'clue' ? 'lead' : 'guess'))
  const canSkip = !ended && canHost && stuck
  const left = useCountdown(state, room, canHost || myTurn)

  const myMarks = me.marks?.k === turnKey ? me.marks.i : []
  const picked = myMarks.filter((i) => !state.cards[i].r).at(-1)
  const marksOn = (i) => players.filter((p) => p.team === state.turn && p.marks?.k === turnKey && p.marks.i.includes(i))
  const toggle = (i) =>
    room.updateMe({ marks: { k: turnKey, i: myMarks.includes(i) ? myMarks.filter((x) => x !== i) : [...myMarks, i] } })
  useSounds(state, me.team)
  // ما يقصده القائد بتلميحه. يبقى على جهازه وحده: نشره يكشف بطاقاته لكل اللاعبين.
  const [plan, setPlan] = useState({ k: null, i: [] })
  const planned = isLead && plan.k === turnKey ? plan.i : []
  const togglePlan = (i) => setPlan({ k: turnKey, i: planned.includes(i) ? planned.filter((x) => x !== i) : [...planned, i] })
  // حركات اللاعبين مربوطة بهذا الدور، فلا تُنفَّذ في دور لاحق إن أُعيدت.
  const move = (change) => room.dispatch((s) => (`${s.gameId}:${s.turnNo}` === turnKey ? change(s) : null), { retry: true })
  const show = (i) => move((s) => reveal(s, { team: me.team, role: me.role, index: i, by: me.name }))
  const missing = missingRoles(players, teams)
  const hint = hintFor(state, me, canHost)

  const tint = TEAMS[ended ? state.winner : state.turn].key
  const watchers = players.filter((p) => p.online && p.team == null)
  // لوحة الفرق تغطي اللوح، فتُغلق وحدها حين يأتي دوري أو أنضم إلى فريق.
  const mustPlay = canGuess || canClue
  useEffect(() => setOpen((now) => (now === 'teams' ? null : now)), [mustPlay, me.team, me.role])
  const waiting = canHost ? knocking(state, everyone).length : 0
  const roster = (
    <div className={`teams n${teams}`}>
      {list.map((t) => <TeamPanel key={t} team={t} state={state} players={players} me={me} room={room} sawKey={sawKey} canHost={canHost} manage={manage} />)}
      {watchers.length > 0 && (
        <section className="watchers"><h3>يتفرجون</h3><ul>{watchers.map((p) => <Name key={p.id} p={p} me={me} host={state.host} manage={manage} />)}</ul></section>
      )}
    </div>
  )

  return (
    <main className={`table n${teams} t-${tint}${ended ? ' over' : ''}${typing ? ' typing' : ''}`} style={typing ? { '--seen': `${typing.height}px`, '--from': `${typing.top}px` } : undefined}>
      <header className="top">
        <button className="btn quiet room" aria-label={`رمز الغرفة ${room.code}، شارك الرابط`} onClick={share}>{copied ? 'نُسخ الرابط' : <><bdi className="code">{room.code}</bdi><Copy /></>}</button>
        <Brand />
        <button className="btn quiet gear" aria-label={waiting ? `الضبط، ${waiting} ينتظر الدخول` : 'الضبط'} onClick={() => setOpen('menu')}><Gear />{waiting > 0 && <span className="badge">{waiting}</span>}</button>
      </header>

      {wide ? roster : (
        <button className={`cards n${teams}`} aria-label={`الفرق والسجل. ${list.map((t) => cardText(state, t, me)).join('، ')}`} aria-haspopup="dialog" onClick={() => setOpen('teams')}>
          {list.map((t) => <TeamCard key={t} team={t} state={state} players={players} me={me} />)}
        </button>
      )}

      {/* بين الفريقين: التلميح وعدده وما بقي من محاولات ووقت */}
      <div className="status" aria-live="polite">
        {state.clue ? (
          <div key={turnKey} className="clue">
            <strong style={{ '--len': wordSpan(state.clue.w) }}><span>{state.clue.w}</span></strong>
            <p className="tries"><b aria-label={`العدد ${countText(state.clue.n)}`}>{countText(state.clue.n)}</b><span>{triesText(state.left)}</span></p>
          </div>
        ) : <p key={`${turnKey}:${state.step}`} className="turn">{ended ? 'فاز' : 'دور'} <b>{TEAMS[ended ? state.winner : state.turn].name}</b><span>{hint[1]}</span></p>}
        <Clock left={left} />
      </div>

      <div className={`board c${state.cards.length}`}>
        {visibleCards(state, me.role).map((c, i) => (
          <Tile key={`${state.gameId}-${i}`} card={c} index={i} known={isLead || ended} marks={c.r || ended ? [] : marksOn(i)}
            canPick={!c.r && (canGuess || (canClue && c.k === me.team))} marked={!c.r && (planned.includes(i) || myMarks.includes(i))} onMark={(i) => { play((canClue ? planned : myMarks).includes(i) ? 'unpick' : 'pick'); (canClue ? togglePlan : toggle)(i) }} />
        ))}
      </div>

      <Log log={state.log} />

      <div className={`dock${canClue ? ' asks' : ''}`}>
        {typing && <Clock left={left} />}
        {canClue && <ClueForm key={turnKey} state={state} planned={planned.length} ready={ready} onGive={(word, count) => move((s) => giveClue(s, { team: me.team, role: me.role, word, count, by: me.name }))} />}
        {/* زر الكشف هنا لا على البطاقة: لمسة ثانية بالخطأ لا تكشفها. */}
        {canGuess && (
          <>
            <button className="btn main reveal" style={picked == null ? undefined : { '--len': wordSpan(`اكشف «${state.cards[picked].w}»`) }} disabled={!ready || picked == null} onClick={() => show(picked)}>{picked == null ? 'اختر كلمة' : <><Check />اكشف «{state.cards[picked].w}»</>}</button>
            <SkipButton key={turnKey} disabled={!ready} onSkip={() => move((s) => endTurn(s, { team: me.team, role: me.role, by: me.name }))} />
          </>
        )}
        {ended && canHost && (
          <>
            <button className="btn main" disabled={!ready || missing.length > 0} onClick={() => begin(room)}>العب من جديد</button>
            <button className="btn" onClick={() => room.dispatch(toLobby)}>غيّر الفرق</button>
            {missing.length > 0 && <p className="note">للعب من جديد ينقص {missingText(missing)}.</p>}
          </>
        )}
        {canSkip && (
          <button className="btn skip" onClick={() => room.dispatch((s) => (s.turnNo === state.turnNo ? endTurn(s, { reason: 'skip', by: me.name }) : null))}>تخطَّ دور {TEAMS[state.turn].name}</button>
        )}
        <div className="hint"><Lamp /><p><b>{hint[0]}</b><span>{hint[1]}</span></p></div>
        {!wide && me.team == null && !ended && <button className="btn" onClick={() => setOpen('teams')}>انضم إلى فريق</button>}
        {!wide && teams > 2 && <button className="btn history" aria-label="الفرق والسجل" onClick={() => setOpen('teams')}><List /></button>}
      </div>

      <Spotlight state={state} />
      <Laugh state={state} />

      {!wide && open === 'teams' && <Sheet label="الفرق والسجل" className="roster" onClose={() => setOpen(null)}>{roster}<Log log={state.log} /></Sheet>}
      {open === 'menu' && <MatchMenu room={room} state={state} everyone={everyone} canHost={canHost} missing={missing} onLeave={onLeave} onRestart={() => begin(room)} onClose={() => setOpen(null)} />}
    </main>
  )
}

const Gear = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <circle cx="12" cy="12" r="6" strokeWidth="3.4" />
    <circle cx="12" cy="12" r="9" strokeWidth="3.2" strokeLinecap="butt" strokeDasharray="3.534" />
  </svg>
)

const Icon = ({ children }) => <svg className="icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{children}</svg>
const Copy = () => <Icon><path d="M9 3h7l4 4v9H9zM5 8v13h10" /></Icon>
const Check = () => <Icon><path d="M4 13l5 5L20 6" strokeWidth="3.4" /></Icon>
const Lamp = () => <Icon><path d="M9 17c0-3-3-4-3-8a6 6 0 0 1 12 0c0 4-3 5-3 8zM10 21h4" /></Icon>
const List = () => <Icon><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></Icon>
const Watch = () => <Icon><circle cx="12" cy="14" r="7.500" /><path d="M12 14v-4M10 2.500h4M18.500 6l1.500 1.500" /></Icon>

const Clock = ({ left }) =>
  left != null && <span className={`clock${left <= 10 ? ' low' : ''}`}><Watch />{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>

/** التخطي لا رجعة فيه، فيحتاج لمستين. */
function SkipButton({ disabled, onSkip }) {
  const [sure, setSure] = useState(false)
  useEffect(() => {
    if (!sure) return
    const t = setTimeout(() => setSure(false), 3000)
    return () => clearTimeout(t)
  }, [sure])
  return <button className={`btn skip${sure ? ' sure' : ''}`} disabled={disabled} onClick={() => (sure ? onSkip() : setSure(true))}>{sure ? 'نعم، أنهِ الدور' : 'تخطَّ'}</button>
}

/** كشف كبير يراه الجميع لحظة قلب البطاقة، ثم يختفي وحده. لا يظهر لمن دخل بعد الكشف. */
function Spotlight({ state }) {
  const count = state.log.filter((e) => e.t === 'reveal').length
  const seen = useRef({ game: state.gameId, count })
  const [card, setCard] = useState(null)
  useEffect(() => {
    const before = seen.current
    seen.current = { game: state.gameId, count }
    if (count === 0) return setCard(null)
    if (before.game !== state.gameId || count <= before.count) return
    setCard({ ...state.log.findLast((e) => e.t === 'reveal'), id: `${state.gameId}:${count}` })
    const t = setTimeout(() => setCard(null), 1700)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.gameId, count])
  if (!card) return null
  return (
    <div className="spotlight" aria-hidden="true">
      <div key={card.id} className={`flip tile-${kindClass(card.k)}`}>
        {card.k === BLACK && <i />}
        <b>{card.w}</b>
        <span>{card.k === BLACK ? 'بطاقة سوداء' : kindName(card.k)}</span>
      </div>
    </div>
  )
}

function Tile({ card, index, known, marks, canPick, marked, onMark }) {
  const shown = card.r || known
  const cls = ['tile', card.r ? 'open' : known ? 'known' : 'shut', shown && `tile-${kindClass(card.k)}`, marked && 'marked']
  return (
    <div className={cls.filter(Boolean).join(' ')} style={{ '--i': index, '--len': wordSpan(card.w) }}>
      <button className="face" disabled={!canPick} aria-pressed={canPick ? marked : undefined}
        aria-label={`${card.w}${shown ? `، ${kindName(card.k)}` : ''}${card.r ? '، مكشوفة' : ''}`} onClick={() => onMark(index)}>
        <b>{card.w}</b>
      </button>
      {marks.length > 0 && <span className="marks">{marks.slice(0, 3).map((p) => <Avatar key={p.id} look={avatarOf(p)} label={p.name} />)}{marks.length > 3 && <small role="img" aria-label={marks.slice(3).map((p) => p.name).join('، ')}>+{marks.length - 3}</small>}</span>}
    </div>
  )
}

/** planned عدد البطاقات التي لمسها القائد. العدد يتبعها، وله أن يغيّره بيده. */
function ClueForm({ state, planned, ready, onGive }) {
  const [word, setWord] = useState('')
  const [typed, setTyped] = useState(null)
  const count = typed?.at === planned ? typed.n : String(planned || 1)
  const [error, setError] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const problem = clueProblem(state, word)
    if (problem) return setError(problem)
    onGive(word, count === UNLIMITED ? UNLIMITED : Number(count))
  }
  return (
    <form className="clueform" onSubmit={submit}>
      {error && <p className="error" role="alert">{error}</p>}
      <input aria-label="كلمة التلميح" placeholder="كلمة واحدة" value={word} maxLength={24} autoComplete="off"
        onChange={(e) => { setWord(e.target.value); setError('') }} />
      <select aria-label="عدد البطاقات" value={count} onChange={(e) => setTyped({ at: planned, n: e.target.value })}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => <option key={n}>{n}</option>)}
        <option value={UNLIMITED}>∞</option>
      </select>
      <button className="btn main" disabled={!ready}>أعطِ التلميح</button>
    </form>
  )
}
