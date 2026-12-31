import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { lobbyState } from './game.js'
import { Room, cleanCode, newCode } from './room.js'
import { entry, isExtra } from './access.js'
import { identity, read, readSeat, saveSeat, write } from './identity.js'
import { Home } from './Home.jsx'
import { Lobby } from './Lobby.jsx'
import { Table } from './Table.jsx'
import { Gate, PlayerDialog } from './Host.jsx'

const codeFromUrl = () => cleanCode(location.hash.slice(1))

export default function App() {
  const [code, setCode] = useState(codeFromUrl)
  const [room, setRoom] = useState(null)
  const roomRef = useRef(null)

  const close = () => {
    roomRef.current?.leave()
    roomRef.current = null
    setRoom(null)
  }

  const enter = async (name, joinCode) => {
    const id = await identity()
    if (roomRef.current) return
    const target = joinCode || newCode()
    write(localStorage, 'shifra:name', name)
    const { team = null, role = null, pass } = readSeat(target, id)
    const next = new Room({
      code: target,
      id,
      me: { name, avatar: read(localStorage, 'shifra:avatar'), joined: Date.now(), team, role, pass },
      initial: joinCode ? null : lobbyState(id),
    })
    roomRef.current = next
    write(sessionStorage, 'shifra:in', target)
    history.replaceState(null, '', `#${target}`)
    setCode(target)
    setRoom(next)
  }

  const leave = () => {
    close()
    write(sessionStorage, 'shifra:in', null)
    history.replaceState(null, '', location.pathname + location.search)
    setCode('')
  }

  // إعادة تحميل الصفحة وسط اللعب ترجع اللاعب إلى غرفته مباشرة.
  useEffect(() => {
    const name = read(localStorage, 'shifra:name')
    if (code.length === 6 && name && read(sessionStorage, 'shifra:in') === code) enter(name, code)
    const onHash = () => {
      const next = codeFromUrl()
      if (next === roomRef.current?.code) return
      close()
      setCode(next)
    }
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!room) return <Home code={code.length === 6 ? code : ''} onEnter={enter} onForget={leave} />
  return <InRoom key={room.code} room={room} onLeave={leave} />
}

function InRoom({ room, onLeave }) {
  const { state, me, players: everyone, connected, ready, notice } = useSyncExternalStore(room.subscribe, room.getSnapshot)
  const [slow, setSlow] = useState(false)
  const [managed, setManaged] = useState(null)
  const mine = state ? entry(state, me) : null
  const players = state ? everyone.filter((p) => entry(state, p) === 'in') : everyone

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 12000)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    saveSeat(room.code, room.id, { team: me.team, role: me.role, pass: me.pass })
  }, [room, me.team, me.role, me.pass])

  // المقعد الذي حدده المشرف ينشره في الحالة، وصاحبه يطبّقه مرة واحدة.
  const seat = state?.seats?.[room.id]
  useEffect(() => {
    if (!seat || readSeat(room.code, room.id).assigned === seat.n) return
    saveSeat(room.code, room.id, { assigned: seat.n })
    room.updateMe({ team: seat.team, role: seat.role })
  }, [room, seat])

  // من أُخرج يترك مقعده، ومن زاد عن حد الفريق يرجع إلى من لم يختاروا.
  const unseat = me.team != null && state && (mine === 'out' || (state.phase === 'lobby' && isExtra(state, players, me)))
  useEffect(() => {
    if (unseat) room.updateMe({ team: null, role: null })
  }, [room, unseat])

  if (!state) {
    return (
      <main className="wait">
        <p className="wait-title">{slow ? (connected ? 'لا توجد غرفة بهذا الرمز' : 'تعذر الاتصال') : 'ندخلك إلى الغرفة…'}</p>
        {slow && (
          <>
            <p>{connected ? `تأكد من الرمز ${room.code} أو اطلب الرابط من جديد.` : 'تأكد من الإنترنت، وسنواصل المحاولة.'}</p>
            <button className="btn" onClick={onLeave}>ارجع إلى البداية</button>
          </>
        )}
      </main>
    )
  }

  if (mine !== 'in') return <Gate why={mine} room={room} state={state} onLeave={onLeave} />

  const { teams } = state.settings
  const seats = players.map((p) => (p.team != null && p.team < teams ? p : { ...p, team: null, role: null }))
  const self = seats.find((p) => p.id === room.id)
  // إن خرج صاحب الغرفة فلا تتوقف اللعبة: يأخذ أي لاعب صلاحياته.
  const canHost = state.host === room.id || !seats.some((p) => p.id === state.host && p.online)
  const target = canHost && seats.find((p) => p.id === managed && p.id !== room.id)
  const props = { room, state, players: seats, everyone, me: self, canHost, ready, manage: canHost ? setManaged : null, onLeave }

  return (
    <>
      {!ready && <p className="offline" role="status">لا يوجد اتصال. اللعب متوقف على هاتفك حتى يرجع…</p>}
      {ready && notice && <p className="offline" role="status">{notice}</p>}
      {state.phase === 'lobby' ? <Lobby {...props} /> : <Table {...props} />}
      {target && <PlayerDialog key={target.id} player={target} room={room} state={state} players={seats} onClose={() => setManaged(null)} />}
    </>
  )
}
