/** chordShape.ts — what a chord diagram needs to know about a shape. Frets count from the capo */
import type { ChordShape, PitchClass } from '../types'
import { OPEN_STRINGS } from './scaleWalk.ts'

export const FRETS_SHOWN = 4 // how many frets a diagram has room for

const pressed = ({ frets }: ChordShape) => frets.filter((fret): fret is number => fret !== null && fret > 0)

/** the diagram's top fret: 1 when the shape fits next to the nut, or else its lowest fret */
export function topFret(shape: ChordShape): number {
  const frets = pressed(shape)
  return Math.max(...frets) <= FRETS_SHOWN ? 1 : Math.min(...frets)
}

/** a high capo can leave too little neck for the shape */
export const fitsNeck = (shape: ChordShape, room: number) => Math.max(...pressed(shape)) <= room

const LETTERS = 'CDEFGAB'
const NATURALS = [0, 2, 4, 5, 7, 9, 11] // the pitch classes of those letters
const LETTERS_UP = [0, 1, 1, 2, 2, 3, 4, 4, 4, 5, 6, 6] // by semitones above the root, a third is always two letters up

/** a note of a chord, spelled from the root: Eb in Cm. The chord's name gives the root its letter */
export function chordNote(name: string, root: PitchClass, pc: PitchClass): string {
  const letter = (LETTERS.indexOf(name[0]) + LETTERS_UP[(pc - root + 12) % 12]) % 7
  const sharps = ((pc - NATURALS[letter] + 18) % 12) - 6
  return LETTERS[letter] + (sharps < 0 ? 'b' : '#').repeat(Math.abs(sharps))
}

/** what each string plays, low E first, null for one that isn't played */
export const stringNotes = ({ frets }: ChordShape, capo: number, name: string, root: PitchClass): (string | null)[] =>
  frets.map((fret, string) => (fret === null ? null : chordNote(name, root, (OPEN_STRINGS[string] + capo + fret) % 12)))

/** the "/E" in C/E: the lowest note when it isn't the root, spelled from the root. Empty when it is */
export function slashBass(name: string, root: PitchClass, lowest: PitchClass): string {
  return lowest === root ? '' : `/${chordNote(name, root, lowest)}`
}

export interface Barre {
  fret: number
  from: number // strings, 0 is the low E
  to: number
}

/** the strings held down together by one finger */
export const barres = ({ frets, fingers }: ChordShape): Barre[] =>
  [1, 2, 3, 4].flatMap((finger) => {
    const from = fingers.indexOf(finger)
    const to = fingers.lastIndexOf(finger)
    return from === to ? [] : [{ fret: frets[from]!, from, to }]
  })
