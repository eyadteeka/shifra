// قواعد اللعبة: دوال صرفة تأخذ حالة وترجع حالة جديدة، أو null إن كانت الحركة غير مسموحة.
import { WORDS } from './words.js'

export const NEUTRAL = 'n'
export const BLACK = 'x'

// counts مرتبة حسب ترتيب اللعب: من يبدأ يحمل بطاقات أكثر. وما بقي من اللوح محايد.
// cols عدد الأعمدة، ويجب أن يقسم cards بلا باقٍ ليبقى اللوح مستطيلًا كاملًا.
export const LAYOUTS = {
  2: { cards: 25, cols: 5, counts: [9, 8], black: 1 },
  3: { cards: 36, cols: 6, counts: [9, 8, 8], black: 2 },
  4: { cards: 45, cols: 5, counts: [9, 8, 8, 7], black: 3 },
}
// المعروض في الغرفة. وضع الأربعة باقٍ في القواعد لكنه خارج وثيقة التصميم.
export const TEAM_CHOICES = [2, 3]

export const TIMERS = [0, 60, 90, 120, 180]
// أقصى عدد للفريق مع قائده، و0 بلا حد.
export const CAPS = [0, 2, 3, 4, 5]
export const UNLIMITED = 'inf'

export function shuffle(list, rnd = Math.random) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** توحيد الكتابة للمقارنة: بلا تشكيل ولا همزات ولا «ال» التعريف. */
export function normalize(word) {
  return word
    .trim()
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/^ال(?=..)/, '')
    .toLowerCase()
}

export function lobbyState(host) {
  return { phase: 'lobby', settings: { teams: 2, timer: 0, start: null, cap: 0, free: true }, host, cards: [], log: [], out: [] }
}

export function deal(teams, start, avoid = [], rnd = Math.random) {
  const { cards, counts, black } = LAYOUTS[teams]
  const skip = new Set(avoid)
  const fresh = shuffle(WORDS.filter((w) => !skip.has(w)), rnd)
  const words = [...fresh, ...shuffle([...skip].filter((w) => WORDS.includes(w)), rnd)].slice(0, cards)
  const kinds = []
  counts.forEach((n, i) => {
    for (let c = 0; c < n; c++) kinds.push((start + i) % teams)
  })
  for (let c = 0; c < black; c++) kinds.push(BLACK)
  while (kinds.length < cards) kinds.push(NEUTRAL)
  const mixed = shuffle(kinds, rnd)
  return words.map((w, i) => ({ w, k: mixed[i], r: false }))
}

export function startGame(state, { avoid = [], now = Date.now(), rnd = Math.random } = {}) {
  const { teams, start } = state.settings
  const turn = start != null && start < teams ? start : Math.floor(rnd() * teams)
  return {
    ...state,
    phase: 'play',
    gameId: `${now.toString(36)}${Math.floor(rnd() * 1e6).toString(36)}`,
    cards: deal(teams, turn, avoid, rnd),
    turn,
    turnNo: 1,
    step: 'clue',
    clue: null,
    left: null,
    out: [],
    winner: null,
    log: [],
    stepAt: now,
  }
}

export const toLobby = (state) => ({ ...state, phase: 'lobby', cards: [], log: [], out: [], winner: null })

export const remaining = (state, team) => state.cards.filter((c) => c.k === team && !c.r).length

export const activeTeams = (state) =>
  Array.from({ length: state.settings.teams }, (_, t) => t).filter((t) => !state.out.includes(t))

/** هل يحق لهذا اللاعب أن يلعب الآن؟ القائد وقت التلميح واللاعب وقت التخمين، ولا أحد من فريق خرج. */
export const mayAct = (state, { team, role } = {}) =>
  state.phase === 'play' &&
  state.turn === team &&
  !state.out.includes(team) &&
  role === (state.step === 'clue' ? 'lead' : 'guess')

/** البطاقات كما يحق لصاحب هذا الدور أن يراها: لون غير المكشوفة للقادة فقط حتى تنتهي اللعبة. */
export const visibleCards = (state, role) =>
  state.phase === 'over' || role === 'lead' ? state.cards : state.cards.map((c) => (c.r ? c : { ...c, k: null }))

