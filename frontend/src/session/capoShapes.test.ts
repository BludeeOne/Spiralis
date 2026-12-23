import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { KeyInfo } from '../types'
import { shapeOf, shapesKey } from './capoShapes.ts'

const key = (tonic: number, name: string): KeyInfo =>
  ({ tonic, name, mode: name.split(' ')[1], relative: null })

const G = key(7, 'G major')

test('names the key whose shapes you play', () => {
  assert.equal(shapesKey(G, 3), 'E major')
  assert.equal(shapesKey(key(0, 'C major'), 3), 'A major') // wraps below C
  assert.equal(shapesKey(key(0, 'C major'), 17), 'G major') // past the 12th fret
  assert.equal(shapesKey(key(9, 'A minor'), 5), 'E minor')
  assert.equal(shapesKey(key(4, 'E major'), 1), 'Eb major')
  assert.equal(shapesKey(key(9, 'A minor'), 1), 'G# minor')
})

test('capo 3 in G turns G, C and D into E, A and B shapes', () => {
  assert.deepEqual(['G', 'C', 'D'].map((c) => shapeOf(c, G, 3)), ['E', 'A', 'B'])
})

test('names shapes past the 12th fret', () => {
  assert.equal(shapeOf('F', key(0, 'C major'), 17), 'C')
})

test('keeps the chord quality', () => {
  assert.equal(shapeOf('Am7', key(0, 'C major'), 5), 'Em7')
  assert.equal(shapeOf('F#dim', G, 3), 'D#dim')
})

test('spells the shape the way its own key does', () => {
  // the 4th of F is Bb, not A#
  assert.equal(shapeOf('C', G, 2), 'Bb')
  // the 3rd of B is D#, not Eb
  assert.equal(shapeOf('Em', key(0, 'C major'), 1), 'D#m')
  assert.equal(shapeOf('Bb', key(5, 'F major'), 1), 'A')
})

test('never shows a double flat or double sharp', () => {
  // the flat 6th of Db would be Bbb
  assert.equal(shapeOf('Bb', key(2, 'D major'), 1), 'A')
})
