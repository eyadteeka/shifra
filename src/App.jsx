import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { lobbyState } from './game.js'
import { Room, cleanCode, newCode } from './room.js'
import { identity, read, write } from './identity.js'
import { Home } from './Home.jsx'
import { Lobby } from './Lobby.jsx'
import { Table } from './Table.jsx'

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
    const seat = read(sessionStorage, `shifra:seat:${target}`, { team: null, role: null })
    const next = new Room({
      code: target,
      id,
      me: { name, avatar: read(localStorage, 'shifra:avatar'), joined: Date.now(), ...seat },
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
  const { state, me, players, connected } = useSyncExternalStore(room.subscribe, room.getSnapshot)
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 12000)
    return () => clearTimeout(t)
  }, [])

  useEffect(() => {
    write(sessionStorage, `shifra:seat:${room.code}`, { team: me.team, role: me.role })
  }, [room, me.team, me.role])

  // التوزيع العشوائي ينشره المضيف، وكل لاعب يطبّق نصيبه مرة واحدة.
  const assign = state?.assign
  useEffect(() => {
    const key = `shifra:assign:${room.code}`
    if (!assign || read(sessionStorage, key) === assign.id) return
    write(sessionStorage, key, assign.id)
    if (assign.seats[room.id]) room.updateMe(assign.seats[room.id])
  }, [room, assign])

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

  const { teams } = state.settings
  const seats = players.map((p) => (p.team != null && p.team < teams ? p : { ...p, team: null, role: null }))
  const self = seats.find((p) => p.id === room.id)
  // إن خرج صاحب الغرفة فلا تتوقف اللعبة: يأخذ أي لاعب صلاحياته.
  const canHost = state.host === room.id || !seats.some((p) => p.id === state.host && p.online)
  const props = { room, state, players: seats, me: self, canHost, onLeave }

  return (
    <>
      {!connected && <p className="offline" role="status">انقطع الاتصال، نحاول الرجوع…</p>}
      {state.phase === 'lobby' ? <Lobby {...props} /> : <Table {...props} />}
    </>
  )
}
