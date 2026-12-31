import { expect, it } from 'vitest'
import { readSeat, saveSeat } from './identity.js'

const fakeStore = () => {
  const data = {}
  return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v } }
}

it('المقعد محفوظ لكل لاعب في كل غرفة على حدة', () => {
  const store = fakeStore()
  saveSeat('ABC234', 'a', { team: 1, role: 'lead' }, store)
  saveSeat('ABC234', 'a', { key: 'game1' }, store)
  expect(readSeat('ABC234', 'a', store)).toEqual({ team: 1, role: 'lead', key: 'game1' })
  expect(readSeat('ABC234', 'b', store)).toEqual({})
  expect(readSeat('XYZ234', 'a', store)).toEqual({})
})

it('تبقى آخر عشرين غرفة فقط', () => {
  const store = fakeStore()
  for (let i = 0; i < 25; i++) saveSeat(`R${i}`, 'a', { team: 0 }, store)
  expect(readSeat('R4', 'a', store)).toEqual({})
  expect(readSeat('R5', 'a', store)).toEqual({ team: 0 })
})
