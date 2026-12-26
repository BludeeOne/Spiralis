import assert from 'node:assert/strict'
import { test } from 'node:test'

import type { ScaleResponse } from '../types'
import { scaleWalk, strumNotes } from './scaleWalk.ts'
import { TUNINGS } from './tunings.ts'

const STEPS = {
  'major pentatonic': [0, 2, 4, 7, 9],
  'minor pentatonic': [0, 3, 5, 7, 10],
  ionian: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  aeolian: [0, 2, 3, 5, 7, 8, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
}
type Name = keyof typeof STEPS

const scale = (root: number, name: Name): ScaleResponse =>
  ({ root, mode: name, pcs: STEPS[name].map((s) => (root + s) % 12), strings: [] })

// the frets on each string, low E first
const frets = (root: number, name: Name, capo = 0, reach = 12) => {
  const walk = scaleWalk(scale(root, name), TUNINGS.standard.strings, capo, reach)
  return [0, 1, 2, 3, 4, 5].map((s) => walk.filter((n) => n.string === s).map((n) => n.fret).join(' ')).join(', ')
}

test('walks the pentatonic boxes guitarists know', () => {
  assert.equal(frets(4, 'minor pentatonic'), '0 3, 0 2, 0 2, 0 2, 0 3, 0 3')
  assert.equal(frets(9, 'minor pentatonic'), '5 8, 5 7, 5 7, 5 7, 5 8, 5 8')
  assert.equal(frets(7, 'major pentatonic'), '3 5, 2 5, 2 5, 2 4, 3 5, 3 5')
})

test('plays two or three notes a string in a mode', () => {
  assert.equal(frets(9, 'dorian'), '5 7 8, 5 7, 4 5 7, 4 5 7, 5 7 8, 5 7 8')
})

test('starts a string up when the low E box does not fit', () => {
  assert.equal(frets(2, 'minor pentatonic'), ', 5 8, 5 7, 5 7, 6 8, 5 8') // off the screen
  assert.equal(frets(4, 'major pentatonic'), ', 7 9, 6 9, 6 9, 7 9, 7 9') // needs a fret below the nut
})

test('counts from the capo', () => {
  // G minor with capo 3 is the open E minor box, three frets up
  assert.equal(frets(7, 'minor pentatonic', 3), '3 6, 3 5, 3 5, 3 5, 3 6, 3 6')
})

test('climbs every scale from its root, skipping nothing, wherever the capo is and however it is tuned', () => {
  for (const { name: tuning, strings } of Object.values(TUNINGS)) {
    for (const name of Object.keys(STEPS) as Name[]) {
      for (let root = 0; root < 12; root++) {
        for (let capo = 0; capo <= 17; capo++) {
          const reach = Math.min(12, 24 - capo)
          const { pcs } = scale(root, name)
          const walk = scaleWalk(scale(root, name), strings, capo, reach)
          const where = `${tuning}: ${name} on ${root}, capo ${capo}`
          assert.equal(walk[0]?.midi % 12, root, where)
          assert.ok(walk.every((n) => n.fret >= capo && n.fret <= capo + reach), where)

          const midis = walk.map((n) => n.midi)
          const climb = Array.from({ length: midis.at(-1)! - midis[0] + 1 }, (_, i) => midis[0] + i)
          assert.deepEqual(midis, climb.filter((m) => pcs.includes(m % 12)), where)
        }
      }
    }
  }
})

test('strums the played strings from low to high, counting the capo', () => {
  const openC = { frets: [null, 3, 2, 0, 1, 0], fingers: [0, 3, 2, 0, 1, 0] }
  assert.deepEqual(strumNotes(openC, TUNINGS.standard.strings, 0).map((n) => n.midi), [48, 52, 55, 60, 64]) // C E G C E
  assert.deepEqual(strumNotes(openC, TUNINGS.standard.strings, 3)[0], { string: 1, fret: 6, midi: 51 })
})
