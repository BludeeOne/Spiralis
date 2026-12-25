import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { ScaleResponse } from '../types.ts'
import { chordNotes, keyWalk } from './keyNotes.ts'

test('a scale walks up two octaves, from root to root', () => {
  const minorPentatonic = { root: 9, pcs: [9, 0, 2, 4, 7] } as ScaleResponse
  assert.deepEqual(keyWalk(minorPentatonic).map((n) => n.midi), [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81])
})

test('a chord starts with the left hand and keeps its fingers', () => {
  const notes = chordNotes({ left: [{ midi: 48, finger: 5 }], right: [{ midi: 64, finger: 1 }] })
  assert.deepEqual(notes.map((n) => [n.midi, n.press]), [[48, { hand: 'left', finger: 5 }], [64, { hand: 'right', finger: 1 }]])
})

test('every key has a string of its own, so none cuts another off', () => {
  const notes = keyWalk({ root: 0, pcs: [0, 4, 7] } as ScaleResponse)
  assert.equal(new Set(notes.map((n) => n.string)).size, notes.length)
})
