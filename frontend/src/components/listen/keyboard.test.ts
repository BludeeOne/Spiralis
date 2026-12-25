import assert from 'node:assert/strict'
import { test } from 'node:test'

import { backOf, BLACK_W, blacks, KEY_W, LAST_START, octaveFrom, shownRange, SHOWN, START, startFor, whites } from './keyboard.ts'

test('there are 88 keys, from the lowest A to the highest C', () => {
  assert.equal(whites.length, 52)
  assert.equal(blacks.length, 36)
  assert.deepEqual([whites[0].letter, whites[0].midi], ['A', 21])
  assert.deepEqual([whites[51].letter, whites[51].midi], ['C', 108])
})

test('it opens around middle C', () => {
  assert.equal(shownRange(START), 'C3 to C6')
})

test('an octave lands on a whole key and stops at the ends', () => {
  assert.equal(octaveFrom(START, 1), START + 7)
  assert.equal(octaveFrom(START + 0.4, -1), START - 7)
  assert.equal(octaveFrom(3, -1), 0)
  assert.equal(octaveFrom(LAST_START - 2, 1), LAST_START)
})

test('light rises from between the black keys, and from the whole of a black key', () => {
  const x = whites[START].x
  assert.equal(backOf(48).from, x) // C has no black key on its left
  assert.ok(backOf(48).to < x + KEY_W)
  assert.equal(backOf(48).to, backOf(49).from)
  assert.equal(backOf(49).to - backOf(49).from, BLACK_W)
  assert.equal(backOf(108).to, whites.length * KEY_W) // the last key has nothing on either side
})

test('the keys stay put when all the notes are on screen, and move only as far as needed', () => {
  assert.equal(startFor(START, []), START)
  assert.equal(startFor(START, [48, 60, 76]), START)
  assert.equal(startFor(START, [43, 59]), START - 3) // G2 becomes the first key
  assert.equal(startFor(START, [86]), whites.findIndex((key) => key.midi === 86) + 2 - SHOWN)
  assert.equal(startFor(START, [43], 1), START - 4)
  assert.equal(startFor(START, [21], 1), 0)
  assert.equal(startFor(START, [108]), LAST_START)
})
