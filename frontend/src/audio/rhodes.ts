/**
 * rhodes.ts — the sound of one held note on a Rhodes electric piano, made from scratch.
 * In a real one a hammer hits a metal bar, and a pickup close to its tip turns the swing
 * into sound: the wider the swing, the more the pickup bends its shape. That is the growl.
 */
const SWING = 0.4 // how hard it is played
const OFF_CENTER = 0.5 // the pickup sits a little beside the bar, which gives the warm octave above
const RISE_SEC = 0.022 // it swells in, a hard start sounds harsh with many notes at once
const LOW_RISE_SEC = 0.03
const GROWL_SEC = 0.1 // the edge arrives after the note does
const PING = 0.011 // the little bell on top
const PING_RATIO = 6.27
const PING_TOP_HZ = 5000 // a bell any higher is only hiss
const FADE_SEC = 0.5 // the end of the sound, so it never clicks off
const LEVEL = 0.26
const LOW_LEVEL = 0.8 // low notes carry further

/** A sine that dies away, one step at a time: much quicker than asking for every sine by itself. */
function dying(level: number, hz: number, sec: number, rate: number): () => number {
  const shrink = Math.exp(-1 / (sec * rate))
  const across = shrink * Math.cos((2 * Math.PI * hz) / rate)
  const up = shrink * Math.sin((2 * Math.PI * hz) / rate)
  let x = level
  let y = 0
  return () => {
    const now = y
    y = x * up + y * across
    x = x * across - now * up
    return now
  }
}

export function rhodes(rate: number, midi: number, seconds = 5): Float32Array<ArrayBuffer> {
  const freq = 440 * 2 ** ((midi - 69) / 12)
  const low = midi < 55
  const rise = low ? LOW_RISE_SEC : RISE_SEC
  const bar = dying(SWING, freq, 3.2 * 2 ** ((48 - midi) / 22), rate) // high notes die away sooner
  const bell = dying(freq * PING_RATIO < PING_TOP_HZ ? PING : 0, freq * PING_RATIO, 0.16, rate)

  const growing = Math.exp(-1 / (GROWL_SEC * rate))
  let growl = 1
  // what the pickup senses: more the closer the bar comes
  const sensed = () => {
    growl *= growing
    const near = 0.72 * bar() * (1 - 0.38 * growl) + 0.6 * bell() + OFF_CENTER
    return 1 / (0.36 + near * near)
  }

  const out = new Float32Array(Math.round(rate * seconds))
  const perStep = (LEVEL * (low ? LOW_LEVEL : 1) * rate) / (2 * Math.PI * freq)
  const fade = rate * FADE_SEC
  let before = sensed()
  for (let i = 0; i < out.length; i++) {
    const now = sensed()
    const t = i / rate
    const swell = t < rise ? 0.5 - 0.5 * Math.cos((Math.PI * t) / rise) : 1
    // a pickup hears only change
    out[i] = (now - before) * perStep * swell * Math.min(1, (out.length - i) / fade)
    before = now
  }
  return out
}