export function clueProblem(state, word) {
  const w = word.trim()
  if (!w) return 'اكتب كلمة التلميح'
  if (/\s/.test(w)) return 'التلميح كلمة واحدة فقط'
  const n = normalize(w)
  if (state.cards.some((c) => !c.r && normalize(c.w) === n)) return 'هذه الكلمة موجودة على اللوح'
  return null
}

export function giveClue(state, { team, role, word, count, by }, now = Date.now()) {
  if (state.step !== 'clue' || !mayAct(state, { team, role })) return null
  if (clueProblem(state, word)) return null
  const open = count === UNLIMITED || count === 0
  if (!open && !(Number.isInteger(count) && count >= 1 && count <= 9)) return null
  const clue = { w: word.trim(), n: count }
  return {
    ...state,
    step: 'guess',
    clue,
    left: open ? null : count + 1,
    stepAt: now,
    log: [...state.log, { t: 'clue', team, by, ...clue }],
  }
}

function passTurn(state, now) {
  const { teams } = state.settings
  let turn = state.turn
  do turn = (turn + 1) % teams
  while (state.out.includes(turn))
  return { ...state, turn, turnNo: state.turnNo + 1, step: 'clue', clue: null, left: null, stepAt: now }
}

const finish = (state, winner) => ({ ...state, phase: 'over', winner, clue: null, left: null })

export function reveal(state, { team, role, index, by }, now = Date.now()) {
  if (state.step !== 'guess' || !mayAct(state, { team, role })) return null
  const card = state.cards[index]
  if (!card || card.r) return null
  let next = {
    ...state,
    cards: state.cards.map((c, i) => (i === index ? { ...c, r: true } : c)),
    log: [...state.log, { t: 'reveal', team, by, w: card.w, k: card.k }],
  }

  if (card.k === BLACK) {
    // البطاقة السوداء تُخرج الفريق، ويستمر الباقون حتى يبقى فريق واحد.
    next = { ...next, out: [...next.out, team], log: [...next.log, { t: 'out', team }] }
    const alive = activeTeams(next)
    return alive.length === 1 ? finish(next, alive[0]) : passTurn(next, now)
  }
  if (card.k !== NEUTRAL && !next.out.includes(card.k) && remaining(next, card.k) === 0) {
    return finish(next, card.k)
  }
  if (card.k !== team) return passTurn(next, now)
  if (next.left === null) return next
  return next.left <= 1 ? passTurn(next, now) : { ...next, left: next.left - 1 }
}

/** هل آخر ما حدث بين الحالتين أن فريقًا كشف بطاقة فريق آخر؟ المحايدة والسوداء لا تُحسبان. */
export function hitOtherTeam(before, after) {
  if (before.gameId !== after.gameId || after.log.length <= before.log.length) return false
  return isOtherTeam(after.log.at(-1))
}
export const isOtherTeam = (e) => e.t === 'reveal' && e.k !== NEUTRAL && e.k !== BLACK && e.k !== e.team

/** reason: pass لاعب من الفريق يكتفي بما خمّن، skip المشرف يتخطى الدور، time انتهى الوقت. */
export function endTurn(state, { reason = 'pass', team, role, by } = {}, now = Date.now()) {
  if (state.phase !== 'play') return null
  if (reason === 'pass' && (state.step !== 'guess' || !mayAct(state, { team, role }))) return null
  return passTurn({ ...state, log: [...state.log, { t: reason, team: state.turn, by }] }, now)
}

/** توزيع عشوائي متوازن: قائد لكل فريق ثم الباقون بالتناوب، ومن زاد عن الحد يبقى بلا فريق. */
export function randomSeats(ids, teams, cap = 0, rnd = Math.random) {
  return Object.fromEntries(
    shuffle(ids, rnd).map((id, i) => [id, cap && i >= teams * cap ? { team: null, role: null } : { team: i % teams, role: i < teams ? 'lead' : 'guess' }]),
  )
}
