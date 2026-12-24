/**
 * pluck.ts — the sound of one plucked guitar string, made from scratch
 * (Karplus-Strong): a burst of noise goes round a loop one wave long and loses
 * a little of its top end every time, the way a string does.
 */
// PICK_HZ and TOP_SEC were set by comparing strums with the recordings in backend/tests/audio
const PICK_SPOT = 0.18 // where the pick hits an open string, as a part of its length
const PICK_NOISE = 0.4 // the scrape of the pick
const PICK_HZ = 600 // an open string has less and less above this
const TOP_HZ = 2500 // the top end, which dies away long before the rest
const TOP_SEC = 3 // how long that takes on an open string, to a thousandth
const FADE_SEC = 1 // the end of the sound, so it never clicks off
const LEVEL = 0.11 // loudness over the first quarter second

/** fret counts from the nut: the same note is rounder on a thicker string, further up the neck */
export function pluck(rate: number, midi: number, fret: number, seconds = 6): Float32Array<ArrayBuffer> {
  const freq = 440 * 2 ** ((midi - 69) / 12)
  const length = 2 ** (-fret / 12) // what is left of the string
  const out = new Float32Array(Math.round(rate * seconds))

  // Every trip round the loop goes through a filter that takes a little off the top.
  // This solves for the filter that makes TOP_HZ die away in time.
  const top = 10 ** (-3 / (freq * TOP_SEC * length))
  const b = 1 - top ** 2 * Math.cos((2 * Math.PI * TOP_HZ) / rate)
  const damp = (b - Math.sqrt(b ** 2 - (1 - top ** 2) ** 2)) / (1 - top ** 2)
  const ringSec = midi < 55 ? 10 : 8 // the wound strings ring longer
  const keep = 10 ** (-3 / (freq * ringSec))

  // One wave is rarely a whole number of samples. The filter holds the sound up a
  // little, and an all-pass filter adds the rest, or high notes would be out of tune.
  const turn = (2 * Math.PI * freq) / rate
  const held = Math.atan2(damp * Math.sin(turn), 1 - damp * Math.cos(turn)) / turn
  const period = rate / freq - held
  const size = Math.floor(period - 0.1)
  const rest = period - size
  const allPass = (1 - rest) / (1 + rest)

  // the pick: a push with some noise in it, the same every time so a note always sounds like itself
  const burst = new Float32Array(size)
  const soft = 1 - Math.exp((-2 * Math.PI * PICK_HZ * length) / rate)
  let seed = midi * 7919 + fret
  let once = 0
  let twice = 0
  // twice round, so the start has settled
  for (let i = 0; i < size * 2; i++) {
    seed = (seed * 16807) % 2147483647
    const push = i % size === 0 ? Math.sqrt(size) : 0
    once += soft * (push + PICK_NOISE * (seed / 1073741823.5 - 1) - once)
    twice += soft * (once - twice)
    burst[i % size] = twice
  }
  const mean = burst.reduce((a, b) => a + b, 0) / size
  const spot = Math.round(size * Math.min(0.5, PICK_SPOT / length))
  for (let i = 0; i < size; i++) {
    out[i] = burst[i] - mean - 0.8 * (burst[(i - spot + size) % size] - mean)
  }

  let round = 0
  let lastIn = 0
  let lastOut = 0
  for (let i = size; i < out.length; i++) {
    round += (1 - damp) * (keep * out[i - size] - round)
    lastOut = allPass * round + lastIn - allPass * lastOut
    lastIn = round
    out[i] = lastOut
  }

  // every note equally loud, whatever its burst was
  const start = out.subarray(0, Math.round(rate / 4))
  const loudness = Math.sqrt(start.reduce((sum, x) => sum + x * x, 0) / start.length)
  const fade = rate * FADE_SEC
  for (let i = 0; i < out.length; i++) {
    out[i] *= (LEVEL / loudness) * Math.min(1, (out.length - i) / fade)
  }
  return out
}
