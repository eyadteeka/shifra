import { expect, it } from 'vitest'
import { cleanCode, deriveRoom, newCode, newer, seal, unseal } from './room.js'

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
