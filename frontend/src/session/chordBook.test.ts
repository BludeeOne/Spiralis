import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import { chordMood } from '../components/listen/dialLayout.ts'
import type { BookEntry, KeyInfo } from '../types'
import { chapters, KINDS } from './chordBook.ts'

// what CHORD_TYPES has for the endings these tests look at, and one that fits no key for the others
const NOTES_ABOVE: Record<string, number[]> = {
  ...Object.fromEntries(KINDS.map(([suffix]) => [suffix, [0, 1, 2, 3]])),
  '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], '7': [0, 4, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7],
}

const C_MAJOR: KeyInfo = { name: 'C major', relative: 'A minor', tonic: 0, mode: 'major' }
const E_FLAT_MINOR: KeyInfo = { name: 'Eb minor', relative: 'Gb major', tonic: 3, mode: 'minor' }

// each chord's one shape says which chord it is: its fret is the root plus one
const entries: BookEntry[] = Array.from({ length: 12 }, (_, root) =>
  KINDS.map(([suffix]) => ({ root, suffix, pcs: NOTES_ABOVE[suffix].map((above) => (root + above) % 12), keys: [], shapes: [{ frets: [root + 1, null, null, null, null, null], fingers: [1, 0, 0, 0, 0, 0] }] }))).flat()

const fretOf = (book: ReturnType<typeof chapters>, note: number) => book[note].chords[0].shapes[0]?.frets[0]

test('has every kind of chord the backend knows', () => {
  const python = readFileSync(new URL('../../../backend/theory/chords.py', import.meta.url), 'utf8')
  const types = python.match(/^CHORD_TYPES = \{([^}]*)\}/m)![1]
  const known = [...types.matchAll(/"(\w*)":/g)].map(([, suffix]) => suffix)
  assert.deepEqual(KINDS.map(([suffix]) => suffix).sort(), known.sort())
})

test('has a chapter for each note, major first', () => {
  const book = chapters(entries, 0, 20, null)
  assert.equal(book.length, 12)
  assert.deepEqual([book[1].title, book[1].also], ['C#', 'Db'])
  assert.deepEqual(book[7].chords.slice(0, 3).map(({ name }) => name), ['G', 'Gm', 'G7'])
  assert.equal(fretOf(book, 7), 8)
})

test('counts the shapes from the capo', () => {
  const book = chapters(entries, 2, 20, null)
  assert.equal(fretOf(book, 2), 1) // D is played as C
  assert.equal(fretOf(book, 0), 11) // C is played as Bb
  assert.equal(fretOf(chapters(entries, 17, 24, null), 5), 1) // past the 12th fret, F is played as C
})

test('leaves out shapes that don’t fit above a high capo', () => {
  const book = chapters(entries, 12, 20, null)
  assert.equal(fretOf(book, 7), 8)
  assert.equal(fretOf(book, 8), undefined)
})

test('opens on the seven chords of the key', () => {
  const [major] = chapters(entries, 0, 20, C_MAJOR)
  assert.equal(major.title, 'In C major')
  assert.deepEqual(major.chords.map(({ name }) => name), ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'Bdim'])
  const [minor] = chapters(entries, 0, 20, E_FLAT_MINOR)
  assert.deepEqual(minor.chords.map(({ name }) => name), ['Ebm', 'Fdim', 'Gb', 'Abm', 'Bbm', 'Cb', 'Db'])
})

test('gives the key’s chords the colors they have on the star chart', () => {
  for (const key of [C_MAJOR, E_FLAT_MINOR]) {
    for (const chord of chapters(entries, 0, 20, key)[0].chords) assert.equal(chord.mood, chordMood(chord, key), chord.name)
  }
})

test('colors a chord only when all of its notes are in the key', () => {
  const book = chapters(entries, 3, 20, C_MAJOR)
  const moodOf = (name: string) => book.flatMap(({ chords }) => chords).find((chord) => chord.name === name)!.mood
  assert.deepEqual(['G7', 'Cmaj7', 'Dsus4'].map(moodOf), ['bright', 'home', 'moody'])
  assert.deepEqual(['Gmaj7', 'C7', 'E', 'Bb'].map(moodOf), [null, null, null, null])
})
