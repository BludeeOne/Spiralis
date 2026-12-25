import assert from 'node:assert/strict'
import { test } from 'node:test'

import { chordId, chordMood, dialChords, dialView, keyStep, simplePlace, stepAngle, turnBetween } from './dialLayout.ts'

const key = (tonic: number, mode: string) => ({ name: '', relative: null, tonic, mode })
const at = (tonic: number, mode: string) => ({ angle: stepAngle(keyStep(key(tonic, mode))), lift: 0 })
const inKey = (tonic: number, mode: string) => dialChords(key(tonic, mode), at(tonic, mode), 1).filter((c) => c.mood)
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
    const { zoom, shows } = dialView(at(tonic, 'major'))
    for (const c of dialChords(key(tonic, 'major'), at(tonic, 'major'), zoom).filter((c) => c.mood)) {
      const whole = [-c.size, c.size].every((d) => shows({ x: c.x + d, y: c.y + d }))
      assert.ok(whole, `${c.add} with the key on ${tonic}`)
    }
  }
})

test('a played chord is found by its triad', () => {
  const c = key(0, 'major')
  const found = (root: number, suffix: string) => dialChords(c, at(0, 'major'), 1).find((d) => d.id === chordId({ root, suffix }, c))?.add
  assert.deepEqual([found(7, '7'), found(0, 'maj7'), found(2, 'm7'), found(11, 'dim'), found(11, 'm7b5')], ['G', 'C', 'Dm', 'Bdim', 'Bdim'])
  assert.equal(found(2, 'dim'), undefined)
})

test('the dial turns the short way', () => {
  assert.equal(turnBetween(stepAngle(0), stepAngle(11)), -30)
  assert.equal(turnBetween(stepAngle(11), stepAngle(1)), 60)
})

test('a chord takes its mood from the key', () => {
  const mood = (root: number, suffix: string, mode = 'major') => chordMood({ root, suffix }, mode === 'major' ? key(0, 'major') : key(9, 'minor'))
  assert.deepEqual([mood(0, 'maj7'), mood(7, '7'), mood(2, 'm7'), mood(11, 'dim')], ['home', 'bright', 'moody', 'moody'])
  assert.deepEqual([mood(9, 'm', 'minor'), mood(0, '', 'minor')], ['home', 'bright'])
  assert.deepEqual([mood(2, ''), mood(5, 'm'), mood(2, 'dim')], [null, null, null])
})

test('the simplified dial turns every key’s home to the right', () => {
  for (let tonic = 0; tonic < 12; tonic++) {
    const major = key(tonic, 'major')
    const place = simplePlace(keyStep(major))
    const { zoom, shows } = dialView(place)
    const chords = dialChords(major, place, zoom)
    const home = chords.find((c) => c.mood === 'home')!

    assert.ok(home.x > 0 && Math.abs(home.y) < 1e-6)
    assert.deepEqual(chords.filter((c) => c.lit).map((c) => c.add).sort(), names(tonic, 'major'))
    assert.ok(chords.every(shows))
  }
})
