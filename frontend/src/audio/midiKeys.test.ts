import assert from 'node:assert/strict'
import { test } from 'node:test'

import { midiKeys } from './midiKeys.ts'

const DOWN = 0x90, UP = 0x80, CONTROL = 0xb0
const PEDAL = 64

/** What the last of these messages does. */
const after = (...messages: number[][]) => {
  const keys = midiKeys()
  return messages.map((message) => keys(message)).at(-1)
}

test('a key goes down with its force, and comes up again', () => {
  assert.deepEqual(after([DOWN, 60, 127]), { start: { midi: 60, force: 1 }, end: [], held: [60] })
  assert.deepEqual(after([DOWN, 60, 100], [DOWN, 64, 100], [UP, 60, 0]), { start: null, end: [60], held: [64] })
})

test('a key going down without any force has come up', () => {
  assert.deepEqual(after([DOWN, 60, 100], [DOWN, 60, 0]), { start: null, end: [60], held: [] })
})

test('the pedal lets a note ring on until it is lifted', () => {
  assert.deepEqual(after([CONTROL, PEDAL, 127], [DOWN, 60, 100], [UP, 60, 0]), { start: null, end: [], held: [] })
  assert.deepEqual(after([CONTROL, PEDAL, 127], [DOWN, 60, 100], [UP, 60, 0], [DOWN, 64, 100], [CONTROL, PEDAL, 0]), { start: null, end: [60], held: [64] })
})

test('a note that still rings ends before it is played again', () => {
  assert.deepEqual(after([CONTROL, PEDAL, 127], [DOWN, 60, 100], [UP, 60, 0], [DOWN, 60, 127]), { start: { midi: 60, force: 1 }, end: [60], held: [60] })
})

test('any of the 16 channels works, but the drum pads on the tenth are not keys', () => {
  assert.deepEqual(after([DOWN | 3, 60, 127])?.held, [60])
  assert.equal(after([DOWN | 9, 60, 127]), null)
})

test('a stop message lifts every key and the pedal', () => {
  assert.deepEqual(after([CONTROL, PEDAL, 127], [DOWN, 60, 100], [UP, 60, 0], [DOWN, 64, 100], [CONTROL, 123, 0]), { start: null, end: [60, 64], held: [] })
  assert.deepEqual(after([CONTROL, PEDAL, 127], [CONTROL, 120, 0], [DOWN, 60, 100], [UP, 60, 0])?.end, [60])
})

test('what isn’t on a piano is left alone', () => {
  assert.equal(after([DOWN, 20, 100]), null) // below the lowest A
  assert.equal(after([DOWN, 109, 100]), null)
  assert.equal(after([0xe0, 0, 64]), null) // pitch bend
  assert.equal(after([0xf8]), null) // the clock many keyboards send all the time
  assert.equal(after([UP, 60, 0]), null) // was never down
})
