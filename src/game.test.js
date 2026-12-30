import { describe, expect, it } from 'vitest'
import { WORDS } from './words.js'
import {
  BLACK, LAYOUTS, NEUTRAL, UNLIMITED, activeTeams, clueProblem, deal, endTurn, giveClue,
  lobbyState, normalize, randomSeats, remaining, reveal, startGame,
} from './game.js'

const game = (teams, kinds) => {
  const s = startGame({ ...lobbyState('h'), settings: { teams, timer: 0 } }, { rnd: () => 0 })
  return kinds ? { ...s, turn: 0, cards: kinds.map((k, i) => ({ w: `كلمة${i}`, k, r: false })) } : s
}
const clue = (s, count = 2) => giveClue(s, { team: s.turn, word: 'تلميح', count, by: 'أ' })
const pick = (s, index) => reveal(s, { team: s.turn, index, by: 'ب' })

describe('الكلمات', () => {
  it('بلا تكرار وتكفي عدة ألعاب', () => {
    const seen = new Map()
    const dup = []
    for (const w of WORDS) {
      const n = normalize(w)
      if (seen.has(n)) dup.push(`${seen.get(n)}/${w}`)
      seen.set(n, w)
    }
    expect(dup).toEqual([])
    expect(WORDS.length).toBeGreaterThan(400)
    expect(WORDS.filter((w) => w.length > 9)).toEqual([])
  })
})

describe('التوزيع', () => {
  it.each([[2, 25, 2], [3, 35, 3], [4, 45, 3]])('%i فرق: %i بطاقة و%i سوداء', (teams, cards, black) => {
    for (let start = 0; start < teams; start++) {
      const d = deal(teams, start)
      expect(d).toHaveLength(cards)
      expect(new Set(d.map((c) => c.w)).size).toBe(cards)
      expect(d.filter((c) => c.k === BLACK)).toHaveLength(black)
      LAYOUTS[teams].counts.forEach((n, i) =>
        expect(d.filter((c) => c.k === (start + i) % teams)).toHaveLength(n))
      expect(d.filter((c) => c.k === NEUTRAL).length).toBeGreaterThan(5)
    }
  })
  it('يتجنب كلمات الألعاب السابقة', () => {
    const avoid = WORDS.slice(0, 300)
    expect(deal(4, 0, avoid).some((c) => avoid.includes(c.w))).toBe(false)
    expect(deal(4, 0, WORDS)).toHaveLength(45)
  })
})

describe('التلميح', () => {
  it('كلمة واحدة ليست على اللوح', () => {
    const s = { ...game(2), cards: [{ w: 'مدرسة', k: 0, r: false }] }
    expect(clueProblem(s, 'المدرسه')).toBeTruthy()
    expect(clueProblem(s, 'كلمة أخرى')).toBeTruthy()
    expect(clueProblem(s, '')).toBeTruthy()
    expect(clueProblem(s, 'تعليم')).toBeNull()
  })
  it('لا يعطيه إلا الفريق صاحب الدور', () => {
    const s = game(2)
    expect(giveClue(s, { team: 1 - s.turn, word: 'تعليم', count: 1 })).toBeNull()
    expect(giveClue(clue(s), { team: s.turn, word: 'تعليم', count: 1 })).toBeNull()
  })
})

describe('الكشف', () => {
  it('محاولات التلميح زائد واحدة ثم ينتقل الدور', () => {
    let s = clue(game(2, [0, 0, 0, 0, 1, BLACK]), 1)
    s = pick(s, 0)
    expect([s.turn, s.left]).toEqual([0, 1])
    s = pick(s, 1)
    expect([s.turn, s.step]).toEqual([1, 'clue'])
  })
  it('التلميح المفتوح لا ينتهي بالعدد', () => {
    let s = clue(game(2, [0, 0, 0, 0, 1]), UNLIMITED)
    for (const i of [0, 1, 2]) s = pick(s, i)
    expect(s.turn).toBe(0)
  })
  it('المحايدة وبطاقة الخصم تنقلان الدور', () => {
    expect(pick(clue(game(2, [0, 1, 1, NEUTRAL])), 3).turn).toBe(1)
    expect(pick(clue(game(2, [0, 1, 1, NEUTRAL])), 1).turn).toBe(1)
  })
  it('من تكتمل بطاقاته يفوز ولو كشفها خصمه', () => {
    expect(pick(clue(game(2, [0, 1])), 0)).toMatchObject({ phase: 'over', winner: 0 })
    expect(pick(clue(game(3, [0, 0, 1, 2, 2])), 2)).toMatchObject({ phase: 'over', winner: 1 })
  })
  it('السوداء مع فريقين تنهي اللعبة', () => {
    expect(pick(clue(game(2, [0, 1, BLACK])), 2)).toMatchObject({ phase: 'over', winner: 1 })
  })
  it('السوداء مع أكثر من فريقين تُخرج الفريق وحده', () => {
    let s = pick(clue(game(3, [0, 1, 2, BLACK, BLACK])), 3)
    expect(s).toMatchObject({ phase: 'play', turn: 1, out: [0] })
    s = endTurn(endTurn(s))
    expect(s.turn).toBe(1)
    s = pick(clue(s), 0) // بطاقة الفريق الخارج لا تمنحه الفوز
    expect(s).toMatchObject({ phase: 'play', turn: 2 })
    expect(pick(clue(s), 4)).toMatchObject({ phase: 'over', winner: 1 })
  })
  it('لا يكشف بطاقة مكشوفة ولا قبل التلميح', () => {
    const s = game(2, [0, 0, 1])
    expect(pick(s, 0)).toBeNull()
    expect(pick(pick(clue(s), 0), 0)).toBeNull()
  })
})

it('ألف لعبة عشوائية لكل عدد فرق تنتهي بفائز صحيح', () => {
  for (const teams of [2, 3, 4]) {
    for (let g = 0; g < 1000; g++) {
      let s = startGame({ ...lobbyState('h'), settings: { teams, timer: 0 } })
      for (let step = 0; s.phase === 'play'; step++) {
        if (step > 500) throw new Error('لعبة لا تنتهي')
        if (s.step === 'clue') { s = clue(s, 1 + (step % 3)); continue }
        const hidden = s.cards.flatMap((c, i) => (c.r ? [] : [i]))
        s = pick(s, hidden[Math.floor(Math.random() * hidden.length)])
      }
      expect(s.out).not.toContain(s.winner)
      expect(remaining(s, s.winner) === 0 || activeTeams(s).length === 1).toBe(true)
    }
  }
}, 30000)

it('التوزيع العشوائي يعطي كل فريق قائدًا', () => {
  const seats = Object.values(randomSeats([...'abcdefghi'], 4))
  expect(seats.filter((s) => s.role === 'lead').map((s) => s.team).sort()).toEqual([0, 1, 2, 3])
  expect(seats).toHaveLength(9)
})
