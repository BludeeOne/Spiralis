/** chordBook.ts — how the chord book is laid out: a chapter for each note, with the chords people use most first */
import type { BookEntry, ChordShape, PitchClass } from '../types'
import { fitsNeck } from './chordShape.ts'

// the black keys go by the name more songs use, and say the other one beside it
const NOTES: [note: string, also?: string][] = [
  ['C'], ['C#', 'Db'], ['D'], ['Eb', 'D#'], ['E'], ['F'], ['F#', 'Gb'], ['G'], ['Ab', 'G#'], ['A'], ['Bb', 'A#'], ['B'],
]

// what each ending means, in words. The same endings as CHORD_TYPES in backend/theory/chords.py
export const KINDS: [suffix: string, words: string][] = [
  ['', 'major'], ['m', 'minor'],
  ['7', 'seventh'], ['maj7', 'major seventh'], ['m7', 'minor seventh'],
  ['sus4', 'suspended fourth'], ['sus2', 'suspended second'], ['add9', 'added ninth'],
  ['6', 'sixth'], ['m6', 'minor sixth'], ['7sus4', 'suspended seventh'],
  ['dim', 'diminished'], ['m7b5', 'half diminished'], ['dim7', 'diminished seventh'], ['aug', 'augmented'],
]

export interface BookChord {
  name: string // "Gm7"
  kind: string // "minor seventh"
  root: PitchClass
  suffix: string
  shapes: ChordShape[]
}

export interface Chapter {
  note: string
  also?: string // the note's other name
  chords: BookChord[]
}

/** The whole book for this neck. With a capo on, a chord takes the shapes of the one that sounds this much lower. */
export function chapters(entries: BookEntry[], capo: number, frets: number): Chapter[] {
  const shapes = new Map(entries.map((entry) => [`${entry.root} ${entry.suffix}`, entry.shapes]))

  return NOTES.map(([note, also], root) => ({
    note,
    also,
    chords: KINDS.map(([suffix, kind]) => ({
      name: note + suffix,
      kind,
      root,
      suffix,
      shapes: (shapes.get(`${(root - capo + 24) % 12} ${suffix}`) ?? []).filter((shape) => fitsNeck(shape, frets - capo)),
    })),
  }))
}
