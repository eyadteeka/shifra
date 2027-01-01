// مؤثرات قصيرة تُولَّد في المتصفح بلا ملفات صوت، وبلا موسيقى.
import { BLACK, isOtherTeam } from './game.js'
import { read, write } from './identity.js'

function noise(ctx, out, t, { dur, from, to = from, q = 1, gain, type = 'bandpass' }) {
  const src = ctx.createBufferSource()
  const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  src.buffer = buf
  const f = new BiquadFilterNode(ctx, { type, Q: q, frequency: from })
  f.frequency.setValueAtTime(from, t)
  f.frequency.exponentialRampToValueAtTime(to, t + dur)
  src.connect(f).connect(envelope(ctx, out, t, dur, gain, 0.004))
  src.start(t)
}

function tone(ctx, out, t, { f, to = f, dur, gain, type = 'sine', soft = 0.006 }) {
  const osc = new OscillatorNode(ctx, { type, frequency: f })
  osc.frequency.setValueAtTime(f, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + dur)
  osc.connect(envelope(ctx, out, t, dur, gain, soft))
  osc.start(t)
  osc.stop(t + dur)
}

function envelope(ctx, out, t, dur, gain, attack) {
  const g = new GainNode(ctx, { gain: 0 })
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(gain, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  g.connect(out)
  return g
}

const bell = (c, o, t, f, dur, gain) => {
  tone(c, o, t, { f, dur, gain })
  tone(c, o, t, { f: f * 2.01, dur: dur * 0.6, gain: gain * 0.35 })
  tone(c, o, t, { f: f * 3.9, dur: dur * 0.25, gain: gain * 0.15 })
}
const flick = (c, o, t, gain = 0.5) => {
  noise(c, o, t, { dur: 0.05, from: 1500, to: 3800, q: 0.8, gain: gain * 2 })
  tone(c, o, t, { f: 420, to: 240, dur: 0.045, gain: gain * 0.6 })
}

/** كل صوت دالة ترسم نفسها ابتداءً من اللحظة t. */
export const SOUNDS = {
  pick: (c, o, t) => flick(c, o, t, 0.6),
  unpick: (c, o, t) => {
    noise(c, o, t, { dur: 0.05, from: 2400, to: 900, q: 0.8, gain: 0.8 })
    tone(c, o, t, { f: 260, to: 180, dur: 0.05, gain: 0.3 })
  },
  deal: (c, o, t) => { for (let i = 0; i < 9; i++) flick(c, o, t + i * 0.06, 0.28 + (i % 3) * 0.06) },
  flip: (c, o, t) => {
    noise(c, o, t, { dur: 0.17, from: 700, to: 4200, q: 0.9, gain: 1.1 })
    flick(c, o, t + 0.16, 0.8)
  },
  clue: (c, o, t) => { bell(c, o, t, 784, 0.45, 0.3); bell(c, o, t + 0.13, 1175, 0.7, 0.32) },
  right: (c, o, t) => { bell(c, o, t, 659, 0.22, 0.3); bell(c, o, t + 0.09, 988, 0.4, 0.32) },
  wrong: (c, o, t) => {
    tone(c, o, t, { f: 311, to: 294, dur: 0.16, gain: 0.32, type: 'triangle' })
    tone(c, o, t + 0.15, { f: 233, to: 196, dur: 0.32, gain: 0.38, type: 'triangle' })
  },
  black: (c, o, t) => {
    const low = new BiquadFilterNode(c, { type: 'lowpass', frequency: 1100 })
    low.connect(o)
    noise(c, o, t, { dur: 0.35, from: 900, to: 120, q: 0.5, gain: 0.7, type: 'lowpass' })
    tone(c, low, t, { f: 196, to: 82, dur: 1, gain: 0.32, type: 'sawtooth' })
    tone(c, low, t, { f: 208, to: 87, dur: 1, gain: 0.26, type: 'sawtooth' })
  },
  win: (c, o, t) => {
    ;[523, 659, 784].forEach((f, i) => bell(c, o, t + i * 0.1, f, 0.35, 0.26))
    ;[784, 1047, 1319].forEach((f) => bell(c, o, t + 0.32, f, 1.1, 0.2))
    for (let i = 0; i < 6; i++) noise(c, o, t + 0.34 + i * 0.07, { dur: 0.06, from: 5200 + i * 300, q: 3, gain: 0.14 })
  },
  lose: (c, o, t) => {
    ;[392, 349, 294].forEach((f, i) => tone(c, o, t + i * 0.2, { f, to: f * 0.97, dur: 0.28, gain: 0.32, type: 'triangle' }))
    tone(c, o, t + 0.6, { f: 247, to: 185, dur: 0.75, gain: 0.36, type: 'triangle' })
  },
}

/** مخرج واحد بحد أعلى، فلا يعلو الصوت إذا تداخلت المؤثرات. */
export function output(ctx) {
  const limit = new DynamicsCompressorNode(ctx, { threshold: -10, ratio: 12, attack: 0.002, release: 0.12 })
  const master = new GainNode(ctx, { gain: 0.8 })
  master.connect(limit).connect(ctx.destination)
  return master
}

let ctx = null
let out = null
let on = read(globalThis.localStorage, 'shifra:sound', true)

export const soundOn = () => on
export function setSoundOn(value) {
  on = value
  write(localStorage, 'shifra:sound', value)
}

/** المتصفح لا يسمح بالصوت إلا بعد لمسة، والآيفون يوقفه حين يخرج اللاعب من الصفحة، فنوقظه مع كل لمسة. */
export function wakeOnTouch() {
  const wake = () => {
    if (!on || !window.AudioContext) return
    if (!ctx) {
      ctx = new AudioContext()
      out = output(ctx)
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  }
  for (const type of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(type, wake, { capture: true, passive: true })
}

/** لا يُحفظ صوت لوقت لاحق: إن كان الصوت موقوفًا الآن فات أوانه. */
export function play(name, delay = 0) {
  if (!on || ctx?.state !== 'running') return
  SOUNDS[name](ctx, out, ctx.currentTime + 0.01 + delay)
}

/** ملف صوت جاهز، يمر من المخرج نفسه ويحترم زر الصوت. */
export const decode = (bytes) => ctx?.decodeAudioData(bytes).catch(() => null) ?? null
export function playBuffer(buffer) {
  if (!buffer || !on || ctx?.state !== 'running') return null
  const src = new AudioBufferSourceNode(ctx, { buffer })
  src.connect(out)
  src.start()
  return src
}

/** الضحكة بعد كم ثانية من كشف بطاقة فريق آخر. */
export const LAUGH_AT = 0.8

/** ما يسمعه هذا اللاعب لما استجد في السجل: [الصوت، بعد كم ثانية]. */
export function cuesFor(entries, { ended, winner, myTeam }) {
  const cues = []
  // بعد انقطاع قد تصل أحداث كثيرة معًا، فلا نُسمع إلا آخرها.
  for (const e of entries.slice(-2)) {
    if (e.t === 'clue') cues.push(['clue', 0])
    if (e.t === 'reveal') cues.push(['flip', 0], [e.k === BLACK ? 'black' : e.k === e.team ? 'right' : 'wrong', 0.28])
    if (e.t === 'out' && e.team === myTeam && !ended) cues.push(['lose', 1.2])
  }
  // إن انتهت اللعبة ببطاقة فريق آخر فصوت النهاية ينتظر الضحكة.
  if (ended) cues.push([myTeam == null || myTeam === winner ? 'win' : 'lose', isOtherTeam(entries.at(-1)) ? LAUGH_AT + 2 : 1.2])
  return cues
}
