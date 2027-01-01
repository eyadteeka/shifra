// من يدخل الغرفة ومن يديرها: دوال صرفة على حالة الغرفة، مستقلة عن قواعد اللعب.
// بلا خادم، فكل جهاز يطبّقها على نفسه وعلى ما يعرضه من اللاعبين.

/** in داخل الغرفة، out أخرجه المشرف، locked الغرفة مقفلة، pass يلزمه كلمة المرور. */
export function entry(state, player) {
  if (player.id === state.host) return 'in'
  if (state.banned?.some((b) => b.id === player.id)) return 'out'
  if (state.inside?.includes(player.id)) return 'in'
  if (state.locked) return 'locked'
  return state.pass && player.pass !== state.pass ? 'pass' : 'in'
}

// من كان في الغرفة قبل القفل أو تغيير كلمة المرور يبقى فيها.
const keepInside = (state, players) => [
  ...new Set([...(state.inside ?? []), ...players.filter((p) => entry(state, p) === 'in').map((p) => p.id)]),
]

export const setLocked = (state, locked, players) => ({ ...state, inside: keepInside(state, players), locked })
export const setPass = (state, pass, players) => ({ ...state, inside: keepInside(state, players), pass: pass.trim() || null })
export const admit = (state, id) => ({ ...state, inside: [...(state.inside ?? []), id] })
export const setHost = (state, id) => ({ ...state, host: id })

export function kick(state, { id, name }) {
  if (id === state.host) return null
  const { [id]: _, ...seats } = state.seats ?? {}
  return {
    ...state,
    seats,
    inside: (state.inside ?? []).filter((x) => x !== id),
    banned: [...(state.banned ?? []).filter((b) => b.id !== id), { id, name }],
  }
}

export const pardon = (state, id) => admit({ ...state, banned: state.banned.filter((b) => b.id !== id) }, id)

/** مقاعد يحددها المشرف. لكل مقعد رقم جديد، فيطبّقه صاحبه مرة واحدة. */
export function assignSeats(state, seats, stamp = Math.random().toString(36).slice(2)) {
  const next = Object.fromEntries(Object.entries(seats).map(([id, seat]) => [id, { ...seat, n: stamp }]))
  return { ...state, seats: { ...state.seats, ...next } }
}

/** نقل لاعب إلى فريق. والقائد الجديد يحل محل القائد الحالي، فيصير السابق لاعبًا. */
export function placePlayer(state, id, team, role, players) {
  const seats = { [id]: { team, role } }
  if (role === 'lead') {
    for (const p of players) if (p.id !== id && p.team === team && p.role === 'lead') seats[p.id] = { team, role: 'guess' }
  }
  return assignSeats(state, seats)
}

/** ما ينقص كل فريق ليبدأ اللعب: قائد متصل ولاعب متصل على الأقل. */
export function missingRoles(players, teams) {
  const has = (team, role) => players.some((p) => p.online && p.team === team && p.role === role)
  return Array.from({ length: teams }, (_, team) => ({ team, lead: !has(team, 'lead'), guess: !has(team, 'guess') })).filter((m) => m.lead || m.guess)
}

/** هل اكتمل الفريق؟ غير المتصل لا يحجز مكانًا. */
export const isFull = (state, players, team) => {
  const cap = state.settings.cap
  return Boolean(cap) && players.filter((p) => p.online && p.team === team).length >= cap
}

/** هل هذا اللاعب زائد عن حد فريقه؟ يبقى القائد ثم الأقدم دخولًا، والحساب واحد عند الجميع. */
export function isExtra(state, players, me) {
  const cap = state.settings.cap
  if (!cap || me.team == null) return false
  const mates = players.filter((p) => p.online && p.team === me.team)
  const order = [...mates.filter((p) => p.role === 'lead'), ...mates.filter((p) => p.role !== 'lead')]
  return order.findIndex((p) => p.id === me.id) >= cap
}

/** من يقف عند باب غرفة مقفلة وينتظر المشرف. */
export const knocking = (state, players) => players.filter((p) => p.online && entry(state, p) === 'locked')
