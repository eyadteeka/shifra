import { describe, expect, it } from 'vitest'
import { BLACK, NEUTRAL } from './game.js'
import { LAUGH_AT, SOUNDS, cuesFor } from './sound.js'

const names = (entries, more) => cuesFor(entries, { ended: false, winner: null, myTeam: 0, ...more }).map(([n]) => n)
const card = (k, team = 0) => ({ t: 'reveal', team, k, w: 'x' })

describe('الأصوات', () => {
  it('التلميح والكشف الصحيح والخاطئ', () => {
    expect(names([{ t: 'clue', team: 1 }])).toEqual(['clue'])
    expect(names([card(0)])).toEqual(['flip', 'right'])
    expect(names([card(1)])).toEqual(['flip', 'wrong'])
    expect(names([card(NEUTRAL)])).toEqual(['flip', 'wrong'])
  })
  it('السوداء: من خرج فريقه وحده يسمع الخسارة', () => {
    const out = [card(BLACK), { t: 'out', team: 0 }]
    expect(names(out)).toEqual(['flip', 'black', 'lose'])
    expect(names(out, { myTeam: 1 })).toEqual(['flip', 'black'])
  })
  it('النهاية: الفائز والمتفرج يسمعان الفوز والباقون الخسارة مرة واحدة', () => {
    const end = { ended: true, winner: 1 }
    const out = [card(BLACK), { t: 'out', team: 0 }]
    expect(names(out, end)).toEqual(['flip', 'black', 'lose'])
    expect(names(out, { ...end, myTeam: 1 })).toEqual(['flip', 'black', 'win'])
    expect(names(out, { ...end, myTeam: null })).toEqual(['flip', 'black', 'win'])
  })
  it('صوت النهاية ينتظر الضحكة إن حسمتها بطاقة فريق آخر', () => {
    const at = (entries) => cuesFor(entries, { ended: true, winner: 1, myTeam: 1 }).at(-1)
    expect(at([card(1)])).toEqual(['win', LAUGH_AT + 2])
    expect(at([card(1, 1)])).toEqual(['win', 1.2])
  })
  it('أحداث كثيرة بعد انقطاع لا تُسمع كلها، ولكل اسم صوته', () => {
    const many = names([card(0), card(0), card(0), card(0), { t: 'pass', team: 0 }])
    expect(many).toEqual(['flip', 'right'])
    expect(many.every((n) => SOUNDS[n])).toBe(true)
  })
})
