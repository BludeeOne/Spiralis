/** picked.ts — follows single picked notes: which one is sounding, and one spot on the neck to show it at */
import type { WalkNote } from './scaleWalk'

const RING_MS = 180 // how long a note stays after its last reading, or it would flicker
const HAND = 4 // frets the fingers reach without moving the hand

/** Feed it every reading in turn, null when there is no clear pitch, with the time in ms. */
export function pickTracker() {
  let picked: number | null = null
  let last: number | null = null
  let heardAt = 0

  return (midi: number | null, now: number) => {
    // twice in a row: a strum gives no pitch, or one that jumps around
    if (midi !== null && midi === last) {
      picked = midi
      heardAt = now
    } else if (now - heardAt > RING_MS) {
      picked = null
    }
    last = midi
    return picked
  }
}

/**
 * The mic can't tell which string was picked, so this imagines a hand: it starts by the nut (or the capo),
 * and each note goes where the hand has to move least, on an open string if it can, or else the string closest to the one before.
 */
export function handOnNeck(tuning: number[], capo: number, frets: number) {
  const home = capo + 1
  let first = home // the fret the first finger is at
  let lastString = tuning.length - 1

  // how many frets the hand moves for a note, up or down the neck
  const move = (fret: number) => {
    if (fret === capo) return Math.min(0, home - first) // an open string only needs the hand back home
    if (fret < first) return fret - first
    return Math.max(0, fret - (first + HAND - 1))
  }

  return (midi: number): WalkNote | null => {
    const spots = tuning.map((open, string) => ({ string, fret: midi - open, midi }))
      .filter(({ fret }) => fret >= capo && fret <= frets)
    if (!spots.length) return null

    const effort = (spot: WalkNote) => Math.abs(move(spot.fret)) * 10 + (spot.fret === capo ? -1 : Math.abs(spot.string - lastString))
    const spot = spots.reduce((a, b) => (effort(b) < effort(a) ? b : a))
    first += move(spot.fret)
    lastString = spot.string
    return spot
  }
}
