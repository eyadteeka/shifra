import { describe, expect, it } from 'vitest'
import { WORDS } from './words.js'
import {
  BLACK, LAYOUTS, NEUTRAL, TEAM_CHOICES, UNLIMITED, activeTeams, clueProblem, deal, endTurn, giveClue, hitOtherTeam,
  lobbyState, mayAct, normalize, randomSeats, remaining, reveal, startGame, visibleCards,
} from './game.js'

const game = (teams, kinds) => {
  const s = startGame({ ...lobbyState('h'), settings: { teams, timer: 0 } }, { rnd: () => 0 })
  return kinds ? { ...s, turn: 0, cards: kinds.map((k, i) => ({ w: `كلمة${i}`, k, r: false })) } : s
}
const clue = (s, count = 2) => giveClue(s, { team: s.turn, role: 'lead', word: 'تلميح', count, by: 'أ' })
const pick = (s, index) => reveal(s, { team: s.turn, role: 'guess', index, by: 'ب' })
const skip = (s) => endTurn(s, { reason: 'skip' })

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
  it.each([[2, 25, 1, 7], [3, 36, 2, 9], [4, 45, 3, 10]])('%i فرق: %i بطاقة و%i سوداء و%i محايدة', (teams, cards, black, neutral) => {
    for (let start = 0; start < teams; start++) {
      const d = deal(teams, start)
      expect(d).toHaveLength(cards)
      expect(new Set(d.map((c) => c.w)).size).toBe(cards)
      expect(d.filter((c) => c.k === BLACK)).toHaveLength(black)
      LAYOUTS[teams].counts.forEach((n, i) =>
        expect(d.filter((c) => c.k === (start + i) % teams)).toHaveLength(n))
      expect(d.filter((c) => c.k === NEUTRAL)).toHaveLength(neutral)
    }
  })
  it('المعروض فريقان أو ثلاثة، واللوح مستطيل كامل', () => {
    expect(TEAM_CHOICES).toEqual([2, 3])
    expect([LAYOUTS[2].cols, LAYOUTS[3].cols]).toEqual([5, 6])
    for (const { cards, cols } of Object.values(LAYOUTS)) expect(cards % cols).toBe(0)
  })
  it('من يبدأ يحمل بطاقة إضافية', () => {
    for (const teams of TEAM_CHOICES) {
      for (let g = 0; g < 50; g++) {
        const s = startGame({ ...lobbyState('h'), settings: { teams, timer: 0 } })
        for (let t = 0; t < teams; t++) expect(remaining(s, t)).toBe(t === s.turn ? 9 : 8)
      }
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
    expect(giveClue(s, { team: 1 - s.turn, role: 'lead', word: 'تعليم', count: 1 })).toBeNull()
    expect(giveClue(clue(s), { team: s.turn, role: 'lead', word: 'تعليم', count: 1 })).toBeNull()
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
    s = skip(skip(s))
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

describe('الصلاحيات', () => {
  it('القائد يلمّح ولا يخمّن، واللاعب يخمّن ولا يلمّح', () => {
    const s = game(2, [0, 0, 1])
    expect(giveClue(s, { team: 0, role: 'guess', word: 'تعليم', count: 1 })).toBeNull()
    expect(reveal(clue(s), { team: 0, role: 'lead', index: 0 })).toBeNull()
    expect(reveal(clue(s), { team: 0, role: 'guess', index: 0 })).not.toBeNull()
  })
  it('لا أحد يلعب خارج دوره ولا بلا مقعد', () => {
    const s = clue(game(3, [0, 0, 1, 2]))
    for (const role of ['lead', 'guess']) {
      expect(reveal(s, { team: 1, role, index: 0 })).toBeNull()
      expect(endTurn(s, { team: 1, role })).toBeNull()
    }
    expect(reveal(s, { team: null, role: null, index: 0 })).toBeNull()
    expect(mayAct(s)).toBe(false)
  })
  it('إنهاء الدور للاعب بعد التلميح، والتخطي وانتهاء الوقت في أي وقت', () => {
    const s = game(2, [0, 0, 1])
    expect(endTurn(s, { team: 0, role: 'guess' })).toBeNull()
    expect(endTurn(clue(s), { team: 0, role: 'lead' })).toBeNull()
    expect(endTurn(clue(s), { team: 0, role: 'guess' }).turn).toBe(1)
    expect(endTurn(s, { reason: 'skip' }).turn).toBe(1)
    expect(endTurn(s, { reason: 'time' }).turn).toBe(1)
  })
  it('الفريق المستبعد لا يلعب حتى لو وصله الدور', () => {
    const s = { ...pick(clue(game(3, [0, 1, 2, BLACK, BLACK])), 3), turn: 0 }
    expect(clue(s)).toBeNull()
    expect(pick({ ...s, step: 'guess' }, 0)).toBeNull()
    expect(endTurn({ ...s, step: 'guess' }, { team: 0, role: 'guess' })).toBeNull()
  })
  it('السوداء الثانية مع ثلاثة فرق تعلن الباقي فائزًا', () => {
    const s = pick(clue(game(3, [0, 1, 2, BLACK, BLACK])), 3)
    expect(pick(clue(s), 4)).toMatchObject({ phase: 'over', winner: 2, out: [0, 1] })
  })
  it('الألوان المخفية للقادة فقط، ومنهم قائد الفريق المستبعد، ثم للجميع عند النهاية', () => {
    const s = pick(clue(game(3, [0, 1, 2, BLACK, BLACK])), 3)
    for (const role of ['guess', null]) expect(visibleCards(s, role).map((c) => c.k)).toEqual([null, null, null, BLACK, null])
    expect(visibleCards(s, 'lead').map((c) => c.k)).toEqual([0, 1, 2, BLACK, BLACK])
    const over = pick(clue(s), 1)
    expect(over.phase).toBe('over')
    expect(visibleCards(over, 'guess').map((c) => c.k)).toEqual([0, 1, 2, BLACK, BLACK])
  })
})

describe('لقطة الضحكة', () => {
  const laughs = (teams, kinds, index) => {
    const s = clue(game(teams, kinds))
    return hitOtherTeam(s, pick(s, index))
  }
  it('تظهر فقط عند كشف بطاقة فريق آخر', () => {
    const two = [0, 0, 1, 1, NEUTRAL, BLACK]
    expect(two.map((_, i) => laughs(2, two, i))).toEqual([false, false, true, true, false, false])
    const four = [0, 0, 1, 1, 2, 2, 3, 3, NEUTRAL, BLACK]
    expect(four.map((_, i) => laughs(4, four, i))).toEqual([false, false, true, true, true, true, true, true, false, false])
  })
  it('تظهر ولو فاز الفريق الآخر بتلك البطاقة', () => {
    expect(laughs(2, [0, 1], 1)).toBe(true)
  })
  it('لا تتكرر مع أحداث لاحقة ولا لعبة جديدة', () => {
    const s = clue(game(2, [0, 1, 1]))
    const hit = pick(s, 1)
    expect(hitOtherTeam(hit, hit)).toBe(false)
    expect(hitOtherTeam(hit, clue(hit))).toBe(false)
    expect(hitOtherTeam({ ...s, gameId: 'قديمة' }, hit)).toBe(false)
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

describe('إعدادات الفرق', () => {
  it('المشرف يحدد من يبدأ، ويحمل البادئ البطاقة الزائدة', () => {
    for (const start of [0, 1, 2]) {
      const s = startGame({ ...lobbyState('h'), settings: { teams: 3, timer: 0, start } })
      expect(s.turn).toBe(start)
      expect([0, 1, 2].map((t) => remaining(s, t)).filter((n) => n === 9)).toHaveLength(1)
      expect(remaining(s, start)).toBe(9)
    }
    // فريق لم يعد موجودًا بعد تغيير العدد: يرجع عشوائيًا.
    expect(startGame({ ...lobbyState('h'), settings: { teams: 2, timer: 0, start: 2 } }).turn).toBeLessThan(2)
  })
  it('التوزيع العشوائي لا يتجاوز حد الفريق', () => {
    const seats = Object.values(randomSeats([...'abcdefgh'], 3, 2))
    for (const t of [0, 1, 2]) expect(seats.filter((x) => x.team === t).map((x) => x.role).sort()).toEqual(['guess', 'lead'])
    expect(seats.filter((x) => x.team === null)).toHaveLength(2)
  })
})
