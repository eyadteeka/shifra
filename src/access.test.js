import { describe, expect, it } from 'vitest'
import { lobbyState } from './game.js'
import { admit, entry, isExtra, isFull, kick, missingRoles, pardon, placePlayer, setHost, setLocked, setPass } from './access.js'

const player = (id, extra) => ({ id, name: id, online: true, team: null, role: null, ...extra })
const [host, ali, omar] = ['host', 'ali', 'omar'].map((id) => player(id))
const room = lobbyState('host')

describe('الدخول', () => {
  it('القفل يمنع الجديد ويبقي الموجودين، ويدخل من يسمح له المشرف', () => {
    const s = setLocked(room, true, [host, ali])
    expect([host, ali, omar].map((p) => entry(s, p))).toEqual(['in', 'in', 'locked'])
    expect(entry(admit(s, 'omar'), omar)).toBe('in')
    expect(entry(setLocked(s, false, [host, ali]), omar)).toBe('in')
  })
  it('من كان ينتظر عند القفل لا يدخل بإعادة القفل', () => {
    const s = setLocked(setLocked(room, true, [host]), true, [host, omar])
    expect(entry(s, omar)).toBe('locked')
  })
  it('كلمة المرور تُطلب من الجديد فقط، وتغييرها لا يخرج أحدًا', () => {
    const s = setPass(room, ' سر ', [host, ali])
    expect(entry(s, ali)).toBe('in')
    expect(entry(s, omar)).toBe('pass')
    const inside = { ...omar, pass: 'سر' }
    expect(entry(s, inside)).toBe('in')
    const changed = setPass(s, 'جديد', [host, ali, inside])
    expect(entry(changed, inside)).toBe('in')
    expect(entry(changed, player('new', { pass: 'سر' }))).toBe('pass')
    expect(entry(setPass(changed, '  ', [host]), player('new'))).toBe('in')
  })
  it('الإخراج يمنع الرجوع حتى يسمح المشرف، ولا يُخرج المشرف', () => {
    const s = kick(placePlayer(setLocked(room, true, [host, ali]), 'ali', 0, 'lead', [host, ali]), ali)
    expect(entry(s, { ...ali, pass: 'x' })).toBe('out')
    expect(s.seats.ali).toBeUndefined()
    expect(entry(pardon(s, 'ali'), ali)).toBe('in')
    expect(kick(room, host)).toBeNull()
  })
  it('تسليم الإشراف يبقي المشرف السابق في غرفة مقفلة', () => {
    const s = setHost(setLocked(room, true, [host, ali]), 'ali')
    expect(entry(s, host)).toBe('in')
    expect(kick(s, ali)).toBeNull()
  })
})

describe('المقاعد', () => {
  it('القائد الجديد يحل محل السابق في فريقه فقط', () => {
    const list = [player('a', { team: 0, role: 'lead' }), player('b', { team: 1, role: 'lead' }), player('c')]
    const s = placePlayer(room, 'c', 0, 'lead', list)
    expect(s.seats.c).toMatchObject({ team: 0, role: 'lead' })
    expect(s.seats.a).toMatchObject({ team: 0, role: 'guess' })
    expect(s.seats.b).toBeUndefined()
    // نقل ثانٍ قبل أن يصل الأول لا يمحوه.
    expect(placePlayer(s, 'b', 0, 'guess', list).seats.c).toEqual(s.seats.c)
  })
  it('حد الفريق: القائد ثم الأقدم، وغير المتصل لا يحجز', () => {
    const s = { ...room, settings: { ...room.settings, cap: 2 } }
    const list = [player('a', { team: 0, role: 'guess' }), player('b', { team: 0, role: 'guess' }), player('c', { team: 0, role: 'lead' })]
    expect(isFull(s, list, 0)).toBe(true)
    expect(isFull(s, list, 1)).toBe(false)
    expect(isFull(room, list, 0)).toBe(false)
    expect(list.map((p) => isExtra(s, list, p))).toEqual([false, true, false])
    const away = [{ ...list[0], online: false }, list[1]]
    expect(isFull(s, away, 0)).toBe(false)
  })
})

describe('ما ينقص للبدء', () => {
  const full = [player('a', { team: 0, role: 'lead' }), player('b', { team: 0, role: 'guess' }), player('c', { team: 1, role: 'lead' }), player('d', { team: 1, role: 'guess' })]
  it('لا ينقص شيء حين يكتمل كل فريق', () => expect(missingRoles(full, 2)).toEqual([]))
  it('الفريق الثالث الفارغ وغير المتصل يُحسبان ناقصين', () => {
    const away = full.map((p) => (p.id === 'd' ? { ...p, online: false } : p))
    expect(missingRoles(away, 3)).toEqual([{ team: 1, lead: false, guess: true }, { team: 2, lead: true, guess: true }])
  })
})
