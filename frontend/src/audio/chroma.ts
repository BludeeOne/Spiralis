/**
 * chroma.ts — which notes are in a piece of sound, worked out in the browser
 *
 *   samples -> frames -> window -> FFT -> peaks -> 12 pitch classes -> average
 *
 * The same path as backend/app/audio/detection.py, written from the general
 * method instead of Essentia's code. The numbers it shares with that file have
 * to stay the same for both to hear the same chords.
 */
const FRAME = 4096 // must be a power of 2 for the FFT
const HOP = 2048
const MIN_HZ = 40
const MAX_HZ = 5000
const SPLIT_HZ = 500       // below and above count equally, so loud bass strings don't drown the rest
const MIN_PEAK = 1e-5
const MAX_PEAKS = 100
const BASS_CUTOFF = .25    // the bass is the lowest peak at least this strong next to the strongest
const PART_SEC = .5
const SILENCE = 1e-3
const ACTIVE = .5          // a note counts from this share of the strongest one
const MAX_NOTES = 5

export interface Heard {
  chroma: number[]    // how strong each note is, C first, 0 to 1
  pcs: number[]       // the notes that count
  bass: number | null
}

interface Peak { hz: number; size: number }
interface Frame { chroma: number[]; bass: number | null; rms: number; at: number }

// Blackman-Harris, 62 dB: keeps a loud low string from leaking into the notes beside it
const WINDOW = Float64Array.from({ length: FRAME }, (_, i) => {
  const x = (2 * Math.PI * i) / (FRAME - 1)
  return .44959 - .49364 * Math.cos(x) + .05677 * Math.cos(2 * x)
})
const WINDOW_SUM = WINDOW.reduce((sum, w) => sum + w, 0)

const pitchClass = (hz: number) => (((12 * Math.log2(hz / 440) + 9) % 12) + 12) % 12

const COS = Float64Array.from({ length: FRAME / 2 }, (_, i) => Math.cos((2 * Math.PI * i) / FRAME))
const SIN = Float64Array.from({ length: FRAME / 2 }, (_, i) => Math.sin((2 * Math.PI * i) / FRAME))

/** In place, for FRAME samples. */
function fft(re: Float64Array, im: Float64Array) {
  const n = FRAME

  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]]
    }
  }

  for (let len = 2; len <= n; len *= 2) {
    const half = len / 2
    for (let k = 0; k < half; k++) {
      const wr = COS[k * (n / len)]
      const wi = -SIN[k * (n / len)]
      for (let a = k; a < n; a += len) {
        const b = a + half
        const xr = re[b] * wr - im[b] * wi
        const xi = re[b] * wi + im[b] * wr
        re[b] = re[a] - xr
        im[b] = im[a] - xi
        re[a] += xr
        im[a] += xi
      }
    }
  }
}

/** The local high points of the spectrum, the strongest first. */
function findPeaks(re: Float64Array, im: Float64Array, rate: number): Peak[] {
  const size = new Float64Array(FRAME / 2 + 1)
  for (let i = 0; i < size.length; i++) size[i] = (2 * Math.sqrt(re[i] ** 2 + im[i] ** 2)) / WINDOW_SUM
  const peaks: Peak[] = []

  for (let i = 1; i < size.length - 1; i++) {
    if (size[i] <= MIN_PEAK || size[i] <= size[i - 1] || size[i] < size[i + 1]) continue

    // the real top lies between two bins: fit a parabola through the three around it
    const [l, c, r] = [size[i - 1], size[i], size[i + 1]].map((s) => Math.log(s + 1e-12))
    const shift = (l - r) / (2 * (l - 2 * c + r))
    const hz = ((i + shift) * rate) / FRAME
    if (hz >= MIN_HZ && hz <= MAX_HZ) peaks.push({ hz, size: Math.exp(c - ((l - r) * shift) / 4) })
  }

  return peaks.sort((a, b) => b.size - a.size).slice(0, MAX_PEAKS)
}

const toMax = (values: number[]) => {
  const max = Math.max(...values)
  return max > 0 ? values.map((v) => v / max) : values
}

function foldPeaks(peaks: Peak[]): number[] {
  const low = new Array<number>(12).fill(0)
  const high = new Array<number>(12).fill(0)

  for (const { hz, size } of peaks) {
    const pc = pitchClass(hz)
    const nearest = Math.round(pc)
    const band = hz < SPLIT_HZ ? low : high
    // a peak between two notes counts for less
    band[nearest % 12] += (size * Math.cos(Math.PI * (pc - nearest))) ** 2
  }

  const [a, b] = [toMax(low), toMax(high)]
  return toMax(a.map((v, i) => v + b[i]))
}

function lowest(peaks: Peak[]): number | null {
  const strong = peaks.filter((p) => p.size >= peaks[0].size * BASS_CUTOFF)
  return strong.length ? Math.round(pitchClass(Math.min(...strong.map((p) => p.hz)))) % 12 : null
}

function readFrames(samples: Float32Array, rate: number): Frame[] {
  const frames: Frame[] = []

  for (let start = 0; start < samples.length; start += HOP) {
    const re = new Float64Array(FRAME) // zeros past the end of the sound
    const im = new Float64Array(FRAME)
    let energy = 0

    for (let i = 0; i < FRAME && start + i < samples.length; i++) {
      const x = samples[start + i]
      re[i] = x * WINDOW[i]
      energy += x * x
    }

    fft(re, im)
    const peaks = findPeaks(re, im, rate)
    frames.push({ chroma: foldPeaks(peaks), bass: lowest(peaks), rms: Math.sqrt(energy / FRAME), at: (start + FRAME / 2) / rate })
  }

  return frames
}

const mean = (rows: number[][]) => rows[0].map((_, i) => rows.reduce((sum, row) => sum + row[i], 0) / rows.length)

// the first one wins a tie
const mostCommon = (values: number[]) => {
  const count = (v: number) => values.filter((x) => x === v).length
  return values.length ? values.reduce((best, v) => (count(v) > count(best) ? v : best)) : null
}

/** The notes in a short recording, or null if it is silent. */
export function hearNotes(samples: Float32Array, rate: number): Heard | null {
  const length = samples.length / rate
  const parts: { chroma: number[]; bass: number | null }[] = []
  const frames = readFrames(samples, rate)

  // half a second at a time, so one loud moment doesn't outweigh the rest
  for (let from = 0; from < length; from += PART_SEC) {
    const part = frames.filter((f) => f.at >= from && f.at < Math.min(from + PART_SEC, length))
    if (!part.length || part.reduce((sum, f) => sum + f.rms, 0) / part.length < SILENCE) continue

    const chroma = toMax(mean(part.map((f) => f.chroma)))
    if (Math.max(...chroma) <= 0) continue
    parts.push({ chroma, bass: mostCommon(part.flatMap((f) => f.bass ?? [])) })
  }

  if (!parts.length) return null

  const chroma = mean(parts.map((p) => p.chroma))
  const pcs = toMax(chroma)
    .map((v, pc) => ({ v, pc }))
    .filter(({ v }) => v >= ACTIVE)
    .sort((a, b) => b.v - a.v)
    .slice(0, MAX_NOTES)
    .map(({ pc }) => pc)
    .sort((a, b) => a - b)

  return { chroma, pcs, bass: mostCommon(parts.flatMap((p) => p.bass ?? [])) }
}
