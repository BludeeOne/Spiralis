/**
 * capoShapes.ts — what your hand plays with a capo on. The mic hears the
 * sounding key and chord, so the shapes are those moved down by the capo's fret.
 */
import type { KeyInfo, PitchClass } from '../types'

const LETTERS = 'CDEFGAB'
const LETTER_PCS = [0, 2, 4, 5, 7, 9, 11]

// the usual name of each key, the same ones notes.py picks
const MAJOR_KEYS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B']
const MINOR_KEYS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B']

const down = (pc: PitchClass, capo: number) => (pc - capo + 24) % 12 // the capo can be past fret 12

const keyNames = (mode: string) => (mode === 'minor' ? MINOR_KEYS : MAJOR_KEYS)

const pcOf = (note: string): PitchClass =>
  [...note.slice(1)].reduce((pc, mark) => pc + (mark === '#' ? 1 : 11), LETTER_PCS[LETTERS.indexOf(note[0])]) % 12

/** the key whose shapes you play, e.g. G major with capo 3 is E major */
export const shapesKey = ({ tonic, mode }: KeyInfo, capo: number): string =>
  `${keyNames(mode)[down(tonic, capo)]} ${mode}`

/** the shape of a sounding chord, e.g. C in G major with capo 3 is A */
export function shapeOf(chord: string, key: KeyInfo, capo: number): string {
  const root = chord.match(/^[A-G][#b]*/)?.[0]
  if (!root) return chord

  // a chord sits as many letters above the shapes' key as above the real one: C is the 4th of G, A the 4th of E
  const steps = LETTERS.indexOf(root[0]) - LETTERS.indexOf(key.name[0])
  const tonicLetter = LETTERS.indexOf(shapesKey(key, capo)[0])
  const letter = (tonicLetter + steps + 7) % 7

  const pc = down(pcOf(root), capo)
  const marks = ((pc - LETTER_PCS[letter] + 18) % 12) - 6 // sharps above 0, flats below
  const name = Math.abs(marks) > 1
    ? keyNames(key.mode)[pc]
    : LETTERS[letter] + (marks === 1 ? '#' : marks === -1 ? 'b' : '')

  return name + chord.slice(root.length)
}
