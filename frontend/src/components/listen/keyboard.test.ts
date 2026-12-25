import assert from 'node:assert/strict'
import { test } from 'node:test'

import { blacks, LAST_START, octaveFrom, shownRange, START, whites } from './keyboard.ts'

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
