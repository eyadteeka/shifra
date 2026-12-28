// الغرفة: مزامنة مباشرة بلا خادم خاص، عبر وسيطَي MQTT عامَّين معًا، فإن تعطل أحدهما بقي الآخر.
//  - state      حالة اللعبة، نسخة واحدة يفوز فيها الأحدث (rev ثم by).
//  - p/<id>     سجل كل لاعب، لا يكتبه إلا صاحبه.
//  - s/<id>     متصل (1) أو لا (0)، ويرسل الوسيط 0 بنفسه عند انقطاع اللاعب.
//  - h/<id>     «وصلت الآن»: يردّ الموجودون بسجلاتهم وبآخر حالة. ضروري لأن بعض الوسطاء
//               (EMQX العام مثلًا) قد يتأخرون في تسليم الرسائل المحفوظة أو لا يسلّمونها.
// كل المحتوى مشفّر بمفتاح مشتق من رمز الغرفة، ورمز الغرفة نفسه لا يُرسل.
import mqtt from 'mqtt'

export const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt']
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const DAY = 86400

export const newCode = () =>
  Array.from(crypto.getRandomValues(new Uint32Array(6)), (n) => ALPHABET[n % ALPHABET.length]).join('')

export const cleanCode = (text) =>
  [...text.toUpperCase()].filter((c) => ALPHABET.includes(c)).join('').slice(0, 6)

/** هل a أحدث من b؟ القاعدة نفسها عند الجميع فيتفقون على نسخة واحدة. */
export function newer(a, b) {
  if (!a) return false
  if (!b) return true
  return a.rev !== b.rev ? a.rev > b.rev : a.by > b.by
}

export async function deriveRoom(code) {
  const enc = new TextEncoder()
  const base = await crypto.subtle.importKey('raw', enc.encode(code), 'PBKDF2', false, ['deriveBits'])
  const bits = new Uint8Array(
    await crypto.subtle.deriveBits(
      { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('shifra-room-v1'), iterations: 150000 },
      base,
      512,
    ),
  )
  const key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt'])
  const topic = Array.from(bits.slice(32, 48), (b) => b.toString(16).padStart(2, '0')).join('')
  return { key, base: `shifra1/${topic}` }
}

export async function seal(key, data) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(JSON.stringify(data)))
  const out = new Uint8Array(12 + body.byteLength)
  out.set(iv)
  out.set(new Uint8Array(body), 12)
  return out
}

export async function unseal(key, bytes) {
  const b = new Uint8Array(bytes)
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))
  return JSON.parse(new TextDecoder().decode(plain))
}

export class Room {
  constructor({ code, id, me, initial = null, brokers = BROKERS }) {
    this.code = code
    this.id = id
    this.state = initial && { ...initial, rev: 1, by: id }
    this.players = { [id]: { ...me, id, v: Date.now() } }
    this.links = brokers.map((url) => ({ url, up: false, seen: null, online: {}, timer: null }))
    this.listeners = new Set()
    this.closed = false
    this.snapshot = null
    this.refresh()
    this.ready = this.open()
  }

  async open() {
    const { key, base } = await deriveRoom(this.code)
    if (this.closed) return
    Object.assign(this, { key, base })
    this.links.forEach((link) => this.connect(link))
  }

  connect(link) {
    const mine = `${this.base}/s/${this.id}`
    const client = mqtt.connect(link.url, {
      protocolVersion: 5,
      clientId: `sh${Math.random().toString(36).slice(2, 14)}`,
      keepalive: 20,
      reconnectPeriod: 2500,
      connectTimeout: 10000,
      will: { topic: mine, payload: '0', qos: 1, retain: true, properties: { messageExpiryInterval: DAY } },
    })
    link.client = client
    let queue = Promise.resolve()
    client.on('connect', () => {
      link.up = true
      link.seen = null
      client.subscribe(`${this.base}/#`, { qos: 1 }, () => {
        this.announce(link)
        this.put(link, `h/${this.id}`, '1', false)
        this.heal(link, 1200)
        this.refresh()
      })
    })
    client.on('close', () => {
      link.up = false
      link.online = {}
      this.refresh()
    })
    client.on('error', () => {})
    client.on('message', (topic, payload) => {
      // فك التشفير غير متزامن، فنحافظ على ترتيب الوصول بطابور.
      queue = queue.then(() => this.receive(link, topic.slice(this.base.length + 1), payload)).catch(() => {})
    })
  }

