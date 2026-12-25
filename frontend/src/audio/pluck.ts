/**
 * pluck.ts — the sound of one plucked guitar string, made from scratch
 * (Karplus-Strong): a burst of noise goes round a loop one wave long and loses
 * a little of its top end every time, the way a string does.
 */
export interface Strings {
  pickSpot: number // where the pick hits an open string, as a part of its length
  pickup?: number // where a pickup hears it, counted the same way
  pickNoise: number // the scrape of the pick
  pickHz: (length: number) => number // there is less and less above this
  topSec: number // how long the top end takes to die away on an open string, to a thousandth
  ringSec: (midi: number) => number // and the rest of it
}

// pickHz and topSec were set by comparing strums with the recordings in backend/tests/audio
export const ACOUSTIC: Strings = {
  pickSpot: 0.18,
  pickNoise: 0.4,
  pickHz: (length) => 600 * length,
  topSec: 3,
  ringSec: (midi) => midi < 55 ? 10 : 8, // the wound strings ring longer
}

// set by comparing single notes with recordings of an electric without an amp
export const ELECTRIC: Strings = {
  pickSpot: 0.2,
  pickup: 0.14,
  pickNoise: 0.25,
  pickHz: () => 750,
  topSec: 2,
  ringSec: () => 8,
}

const TOP_HZ = 2500 // the top end, which dies away long before the rest
const FADE_SEC = 1 // the end of the sound, so it never clicks off
const LEVEL = 0.11 // loudness over the first quarter second

/** fret counts from the nut: the same note is rounder on a thicker string, further up the neck */
export function pluck(rate: number, midi: number, fret: number, strings = ACOUSTIC, seconds = 6): Float32Array<ArrayBuffer> {
  const freq = 440 * 2 ** ((midi - 69) / 12)
  const length = 2 ** (-fret / 12) // what is left of the string
  const out = new Float32Array(Math.round(rate * seconds))

  // Every trip round the loop goes through a filter that takes a little off the top.
  // This solves for the filter that makes TOP_HZ die away in time.
  const top = 10 ** (-3 / (freq * strings.topSec * length))
  const b = 1 - top ** 2 * Math.cos((2 * Math.PI * TOP_HZ) / rate)
  const damp = (b - Math.sqrt(b ** 2 - (1 - top ** 2) ** 2)) / (1 - top ** 2)
  const keep = 10 ** (-3 / (freq * strings.ringSec(midi)))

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
  const soft = 1 - Math.exp((-2 * Math.PI * strings.pickHz(length)) / rate)
  let seed = midi * 7919 + fret
  let once = 0
  let twice = 0
  // twice round, so the start has settled
  for (let i = 0; i < size * 2; i++) {
    seed = (seed * 16807) % 2147483647
    const push = i % size === 0 ? Math.sqrt(size) : 0
    once += soft * (push + strings.pickNoise * (seed / 1073741823.5 - 1) - once)
    twice += soft * (once - twice)
    burst[i % size] = twice
  }
  const mean = burst.reduce((a, b) => a + b, 0) / size
  let wave = burst.map((x) => x - mean)
  for (const spot of [strings.pickSpot, strings.pickup]) {
    if (spot === undefined) continue
    // whatever has no movement at that spot is missing from the sound
    const back = Math.round(size * Math.min(0.5, spot / length))
    wave = wave.map((x, i) => x - 0.8 * wave[(i - back + size) % size])
  }
  out.set(wave)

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
