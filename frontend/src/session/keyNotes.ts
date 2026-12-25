/** keyNotes.ts — what the piano plays: one key, a chord for both hands, or a walk up a scale */
import type { KeyShape, ScaleResponse } from '../types'
import type { WalkNote } from './scaleWalk'

const LOWEST_ROOT = 48 // the C an octave below middle C, where the piano opens
const WALK = 24 // two octaves

export const keyNote = (midi: number, press: WalkNote['press'] = { hand: 'right' }): WalkNote =>
  ({ string: midi, fret: 0, midi, press })

/** Low notes first, the way they are rolled. */
export const chordNotes = ({ left, right }: KeyShape): WalkNote[] => [
  ...left.map(({ midi, finger }) => keyNote(midi, { hand: 'left', finger })),
  ...right.map(({ midi, finger }) => keyNote(midi, { hand: 'right', finger })),
]

/** Two octaves up from the root, and it ends on the root. */
export function keyWalk({ root, pcs }: ScaleResponse): WalkNote[] {
  const first = LOWEST_ROOT + root
  return Array.from({ length: WALK + 1 }, (_, i) => first + i).filter((midi) => pcs.includes(midi % 12)).map((midi) => keyNote(midi))
}
