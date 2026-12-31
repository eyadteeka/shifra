import { expect, it } from 'vitest'
import { Room, cleanCode, deriveRoom, isLost, newCode, newer, seal, unseal } from './room.js'

it('رمز الغرفة ستة أحرف واضحة', () => {
  for (let i = 0; i < 200; i++) {
    const c = newCode()
    expect(c).toMatch(/^[A-Z2-9]{6}$/)
    expect(cleanCode(` ${c.toLowerCase()} `)).toBe(c)
  }
})

it('الجميع يتفق على النسخة نفسها عند التعارض', () => {
  const a = { rev: 4, by: 'a' }
  const b = { rev: 4, by: 'b' }
  expect(newer(b, a)).toBe(true)
  expect(newer(a, b)).toBe(false)
  expect(newer({ rev: 5, by: 'a' }, b)).toBe(true)
  expect(newer(a, null)).toBe(true)
  expect(newer(null, a)).toBe(false)
  expect(newer(a, a)).toBe(false)
})

it('التشفير لا يفكه إلا من عنده رمز الغرفة', async () => {
  const one = await deriveRoom('ABC234')
  const same = await deriveRoom('ABC234')
  const other = await deriveRoom('ABC235')
  expect(same.base).toBe(one.base)
  expect(other.base).not.toBe(one.base)
  const bytes = await seal(one.key, { name: 'سالم' })
  expect(await unseal(same.key, bytes)).toEqual({ name: 'سالم' })
  await expect(unseal(other.key, bytes)).rejects.toThrow()
})

it('الحركة ضاعت إن فازت حالة لا تحمل علامتها', () => {
  const move = { mark: 'mine', state: { rev: 5, by: 'b' } }
  expect(isLost(move, { rev: 5, by: 'c', trail: ['x', 'other'] })).toBe(true)
  expect(isLost(move, { rev: 6, by: 'a', trail: ['x', 'mine', 'next'] })).toBe(false)
  expect(isLost(move, { rev: 5, by: 'a', trail: ['x', 'other'] })).toBe(false)
})

it('لا تُقبل حركة بلا اتصال، إلا ممن أنشأ الغرفة ولم يتصل بعد', () => {
  const change = (s) => ({ ...s, n: 1 })
  const fresh = new Room({ code: 'ABC234', id: 'a', me: {}, initial: { n: 0 }, brokers: [] })
  expect(fresh.dispatch(change)).toBe(true)
  fresh.alone = false
  expect(fresh.dispatch(change)).toBe(false)
  expect(fresh.state.rev).toBe(2)
})
