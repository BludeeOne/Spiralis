import assert from 'node:assert/strict'
import { test } from 'node:test'

import { handOnNeck, pickTracker } from './picked.ts'
import { TUNINGS } from './tunings.ts'

const hear = (readings: (number | null)[]) => {
  const track = pickTracker()
  return readings.map((midi, i) => track(midi, i * 30))
}
const spots = (notes: number[], capo = 0) => {
  const place = handOnNeck(TUNINGS.standard.strings, capo, 20)
  return notes.map((midi) => {
    const spot = place(midi)
    return spot && [spot.string, spot.fret]
  })
}

test('a note shows on its second reading, and the next one takes over at once', () => {
  assert.deepEqual(hear([64, 64, 64, 67, 67]), [null, 64, 64, 64, 67])
})

test('a strum, with no clear pitch or a jumping one, shows nothing', () => {
  assert.deepEqual(hear([null, 40, 52, 40, null]), [null, null, null, null, null])
})

test('a note goes out soon after it was last heard', () => {
  assert.equal(hear([64, 64, null, null, null]).at(-1), 64)
  assert.equal(hear([64, 64, ...Array<null>(8).fill(null)]).at(-1), null)
})

test('a scale by the nut stays by the nut', () => {
  // E minor pentatonic: 0 3, 0 2, 0 2, 0 2, 0 3, 0 3
  assert.deepEqual(spots([40, 43, 45, 47, 50, 52, 55, 57, 59, 62, 64, 67]),
    [[0, 0], [0, 3], [1, 0], [1, 2], [2, 0], [2, 2], [3, 0], [3, 2], [4, 0], [4, 3], [5, 0], [5, 3]])
})

test('up the neck the hand stays where the last notes were', () => {
  // up to the 12th fret and back down in the same place, not by the nut
  assert.deepEqual(spots([76, 74, 71, 74, 76]), [[5, 12], [5, 10], [4, 12], [5, 10], [5, 12]])
})

test('with a capo its fret is the open strings, and nothing shows behind it', () => {
  assert.deepEqual(spots([66, 62, 40], 2), [[5, 2], [4, 3], null])
})
