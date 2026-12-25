import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

import type { BookEntry } from '../types'
import { chapters, KINDS } from './chordBook.ts'

// each chord's one shape says which chord it is: its fret is the root plus one
const entries: BookEntry[] = Array.from({ length: 12 }, (_, root) =>
  KINDS.map(([suffix]) => ({ root, suffix, shapes: [{ frets: [root + 1, null, null, null, null, null], fingers: [1, 0, 0, 0, 0, 0] }] }))).flat()

const fretOf = (book: ReturnType<typeof chapters>, note: number) => book[note].chords[0].shapes[0]?.frets[0]

test('has every kind of chord the backend knows', () => {
  const python = readFileSync(new URL('../../../backend/theory/chords.py', import.meta.url), 'utf8')
  const types = python.match(/^CHORD_TYPES = \{([^}]*)\}/m)![1]
  const known = [...types.matchAll(/"(\w*)":/g)].map(([, suffix]) => suffix)
  assert.deepEqual(KINDS.map(([suffix]) => suffix).sort(), known.sort())
})

test('has a chapter for each note, major first', () => {
  const book = chapters(entries, 0, 20)
  assert.equal(book.length, 12)
  assert.deepEqual([book[1].note, book[1].also], ['C#', 'Db'])
  assert.deepEqual(book[7].chords.slice(0, 3).map(({ name }) => name), ['G', 'Gm', 'G7'])
  assert.equal(fretOf(book, 7), 8)
})

test('counts the shapes from the capo', () => {
  const book = chapters(entries, 2, 20)
  assert.equal(fretOf(book, 2), 1) // D is played as C
  assert.equal(fretOf(book, 0), 11) // C is played as Bb
  assert.equal(fretOf(chapters(entries, 17, 24), 5), 1) // past the 12th fret, F is played as C
})

test('leaves out shapes that don’t fit above a high capo', () => {
  const book = chapters(entries, 12, 20)
  assert.equal(fretOf(book, 7), 8)
  assert.equal(fretOf(book, 8), undefined)
})
