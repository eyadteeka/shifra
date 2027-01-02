/** السجل مجموعًا أدوارًا: التلميح وما كُشف بعده. by في كل كشف صاحبه. */
export function rounds(log) {
  const list = []
  for (const e of log) {
    let last = list.at(-1)
    if (e.t === 'clue' || !last || last.team !== e.team) list.push((last = { team: e.team, clue: null, events: [] }))
    if (e.t === 'clue') last.clue = e
    else last.events.push(e)
  }
  return list
}
