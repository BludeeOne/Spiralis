import assert from 'node:assert/strict'
import { test } from 'node:test'

import { dialChords, dialView, keyStep } from './dial.ts'

const key = (tonic: number, mode: string) => ({ name: '', relative: null, tonic, mode })
const inKey = (tonic: number, mode: string) => dialChords(key(tonic, mode), 1).filter((c) => c.mood)
const names = (tonic: number, mode: string) => inKey(tonic, mode).map((c) => c.add).sort()

test('a key lights its own seven chords', () => {
  assert.deepEqual(names(0, 'major'), ['Am', 'Bdim', 'C', 'Dm', 'Em', 'F', 'G'])
  assert.deepEqual(names(4, 'major'), ['A', 'B', 'C#m', 'D#dim', 'E', 'F#m', 'G#m'])
})

test('a minor key lights its relative major’s section, with its own chord as home', () => {
  assert.equal(keyStep(key(9, 'minor')), keyStep(key(0, 'major')))
  assert.deepEqual(names(9, 'minor'), names(0, 'major'))
  const home = (tonic: number, mode: string) => inKey(tonic, mode).filter((c) => c.mood === 'home').map((c) => c.add)
  assert.deepEqual(home(9, 'minor'), ['Am'])
  assert.deepEqual(home(0, 'major'), ['C'])
})

test('F# major and Db major each spell the chords they share their own way', () => {
  assert.deepEqual(names(6, 'major'), ['A#m', 'B', 'C#', 'D#m', 'E#dim', 'F#', 'G#m'])
  assert.deepEqual(names(1, 'major'), ['Ab', 'Bbm', 'Cdim', 'Db', 'Ebm', 'Fm', 'Gb'])
})

test('every chord of the key is in view, in every key', () => {
  for (let tonic = 0; tonic < 12; tonic++) {
    const { zoom, shows } = dialView(keyStep(key(tonic, 'major')))
    for (const c of dialChords(key(tonic, 'major'), zoom).filter((c) => c.mood)) {
      const whole = [-c.size, c.size].every((d) => shows({ x: c.x + d, y: c.y + d }))
      assert.ok(whole, `${c.add} with the key on ${tonic}`)
    }
  }
})
