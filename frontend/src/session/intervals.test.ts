import assert from 'node:assert/strict'
import { test } from 'node:test'

import { chordTones } from './chordTones.ts'
import { keyFace } from './intervals.ts'

const major = [0, 2, 4, 5, 7, 9, 11]
const scaleOf = (pcs: number[]) => ({ root: 0, mode: '', pcs, strings: [] })
const dorian = { scale: scaleOf([0, 2, 3, 5, 7, 9, 10]), keyPcs: major, open: false, showBorrowed: true, highlights: [] }
const open = { ...dorian, scale: scaleOf(major), open: true }
const plain = { off: false, color: null, label: null }

test('the open piano leaves every key plain, with or without a key', () => {
  for (let pc = 0; pc < 12; pc++) {
    assert.deepEqual(keyFace(pc, open), plain)
    assert.deepEqual(keyFace(pc, { ...open, scale: null }), plain)
  }
})

test('the open piano highlights the root and the intervals of the key', () => {
  const lit = { ...open, highlights: ['Root' as const, '3rd' as const] }
  assert.equal(keyFace(0, lit).color, 'var(--gold)')
  assert.deepEqual(keyFace(4, lit), { off: false, color: 'var(--third)', label: '3' })
  assert.deepEqual(keyFace(1, lit), plain)
})

test('a scale grays the other keys and colors the borrowed ones', () => {
  assert.equal(keyFace(4, dorian).off, true)
  assert.deepEqual(keyFace(2, dorian), plain)
  assert.equal(keyFace(3, dorian).color, 'var(--coral)')
  assert.equal(keyFace(3, { ...dorian, showBorrowed: false }).off, true)
})

test('a highlight wins over the borrowed color', () => {
  assert.deepEqual(keyFace(3, { ...dorian, highlights: ['3rd'] }), { off: false, color: 'var(--third)', label: '♭3' })
})

test('the chord of a playing song is lit in place of the highlights, also outside the scale', () => {
  const tones = chordTones({ name: 'E7', root: 4, suffix: '7', pcs: [4, 8, 11, 2] })
  const playing = { ...dorian, highlights: ['Root' as const, '3rd' as const], tones }
  assert.deepEqual(keyFace(4, playing), { off: false, color: 'var(--gold)', label: 'R' })
  assert.deepEqual(keyFace(8, playing), { off: false, color: 'var(--third)', label: '3' })
  assert.deepEqual(keyFace(0, playing), plain)
  assert.deepEqual(keyFace(3, playing), plain)
  assert.equal(keyFace(1, playing).off, true)
  assert.equal(keyFace(4, { ...playing, scale: null }).label, 'R')
})
