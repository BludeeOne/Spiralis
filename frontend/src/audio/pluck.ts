/**
 * pluck.ts — the sound of one plucked guitar string, made from scratch
 * (Karplus-Strong): a burst of noise goes round a loop one wave long and loses
 * a little of its top end every time, the way a string does.
 */
const PICK_SPOT = 0.18 // where the pick hits, as a part of the string's length
const SOFTNESS = 0.55 // 1 is a hard pick, lower is rounder
const FADE_SEC = 1 // the end of the sound, so it never clicks off
const LEVEL = 0.11 // loudness over the first quarter second

export function pluck(rate: number, midi: number, seconds = 6): Float32Array<ArrayBuffer> {
  const freq = 440 * 2 ** ((midi - 69) / 12)
  const out = new Float32Array(Math.round(rate * seconds))

  // One wave is rarely a whole number of samples. The averaging below adds half
  // a sample, and an all-pass filter adds the rest, or high notes would be out of tune.
  const period = rate / freq - 0.5
  const size = Math.floor(period - 0.1)
  const rest = period - size
  const allPass = (1 - rest) / (1 + rest)
  const ringSec = midi < 55 ? 10 : 8 // the wound strings ring longer
  const keep = 10 ** (-3 / (freq * ringSec))

  // the pick: soft noise, the same every time so a note always sounds like itself
  const burst = new Float32Array(size)
  let seed = midi * 7919
  let soft = 0
  for (let i = 0; i < size; i++) {
    seed = (seed * 16807) % 2147483647
    soft += SOFTNESS * (seed / 1073741823.5 - 1 - soft)
    burst[i] = soft
  }
  const mean = burst.reduce((a, b) => a + b, 0) / size
  const spot = Math.round(size * PICK_SPOT)
  for (let i = 0; i < size; i++) {
    out[i] = burst[i] - mean - 0.8 * (burst[(i - spot + size) % size] - mean)
  }

  let lastIn = 0
  let lastOut = 0
  for (let i = size + 1; i < out.length; i++) {
    const average = keep * 0.5 * (out[i - size] + out[i - size - 1])
    lastOut = allPass * average + lastIn - allPass * lastOut
    lastIn = average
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
