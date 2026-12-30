import { useMemo, useState } from 'react'
import qrcode from 'qrcode-generator'

const link = () => location.href

export function useShare() {
  const [done, setDone] = useState(false)
  const share = async () => {
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: 'Codenames', url: link() })
        return
      }
      await navigator.clipboard.writeText(link())
      setDone(true)
      setTimeout(() => setDone(false), 1800)
    } catch (e) {
      if (e.name !== 'AbortError') prompt('انسخ رابط الغرفة', link())
    }
  }
  return [done, share]
}

export function Qr() {
  const { size, path } = useMemo(() => {
    const qr = qrcode(0, 'M')
    qr.addData(link())
    qr.make()
    const n = qr.getModuleCount()
    let d = ''
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`
    return { size: n, path: d }
  }, [])
  return (
    <svg className="qr" viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label="رمز QR لدخول الغرفة">
      <path d={path} />
    </svg>
  )
}
