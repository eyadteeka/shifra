import { expect, test } from 'vitest'
import { rounds } from './history.js'

const clue = (team, w) => ({ t: 'clue', team, by: 'ق', w, n: 2 })
const reveal = (team, w) => ({ t: 'reveal', team, by: 'ل', w, k: team })

test('كل تلميح يجمع ما كُشف بعده', () => {
  const list = rounds([clue(0, 'بحر'), reveal(0, 'موج'), reveal(0, 'ملح'), clue(1, 'جبل'), { t: 'pass', team: 1, by: 'ل' }])
  expect(list.map((r) => [r.team, r.clue.w, r.events.length])).toEqual([[0, 'بحر', 2], [1, 'جبل', 1]])
})

test('دور انتهى قبل التلميح يظهر وحده، ولا يضيع حدث', () => {
  const log = [{ t: 'time', team: 0 }, { t: 'skip', team: 1, by: 'م' }, clue(0, 'بحر'), { t: 'reveal', team: 0, by: 'ل', w: 'فخ', k: 'x' }, { t: 'out', team: 0 }]
  const list = rounds(log)
  expect(list.map((r) => r.clue?.w ?? null)).toEqual([null, null, 'بحر'])
  expect(list.reduce((n, r) => n + r.events.length + (r.clue ? 1 : 0), 0)).toBe(log.length)
})
