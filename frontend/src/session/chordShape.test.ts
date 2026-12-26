import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { ChordShape } from '../types'
import { TUNINGS } from './tunings.ts'
import { barres, fitsNeck, slashBass, stringNotes, topFret } from './chordShape.ts'

const openC: ChordShape = { frets: [null, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] }
const barreF: ChordShape = { frets: [1, 3, 3, 2, 1, 1], fingers: [1, 3, 4, 2, 1, 1] }
const highF: ChordShape = { frets: [null, 8, 10, 10, 10, 8], fingers: [0, 1, 2, 3, 4, 1] }
const sixth: ChordShape = { frets: [null, 1, 3, 3, 3, 3], fingers: [0, 1, 3, 3, 3, 3] }

test('a low shape starts at the nut, a high one at its lowest fret', () => {
  assert.equal(topFret(openC), 1)
  assert.equal(topFret(barreF), 1)
  assert.equal(topFret(highF), 8)
})

test('finds the strings under one finger', () => {
  assert.deepEqual(barres(openC), [])
  assert.deepEqual(barres(barreF), [{ fret: 1, from: 0, to: 5 }])
  assert.deepEqual(barres(sixth), [{ fret: 3, from: 2, to: 5 }])
})

test('a shape needs enough neck above the capo', () => {
  assert.equal(fitsNeck(highF, 10), true)
  assert.equal(fitsNeck(highF, 9), false)
})

test('names the lowest note when it is not the root', () => {
  assert.equal(slashBass('C', 0, 0), '')
  assert.equal(slashBass('C', 0, 4), '/E')
  assert.equal(slashBass('Bbm', 10, 1), '/Db')
  assert.equal(slashBass('Bbm', 10, 5), '/F')
  // spelled from the chord's own name
  assert.equal(slashBass('F#', 6, 10), '/A#')
  assert.equal(slashBass('Gb', 6, 10), '/Bb')
  assert.equal(slashBass('Abm', 8, 11), '/Cb')
  assert.equal(slashBass('C#', 1, 5), '/E#')
})

test('every string has its note, spelled from the root', () => {
  const shape = { frets: [null, 3, 5, 5, 4, 3], fingers: [0, 1, 3, 4, 2, 1] }
  assert.deepEqual(stringNotes(shape, TUNINGS.standard.strings, 0, 'Cm', 0), [null, 'C', 'G', 'C', 'Eb', 'G'])
  assert.deepEqual(stringNotes(shape, TUNINGS.standard.strings, 2, 'Dm', 2), [null, 'D', 'A', 'D', 'F', 'A']) // two frets up with a capo
})
