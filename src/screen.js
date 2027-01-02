// ما تعرفه الواجهة عن الشاشة: هل هي واسعة، وهل لوحة المفاتيح مفتوحة.
import { useEffect, useState, useSyncExternalStore } from 'react'

const media = (query) => {
  const watch = (fn) => {
    const q = matchMedia(query)
    q.addEventListener('change', fn)
    return () => q.removeEventListener('change', fn)
  }
  return () => useSyncExternalStore(watch, () => matchMedia(query).matches)
}
export const useWide = media('(min-width: 960px)')
/** اللوح في الوسط وعمودان على جانبيه: حاسوب أو هاتف أفقي. الشرط نفسه في styles.css. */
export const useSides = media('(min-width: 960px), (orientation: landscape) and (min-width: 560px)')

/**
 * الجزء الظاهر من الشاشة حين تفتح لوحة المفاتيح، أو null.
 * المتصفح لا يصغّر الصفحة معها، فيختفي لوح القائد وهو يكتب. بهذا نعرف ما بقي ونرتب اللوح فيه.
 */
export function useKeyboardInset() {
  const [seen, setSeen] = useState(null)
  useEffect(() => {
    const view = window.visualViewport
    if (!view) return
    const read = () => {
      const typing = document.activeElement?.matches('.clueform input')
      const covered = innerHeight - view.height > 140 && Math.abs(view.scale - 1) < 0.05
      setSeen((old) => {
        if (!typing || !covered) return null
        const next = { height: Math.round(view.height), top: Math.round(view.offsetTop) }
        return old?.height === next.height && old.top === next.top ? old : next
      })
    }
    for (const type of ['resize', 'scroll']) view.addEventListener(type, read)
    return () => { for (const type of ['resize', 'scroll']) view.removeEventListener(type, read) }
  }, [])
  return seen
}
