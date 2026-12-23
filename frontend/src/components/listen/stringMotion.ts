/** stringMotion.ts — how a plucked string shakes: wide at first, then smaller until it is still */

export interface Pluck {
  string: number // 0 is the low E
  from: number // x of the fret or the nut, the string only shakes after it
  at: number // seconds, when it was played
  until: number // when it was played again or let go, Infinity while it rings
}

// low E to high E: real strings shake far too fast to see, so these are slowed down
const SPEED = [8, 9, 10, 11.5, 13, 14.5] // shakes a second
const WIDTH = [7, 6.4, 5.8, 5.2, 4.6, 4] // of the first shake, in the drawing's units
const RING_SEC = 0.95 // the time a shake takes to shrink to a third
const DAMP_SEC = 0.07 // the same once a finger stops the string
const FULL_LENGTH = 220 // a piece of string shorter than this shakes less
const STILL = 0.04 // too small to see
const STEPS = 48

/** how wide the string is shaking, 0 once it is still */
export function widthAt(pluck: Pluck, end: number, now: number): number {
  const age = now - pluck.at
  if (age < 0) return 0
  const length = Math.min(1, Math.max(0.4, (end - pluck.from) / FULL_LENGTH))
  const start = Math.min(1, age / 0.015) // the pick pulls it out, it doesn't jump there
  const damped = Math.exp(-Math.max(0, now - pluck.until) / DAMP_SEC)
  const width = WIDTH[pluck.string] * length * start * Math.exp(-age / RING_SEC) * damped
  return age > 0.015 && width < STILL ? 0 : width
}

/** SVG paths of the string itself and of the blur around it */
export function stringPaths(plucks: Pluck[], y: number, start: number, end: number, now: number) {
  const line: string[] = []
  const above: string[] = []
  const below: string[] = []

  for (let i = 0; i <= STEPS; i++) {
    const x = start + ((end - start) * i) / STEPS
    let offset = 0
    let blur = 0
    for (const pluck of plucks) {
      if (x < pluck.from) continue
      const along = (Math.PI * (x - pluck.from)) / (end - pluck.from)
      const turn = 2 * Math.PI * SPEED[pluck.string] * (now - pluck.at)
      const width = widthAt(pluck, end, now)
      // one big wave with a smaller one on top, so it doesn't swing like a skipping rope
      offset += width * (Math.sin(along) * Math.cos(turn) + 0.28 * Math.sin(2 * along) * Math.cos(2 * turn + 0.6))
      blur += width * Math.sin(along)
    }
    const at = x.toFixed(1)
    line.push(`${at} ${(y + offset).toFixed(2)}`)
    above.push(`${at} ${(y - blur).toFixed(2)}`)
    below.unshift(`${at} ${(y + blur).toFixed(2)}`)
  }

  return { line: `M${line.join('L')}`, blur: `M${[...above, ...below].join('L')}Z` }
}
