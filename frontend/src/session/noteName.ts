/** noteName.ts — how a note of a scale is spelled, for the piano's black keys */
import type { PitchClass } from '../types'

const LETTERS = 'CDEFGAB'
const LETTER_PCS = [0, 2, 4, 5, 7, 9, 11]

// how many letters above the root each note of a scale sits, by its semitones above the root
const STEPS = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6]

/** "E♭" for pitch 3 in C Dorian. The key's name gives the root its letter. */
export function noteName(pc: PitchClass, root: PitchClass, pcs: PitchClass[], keyName: string): string {
  const above = (pc - root + 12) % 12
  // six semitones up is Lydian's raised 4th, or a flat 5th in a scale without a natural one
  const steps = above === 6 && pcs.includes((root + 7) % 12) ? 3 : STEPS[above]
  const letter = (LETTERS.indexOf(keyName[0]) + steps) % 7
  const marks = ((pc - LETTER_PCS[letter] + 18) % 12) - 6 // sharps above 0, flats below
  return LETTERS[letter] + (marks > 0 ? '♯' : '♭').repeat(Math.abs(marks))
}
