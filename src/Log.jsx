import { UNLIMITED } from './game.js'
import { rounds } from './history.js'
import { TEAMS, kindClass, kindName } from './teams.js'

export const countText = (n) => (n === UNLIMITED ? '∞' : n)

const Word = ({ e }) => <b className={`word tile-${kindClass(e.k)}`} aria-label={`${e.w}، ${kindName(e.k)}`}>{e.w}</b>

const noteFor = (e) =>
  e.t === 'out' ? `خرج الفريق ${TEAMS[e.team].name}` : e.t === 'time' ? 'انتهى الوقت' : `${e.by} تخطى الدور`

const Head = ({ round: { team, clue } }) => (
  <>
    <i className={`dot t-${TEAMS[team].key}`} role="img" aria-label={`الفريق ${TEAMS[team].name}`} />
    {clue ? <b className="said">{clue.w} <span>{countText(clue.n)}</span></b> : <b className="said">{TEAMS[team].name}</b>}
  </>
)

/** السجل كاملًا: كل دور تحت تلميحه، والأحدث فوق. */
export function Log({ log }) {
  return (
    <section className={`log${log.length ? '' : ' empty'}`} tabIndex={log.length ? 0 : undefined} aria-label="سجل المباراة">
      <h3>السجل</h3>
      {!log.length && <p>يبدأ مع أول تلميح.</p>}
      <ol>
        {rounds(log).map((round, i) => (
          <li key={i} className="round">
            <p><Head round={round} />{round.clue && <small>{round.clue.by}</small>}</p>
            {round.events.map((e, j) => e.t === 'reveal'
              ? <p key={j} className="pick"><Word e={e} /><small>{e.by}</small></p>
              : <p key={j} className={e.t === 'out' ? 'alert' : 'aside'}>{noteFor(e)}</p>)}
          </li>
        )).reverse()}
      </ol>
    </section>
  )
}

/** آخر الأدوار، سطر لكل دور. لمسه يفتح السجل كاملًا. */
export function LogStrip({ log, onOpen }) {
  if (!log.length) return <p className="strip empty">يبدأ السجل مع أول تلميح</p>
  return (
    <div className="strip">
      <button type="button" aria-label="افتح السجل والفرق" onClick={onOpen}>
        {rounds(log).slice(-6).reverse().map((round, i) => (
          <span key={i} className="line">
            <Head round={round} />
            {round.events.map((e, j) => e.t === 'reveal' ? <Word key={j} e={e} /> : <small key={j}>{e.t === 'out' ? 'خرج' : e.t === 'time' ? 'انتهى الوقت' : 'تخطى'}</small>)}
          </span>
        ))}
      </button>
    </div>
  )
}
