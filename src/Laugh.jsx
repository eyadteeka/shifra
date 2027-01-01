// لقطة الضحكة: تظهر عند كل اللاعبين حين يكشف فريق بطاقة فريق آخر.
import { useEffect, useRef, useState } from 'react'
import { hitOtherTeam } from './game.js'
import { LAUGH_AT, decode, playBuffer } from './sound.js'
import clipUrl from './assets/laugh.webp'
import soundUrl from './assets/laugh.mp3'

const LENGTH = 2150 // تختفي اللقطة قبل أن تبدأ من جديد

let files = null
const load = () =>
  (files ??= Promise.all([
    fetch(clipUrl).then((r) => r.blob()),
    fetch(soundUrl).then((r) => r.arrayBuffer()),
  ]).catch(() => (files = null)))

let buffer = null

export function Laugh({ state }) {
  const seen = useRef(state)
  const sound = useRef(null)
  const [url, setUrl] = useState(null)
  const { gameId } = state

  // تُحمَّل مسبقًا حتى لا تتأخر أول مرة.
  useEffect(() => { load() }, [])

  const waiting = useRef(null)
  useEffect(() => {
    const before = seen.current
    seen.current = state
    if (!hitOtherTeam(before, state)) return
    clearTimeout(waiting.current)
    // البطاقة تظهر أولًا ثم الضحكة.
    waiting.current = setTimeout(async () => {
      const loaded = await load()
      if (!loaded) return
      // فك الصوت يستهلك الملف، فنعطيه نسخة.
      buffer ??= await decode(loaded[1].slice(0))
      // رابط جديد كل مرة ليبدأ المتصفح اللقطة من أول إطار.
      setUrl(URL.createObjectURL(loaded[0]))
    }, LAUGH_AT * 1000)
  }, [state])
  useEffect(() => () => { clearTimeout(waiting.current); setUrl(null) }, [gameId])

  useEffect(() => {
    if (!url) return
    const t = setTimeout(() => setUrl(null), LENGTH + 1000) // احتياط إن لم تُعرض الصورة
    return () => {
      clearTimeout(t)
      sound.current?.stop()
      sound.current = null
      URL.revokeObjectURL(url)
    }
  }, [url])

  if (!url) return null
  const start = () => {
    sound.current = playBuffer(buffer)
    setTimeout(() => setUrl((now) => (now === url ? null : now)), LENGTH)
  }
  return <img key={url} className="laugh" src={url} alt="" aria-hidden="true" onLoad={start} />
}
