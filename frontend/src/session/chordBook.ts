/** chordBook.ts — how the chord book is laid out: your key's own chords, then a chapter for each note with the chords people use most first */
import type { Mood } from '../components/listen/dialLayout'
import type { BookEntry, ChordShape, KeyInfo, KeyShape, PitchClass } from '../types'
import { chordNote, fitsNeck } from './chordShape.ts'

// the black keys go by the name more songs use, and say the other one beside it
const NOTES: [note: string, also?: string][] = [
  ['C'], ['C#', 'Db'], ['D'], ['Eb', 'D#'], ['E'], ['F'], ['F#', 'Gb'], ['G'], ['Ab', 'G#'], ['A'], ['Bb', 'A#'], ['B'],
]

export const KEY_CHAPTER = 'key'

// what each ending means, in words. The same endings as CHORD_TYPES in backend/theory/chords.py
export const KINDS: [suffix: string, words: string][] = [
  ['', 'major'], ['m', 'minor'],
  ['7', 'seventh'], ['maj7', 'major seventh'], ['m7', 'minor seventh'],
  ['sus4', 'suspended fourth'], ['sus2', 'suspended second'], ['add9', 'added ninth'],
  ['6', 'sixth'], ['m6', 'minor sixth'], ['7sus4', 'suspended seventh'],
  ['dim', 'diminished'], ['m7b5', 'half diminished'], ['dim7', 'diminished seventh'], ['aug', 'augmented'],
]

// the major scale, in semitones from its first note, and the triad on each step. A minor key has the same ones from the sixth step on
const SCALE = [0, 2, 4, 5, 7, 9, 11]
const TRIADS = ['', 'm', 'm', '', '', 'm', 'dim']

export interface BookChord {
  name: string // "Gm7"
  kind: string // "minor seventh"
  root: PitchClass
  suffix: string
  pcs: PitchClass[]
  shapes: ChordShape[]
  keys: KeyShape[]
  mood: Mood | null // null when a note of it isn't in the key, or without a key
}

export interface Chapter {
  id: string // in the address without the note itself, because C# would need a second #
  title: string // "C#", or "In C major"
  also?: string // the note's other name
  chords: BookChord[]
}

/** The key's seven triads, from its own chord up. Spelled from its major scale, so it's Cb in Eb minor and not B. */
function ownTriads(key: KeyInfo) {
  const minor = key.mode === 'minor'
  const first = minor ? (key.tonic + 3) % 12 : key.tonic
  const triads = SCALE.map((step, i) => {
    const root = (first + step) % 12
    const suffix = TRIADS[i]
    const mood: Mood = root === key.tonic ? 'home' : suffix ? 'moody' : 'bright'
    return { root, suffix, mood, name: chordNote(minor ? key.relative! : key.name, first, root) + suffix }
  })
  return minor ? [...triads.slice(5), ...triads.slice(0, 5)] : triads
}

/** The whole book for this neck. With a capo on, a chord takes the shapes of the one that sounds this much lower. */
export function chapters(entries: BookEntry[], capo: number, frets: number, key: KeyInfo | null): Chapter[] {
  const found = new Map(entries.map((entry) => [`${entry.root} ${entry.suffix}`, entry]))
  const triads = key ? ownTriads(key) : []

  const chord = (root: PitchClass, suffix: string, name: string): BookChord => {
    const shapes = found.get(`${(root - capo + 24) % 12} ${suffix}`)?.shapes ?? []
    const { pcs, keys } = found.get(`${root} ${suffix}`) ?? { pcs: [], keys: [] }
    const inKey = pcs.every((pc) => triads.some((triad) => triad.root === pc))
    return {
      name,
      kind: KINDS.find(([known]) => known === suffix)![1],
      root,
      suffix,
      pcs,
      shapes: shapes.filter((shape) => fitsNeck(shape, frets - capo)),
      keys,
      // a chord with every note in the key feels like the key's triad on the same root
      mood: (inKey && triads.find((triad) => triad.root === root)?.mood) || null,
    }
  }

  const notes = NOTES.map(([note, also], root) => ({
    id: `note-${root}`,
    title: note,
    also,
    chords: KINDS.map(([suffix]) => chord(root, suffix, note + suffix)),
  }))
  if (!key) return notes
  return [{ id: KEY_CHAPTER, title: `In ${key.name}`, chords: triads.map(({ root, suffix, name }) => chord(root, suffix, name)) }, ...notes]
}