  announce(link) {
    this.put(link, `s/${this.id}`, '1')
    this.sendMe(link)
  }

  put(link, path, payload, retain = true) {
    if (!link.up || this.closed) return
    link.client.publish(`${this.base}/${path}`, payload, {
      qos: 1,
      retain,
      properties: { messageExpiryInterval: DAY },
    })
  }

  async receive(link, path, payload) {
    if (this.closed) return
    const [kind, id] = path.split('/')
    if (kind === 's') {
      link.online[id] = payload.toString() === '1'
      // رسالة «انقطع» متأخرة من اتصال قديم لي: أصححها.
      if (id === this.id && !link.online[id]) this.put(link, path, '1')
    } else if (kind === 'h') {
      if (id === this.id) return
      this.announce(link)
      // يرد أسرعنا بالحالة، ومن يراها وصلت لا يكررها.
      link.seen = null
      this.heal(link, Math.random() * 500)
      return
    } else if (kind === 'p') {
      if (id === this.id) return
      if (!payload.length) delete this.players[id]
      else {
        const p = await unseal(this.key, payload)
        if (!this.players[id] || p.v > this.players[id].v) this.players[id] = { ...p, id }
      }
    } else if (kind === 'state' && payload.length) {
      const incoming = await unseal(this.key, payload)
      link.seen = incoming
      if (newer(incoming, this.state)) {
        this.state = incoming
        // صاحب الحركة يرسلها للوسيطين بنفسه، وهذا يعبّرها إن لم يصل هو إلى أحدهما.
        this.links.forEach((l) => l !== link && this.heal(l, 700 + Math.random() * 1000))
      } else if (newer(this.state, incoming)) this.heal(link, 300 + Math.random() * 1200)
    }
    this.refresh()
  }

  /** إن بقي عند الوسيط نسخة أقدم مما عندي فأعد إرسال الأحدث. */
  heal(link, delay) {
    clearTimeout(link.timer)
    link.timer = setTimeout(() => {
      if (newer(this.state, link.seen)) this.sendState(link)
    }, delay)
  }

  async sendState(link) {
    const state = this.state
    const bytes = await seal(this.key, state)
    if (state === this.state) this.put(link, 'state', bytes)
  }

  async sendMe(link) {
    const me = this.players[this.id]
    const bytes = await seal(this.key, me)
    if (me === this.players[this.id]) this.put(link, `p/${this.id}`, bytes)
  }

  /** نفّذ حركة على آخر حالة وانشرها. change ترجع null إن كانت غير مسموحة. */
  dispatch(change) {
    const next = this.state && change(this.state)
    if (!next) return false
    this.state = { ...next, rev: this.state.rev + 1, by: this.id }
    if (this.key) this.links.forEach((l) => this.sendState(l))
    this.refresh()
    return true
  }

  updateMe(patch) {
    const old = this.players[this.id]
    this.players[this.id] = { ...old, ...patch, v: Math.max(Date.now(), old.v + 1) }
    if (this.key) this.links.forEach((l) => this.sendMe(l))
    this.refresh()
  }

  isOnline(id) {
    return id === this.id || this.links.some((l) => l.online[id])
  }

  refresh() {
    this.snapshot = {
      state: this.state,
      me: this.players[this.id],
      connected: this.links.some((l) => l.up),
      players: Object.values(this.players)
        .map((p) => ({ ...p, online: this.isOnline(p.id) }))
        .sort((a, b) => (a.joined - b.joined) || (a.id < b.id ? -1 : 1)),
    }
    this.listeners.forEach((fn) => fn())
  }

  subscribe = (fn) => {
    this.listeners.add(fn)
    return () => this.listeners.delete(fn)
  }

  getSnapshot = () => this.snapshot

  leave() {
    this.links.forEach((l) => {
      clearTimeout(l.timer)
      this.put(l, `p/${this.id}`, '')
      this.put(l, `s/${this.id}`, '')
    })
    this.closed = true
    this.links.forEach((l) => l.client?.end())
    this.listeners.clear()
  }
}
