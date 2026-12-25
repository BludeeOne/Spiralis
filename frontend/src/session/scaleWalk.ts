/**
 * scaleWalk.ts — the box an example of a scale walks up, one note at a time,
 * e.g. E minor pentatonic is frets 0 3, 0 2, 0 2, 0 2, 0 3, 0 3
 */
import type { ChordShape, PitchClass, ScaleResponse } from '../types'

export const OPEN_STRINGS = [40, 45, 50, 55, 59, 64] // EADGBE as MIDI notes, low E first

export interface WalkNote {
  string: number // 0 is the low E
  fret: number // counted from the nut, 0 is an open string
  midi: number
  press?: { hand: 'left' | 'right'; finger?: number; clicked?: boolean } // on a piano, where every key has a string of its own
}

/**
 * Starts on the root on the low E string, or the next string up when that box
 * doesn't fit. `reach` is how many frets there are to use above the capo.
 */
export function scaleWalk({ root, pcs }: ScaleResponse, capo: number, reach: number): WalkNote[] {
  for (let first = 0; first < OPEN_STRINGS.length; first++) {
    const walk = boxFrom(first, root, pcs, capo, reach)
    if (walk) return walk
  }
  return []
}

/** climbs from the root on the `first` string, null when the box doesn't fit there */
function boxFrom(first: number, root: PitchClass, pcs: PitchClass[], capo: number, reach: number): WalkNote[] | null {
  const open = OPEN_STRINGS.map((midi) => midi + capo)
  const last = open.length - 1
  const rootFret = (root - (open[first] % 12) + 12) % 12 // this and the frets below count from the capo
  const lowest = Math.max(0, rootFret - 1) // the hand can stretch one fret back
  const highest = rootFret + 3

  const walk: WalkNote[] = []
  let string = first
  for (let midi = open[first] + rootFret; midi <= open[last] + highest; midi++) {
    if (!pcs.includes(midi % 12)) continue
    // move over as soon as the hand can reach the note on the next string
    if (string < last && midi - open[string + 1] >= lowest) string++
    const fret = midi - open[string]
    if (fret > reach) return null
    walk.push({ string, fret: fret + capo, midi })
  }

  // a pentatonic box has two notes on every string, anything else isn't the box players know
  const perString = open.slice(first).map((_, i) => walk.filter((n) => n.string === first + i).length)
  return pcs.length === 5 && perString.some((count) => count !== 2) ? null : walk
}

/** the notes of a strum down across the shape, low string first */
export const strumNotes = ({ frets }: ChordShape, capo: number): WalkNote[] =>
  frets.flatMap((shapeFret, string) => {
    if (shapeFret === null) return []
    const fret = capo + shapeFret
    return [{ string, fret, midi: OPEN_STRINGS[string] + fret }]
  })
