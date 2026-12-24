/** timing.ts — when each note of an example starts, and when its string goes quiet */
import type { WalkNote } from '../session/scaleWalk'

export interface TimedNote {
  note: WalkNote
  at: number // seconds from the start
  until: number | null // null rings out at the end
}

export interface Timing {
  notes: TimedNote[]
  length: number // seconds, before the last notes ring out
}

/** One note after another. A string rings until it is played again. */
export function walkTimes(walk: WalkNote[], noteSec: number): Timing {
  const notes = walk.map((note, i) => {
    const again = walk.findIndex((n, j) => j > i && n.string === note.string)
    return { note, at: i * noteSec, until: again < 0 ? null : again * noteSec }
  })
  return { notes, length: walk.length * noteSec }
}

/** Chords strummed one after another. Each stops when the next one starts, or strings it doesn't use would ring on over it. */
export function strumTimes(chords: WalkNote[][], chordSec: number, stringSec: number): Timing {
  const last = chords.length - 1
  const notes = chords.flatMap((chord, c) =>
    chord.map((note, i) => ({ note, at: c * chordSec + i * stringSec, until: c < last ? (c + 1) * chordSec : null })))
  return { notes, length: last * chordSec + chords[last].length * stringSec }
}
