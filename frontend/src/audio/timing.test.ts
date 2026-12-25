import assert from 'node:assert/strict'
import { test } from 'node:test'

import { keyTimes, strumTimes, walkTimes } from './timing.ts'

const note = (string: number, fret: number) => ({ string, fret, midi: 40 + string * 5 + fret })

test('a walk rings each note until its string is played again', () => {
  const walk = [note(0, 0), note(0, 3), note(1, 0)]
  const { notes, length } = walkTimes(walk, 0.5)
  assert.deepEqual(notes.map((n) => [n.at, n.until]), [[0, 0.5], [0.5, null], [1, null]])
  assert.equal(length, 1.5)
})

test('strummed chords stop at the next chord, and the last one rings out', () => {
  // the second chord leaves the low string out, so nothing else would silence it
  const chords = [[note(0, 3), note(1, 2)], [note(1, 0)]]
  const { notes, length } = strumTimes(chords, 1, 0.25)
  assert.deepEqual(notes.map((n) => [n.at, n.until]), [[0, 1], [0.25, 1], [1, null]])
  assert.equal(length, 1.25)
})

test('one chord is a plain strum', () => {
  const { notes, length } = strumTimes([[note(0, 3), note(1, 2)]], 1, 0.25)
  assert.deepEqual(notes.map((n) => [n.at, n.until]), [[0, null], [0.25, null]])
  assert.equal(length, 0.5)
})

test('on a piano each key comes up as the next one goes down', () => {
  const { notes, length } = keyTimes([note(0, 0), note(0, 3), note(1, 0)], 0.5)
  assert.deepEqual(notes.map((n) => [n.at, n.until]), [[0, 0.5], [0.5, 1], [1, null]])
  assert.equal(length, 1.5)
})

test('hands lift before the next chord, the last one stays down', () => {
  const { notes } = strumTimes([[note(0, 3)], [note(0, 3)]], 1, 0, 0.25)
  assert.deepEqual(notes.map((n) => [n.at, n.until]), [[0, 0.75], [1, null]])
})
