import assert from 'node:assert/strict'
import { test } from 'node:test'

import { beatLevel, nextBeat, stepBpm, type Beat } from './songBeat.ts'

const walk = (from: Beat, chords: number, steps: number) => {
  let at = from
  return Array.from({ length: steps }, () => (at = nextBeat(at, chords)))
}

test('a chord lasts four beats, and the song starts over after its last one', () => {
  const beats = walk({ chord: 0, beat: 0 }, 2, 8).map(({ chord, beat }) => `${chord}.${beat}`)
  assert.deepEqual(beats, ['0.1', '0.2', '0.3', '1.0', '1.1', '1.2', '1.3', '0.0'])
})

test('a chord taken out while the song plays never leaves it past the end', () => {
  assert.deepEqual(nextBeat({ chord: 3, beat: 1 }, 2), { chord: 1, beat: 2 })
  assert.deepEqual(nextBeat({ chord: 3, beat: 3 }, 3), { chord: 1, beat: 0 })
})

test('a guitar strums every beat, a piano every other one', () => {
  assert.deepEqual([0, 1, 2, 3].map((beat) => beatLevel(beat, false) > 0), [true, true, true, true])
  assert.deepEqual([0, 1, 2, 3].map((beat) => beatLevel(beat, true) > 0), [true, false, true, false])
})

test('the speed steps on to round numbers and stays in range', () => {
  assert.equal(stepBpm(90, 1), 95)
  assert.equal(stepBpm(93, 1), 95)
  assert.equal(stepBpm(93, -1), 90)
  assert.equal(stepBpm(90, -1), 85)
  assert.equal(stepBpm(200, 1), 200)
  assert.equal(stepBpm(40, -1), 40)
})
